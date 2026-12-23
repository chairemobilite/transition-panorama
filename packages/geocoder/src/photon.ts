import * as Utils from 'utils';
import { z } from 'zod';

import {
    type Bbox,
    BboxTupleSchema,
    parseFeatures,
    PointGeometrySchema,
} from './features';
import type {
    Geocoder,
    GeocoderOptions,
    LanguageTag,
    Place,
    PlaceLookup,
    PlaceSearch,
} from './geocoder';
import { createLanguageHeaders } from './language-headers';
import {
    createPlaces,
    groupSamePlaces,
    type PlaceGrouper,
    type SamePlaceRule,
} from './place-groups';

// A box, in Photon's order
const ExtentSchema = BboxTupleSchema.transform((extent): Bbox => {
    const [west, north, east, south] = extent;
    return { west, south, east, north };
});

// A partial schema of Photon's answers
// https://github.com/komoot/photon#search-and-geocoding-api

export const FeatureSchema = z.object({
    geometry: PointGeometrySchema,
    properties: z
        .object({
            osm_type: z.string().optional(),
            osm_id: z.number().optional(),
            osm_key: z.string(),
            osm_value: z.string(),
            name: z.string().optional(),
            housenumber: z.string().optional(),
            street: z.string().optional(),
            city: z.string().optional(),
            state: z.string().optional(),
            country: z.string().optional(),
            extent: ExtentSchema.optional(),
        })
        .transform((properties, context) => {
            const { osm_type, osm_id, name } = properties;
            // e.g. "W115802108"
            const osmRef =
                osm_type === undefined || osm_id === undefined
                    ? null
                    : `${osm_type}${osm_id}`;
            // The postcodes Photon makes up have no OSM reference, but their
            // name is their code
            const ref = osmRef ?? name;
            if (ref === undefined) {
                context.addIssue({
                    code: 'custom',
                    message: 'Neither an OSM reference nor a name',
                });
                return z.NEVER;
            }
            return { ...properties, osmRef, ref };
        }),
});

type Feature = z.infer<typeof FeatureSchema>;

// Photon's reverse returns only the closest place by default. A few more, in
// case another place with the same tag is at the same point
const reverseLimit = 10;

interface OsmTag {
    key: string;
    value: string;
}

// What a place id tells to find the place again
interface ParsedPlaceId {
    tag: OsmTag;
    position: Utils.LngLat;
}

const createSearchParams = (search: PlaceSearch) => {
    const { text, focus } = search;
    const params = new URLSearchParams({ q: text });
    if (focus) {
        params.set('lon', String(focus.lng));
        params.set('lat', String(focus.lat));
    }
    return params;
};

const createReverseParams = (parsedPlaceId: ParsedPlaceId) => {
    const { tag, position } = parsedPlaceId;
    return new URLSearchParams({
        lon: String(position.lng),
        lat: String(position.lat),
        osm_tag: `${tag.key}:${tag.value}`,
        limit: String(reverseLimit),
    });
};

const createLabel = (properties: Feature['properties']) => {
    const { name, housenumber, street, city, state, country } = properties;
    const address = [housenumber, street].filter(Boolean).join(' ');
    const parts = [name, address, city, state, country].filter(Boolean);
    return [...new Set(parts)].join(', ');
};

// Photon can't look up a place by its OSM reference, so the id also holds the
// tag and the position to find it with, e.g.
// "amenity=cafe/N4349778993@-73.5707818,45.5092771"
const createPlaceId = (feature: Feature) => {
    const { geometry, properties } = feature;
    const { osm_key, osm_value, ref } = properties;
    const [lng, lat] = geometry.coordinates;
    return `${osm_key}=${osm_value}/${ref}@${lng},${lat}`;
};

const tagPattern = /(?<key>[^=/]+)=(?<value>[^/]+)/;
const positionPattern = /(?<lng>[^,@]+),(?<lat>[^,@]+)/;
const placeIdPattern = new RegExp(
    `^${tagPattern.source}/.*@${positionPattern.source}$`,
);

const parsePlaceId = (id: string): ParsedPlaceId | null => {
    const groups = placeIdPattern.exec(id)?.groups;
    if (!groups) {
        return null;
    }
    const { key, value, lng, lat } = groups;
    // Never, only for the types
    if (key === undefined || value === undefined) {
        return null;
    }
    const result = Utils.LngLatSchema.safeParse({
        lng: Number(lng),
        lat: Number(lat),
    });
    return result.success
        ? { tag: { key, value }, position: result.data }
        : null;
};

const createPlace = (feature: Feature): Place => {
    const { geometry, properties } = feature;
    return {
        id: createPlaceId(feature),
        label: createLabel(properties),
        position: {
            lng: geometry.coordinates[0],
            lat: geometry.coordinates[1],
        },
    };
};

const isSameOsmObject = (feature: Feature, otherFeature: Feature) => {
    const { osmRef } = feature.properties;
    if (osmRef === null) {
        return false;
    }
    return osmRef === otherFeature.properties.osmRef;
};

// Photon can give the same place several times, which its own dedupe misses:
// - an OSM object, once for each of its tags, under names that can differ
// - a long road or a big park, which OSM maps as many pieces with the same name
// https://github.com/komoot/photon/blob/master/docs/api-v1.md#dedupe-results
const isSamePlace: SamePlaceRule<Feature> = (
    featureAndPlace,
    otherFeatureAndPlace,
) => {
    return (
        featureAndPlace.place.label === otherFeatureAndPlace.place.label ||
        isSameOsmObject(featureAndPlace.feature, otherFeatureAndPlace.feature)
    );
};

export const groupFeatures: PlaceGrouper<Feature> = (features) => {
    return groupSamePlaces(features, createPlace, isSamePlace);
};

export class PhotonGeocoder implements Geocoder {
    constructor(
        private readonly url: string,
        private readonly options: GeocoderOptions = {},
    ) {}

    async searchPlaces(search: PlaceSearch): Promise<Place[]> {
        return this.fetchPlaces(
            'api',
            createSearchParams(search),
            search.language,
        );
    }

    async lookUpPlace(lookup: PlaceLookup): Promise<Place | null> {
        const { id, language } = lookup;
        const parsedId = parsePlaceId(id);
        if (!parsedId) {
            return null;
        }
        // Finds the place among the places with its tag around its position
        const places = await this.fetchPlaces(
            'reverse',
            createReverseParams(parsedId),
            language,
        );
        return places.find((place) => place.id === id) ?? null;
    }

    private async fetchPlaces(
        path: string,
        params: URLSearchParams,
        language: LanguageTag | undefined,
    ) {
        const response = await Utils.fetchUpstream(() =>
            fetch(`${this.url}/${path}?${params.toString()}`, {
                // Photon's lang parameter would refuse the languages the
                // instance doesn't have, and regional tags like "fr-CA"
                headers: createLanguageHeaders(language),
            }),
        );
        if (!response.ok) {
            throw new Utils.HttpUpstreamError({
                status: response.status,
                data: await response.text(),
            });
        }
        const data = await Utils.readUpstreamJson(response);
        this.options.onResponse?.(data);
        const features = parseFeatures(FeatureSchema, data);
        return createPlaces(features, groupFeatures);
    }
}
