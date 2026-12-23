import * as Utils from 'utils';
import { z } from 'zod';

import {
    GeoJsonBboxSchema,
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

// A partial schema of Nominatim's answers
// https://nominatim.org/release-docs/latest/api/Search/
// https://nominatim.org/release-docs/latest/api/Lookup/
// https://nominatim.org/release-docs/latest/api/Output/

export const FeatureSchema = z.object({
    geometry: PointGeometrySchema,
    bbox: GeoJsonBboxSchema.optional(),
    properties: z
        .object({
            osm_type: z.string().optional(),
            osm_id: z.number().optional(),
            category: z.string(),
            type: z.string(),
            name: z.string().optional(),
            display_name: z.string(),
        })
        .transform((properties, context) => {
            const { osm_type, osm_id, name } = properties;
            const osmTypePrefix =
                osm_type === undefined ? undefined : osmTypePrefixes[osm_type];
            if (osmTypePrefix !== undefined && osm_id !== undefined) {
                // The OSM reference that lookups take, e.g. "W115802108"
                return { ...properties, osmRef: `${osmTypePrefix}${osm_id}` };
            }
            // The results that aren't OSM objects, like postcodes, have no OSM
            // type and id, so we identify them by their tag, name and position
            if (name === undefined) {
                context.addIssue({
                    code: 'custom',
                    message: 'Neither an OSM reference nor a name',
                });
                return z.NEVER;
            }
            return { ...properties, osmRef: null, name };
        }),
});

type Feature = z.infer<typeof FeatureSchema>;

// Results give the whole type, like "way", while lookups take its first letter
const osmTypePrefixes: Record<string, string> = {
    node: 'N',
    way: 'W',
    relation: 'R',
};

// OSM objects: their OSM reference, for lookups
// Others, like postcodes: their tag, name and position, for searches, e.g.
// "place=postcode/H2X 1Y4@-73.5694385,45.5093547"
const createPlaceId = (feature: Feature) => {
    const { geometry, properties } = feature;
    if (properties.osmRef !== null) {
        return properties.osmRef;
    }
    const { category, type, name } = properties;
    const [lng, lat] = geometry.coordinates;
    return `${category}=${type}/${name}@${lng},${lat}`;
};

const osmRefPattern = /^[NWR]\d+$/;

// What the id of a result that isn't an OSM object tells to find the place
// again
interface ParsedPlaceId {
    name: string;
    position: Utils.LngLat;
}

const tagPattern = /[^=/]+=[^/]+/;
const positionPattern = /(?<lng>[^,@]+),(?<lat>[^,@]+)/;
const placeIdPattern = new RegExp(
    `^${tagPattern.source}/(?<name>.+)@${positionPattern.source}$`,
);

const parsePlaceId = (id: string): ParsedPlaceId | null => {
    const groups = placeIdPattern.exec(id)?.groups;
    if (!groups) {
        return null;
    }
    const { name, lng, lat } = groups;
    // Never, only for the types
    if (name === undefined) {
        return null;
    }
    const result = Utils.LngLatSchema.safeParse({
        lng: Number(lng),
        lat: Number(lat),
    });
    return result.success ? { name, position: result.data } : null;
};

const clamp = (value: number, min: number, max: number) => {
    return Math.min(Math.max(value, min), max);
};

const createFocusBox = (
    focus: Utils.LngLat,
    focusBoxHalfSizeDegrees: number,
) => {
    return [
        clamp(focus.lng - focusBoxHalfSizeDegrees, -180, 180),
        clamp(focus.lat - focusBoxHalfSizeDegrees, -90, 90),
        clamp(focus.lng + focusBoxHalfSizeDegrees, -180, 180),
        clamp(focus.lat + focusBoxHalfSizeDegrees, -90, 90),
    ].join(',');
};

const createSearchParams = (
    search: PlaceSearch,
    focusBoxHalfSizeDegrees: number,
) => {
    const { text, focus } = search;
    const params = new URLSearchParams({ q: text, format: 'geojson' });
    if (focus) {
        params.set('viewbox', createFocusBox(focus, focusBoxHalfSizeDegrees));
    }
    return params;
};

// Enough to find a place around its position, without others of the same name
// elsewhere
const nameSearchBoxHalfSizeDegrees = 0.01;

const createNameSearchParams = (parsedPlaceId: ParsedPlaceId) => {
    const { name, position } = parsedPlaceId;
    return new URLSearchParams({
        q: name,
        viewbox: createFocusBox(position, nameSearchBoxHalfSizeDegrees),
        bounded: '1',
        format: 'geojson',
    });
};

const createPlace = (feature: Feature): Place => {
    const { geometry, properties } = feature;
    return {
        id: createPlaceId(feature),
        label: properties.display_name,
        position: {
            lng: geometry.coordinates[0],
            lat: geometry.coordinates[1],
        },
    };
};

const isSamePlace: SamePlaceRule<Feature> = (
    featureAndPlace,
    otherFeatureAndPlace,
) => {
    const { place } = featureAndPlace;
    const { place: otherPlace } = otherFeatureAndPlace;
    return place.label === otherPlace.label || place.id === otherPlace.id;
};

export const groupFeatures: PlaceGrouper<Feature> = (features) => {
    return groupSamePlaces(features, createPlace, isSamePlace);
};

const defaultFocusBoxHalfSizeDegrees = 0.5;

interface NominatimGeocoderOptions {
    onResponse?: GeocoderOptions['onResponse'];
    // Nominatim has no focus point, only a box whose places rank higher: the
    // box reaches this many degrees of longitude and latitude from the focus.
    focusBoxHalfSizeDegrees?: number | undefined;
}

export class NominatimGeocoder implements Geocoder {
    constructor(
        private readonly url: string,
        private readonly options: NominatimGeocoderOptions = {},
    ) {}

    async searchPlaces(search: PlaceSearch): Promise<Place[]> {
        return this.fetchPlaces(
            'search',
            createSearchParams(
                search,
                this.options.focusBoxHalfSizeDegrees ??
                    defaultFocusBoxHalfSizeDegrees,
            ),
            search.language,
        );
    }

    async lookUpPlace(lookup: PlaceLookup): Promise<Place | null> {
        const { id, language } = lookup;
        if (osmRefPattern.test(id)) {
            const [place] = await this.fetchPlaces(
                'lookup',
                new URLSearchParams({ osm_ids: id, format: 'geojson' }),
                language,
            );
            return place ?? null;
        }
        const parsedId = parsePlaceId(id);
        if (!parsedId) {
            return null;
        }
        // Finds the place among the places with its name around its position
        const places = await this.fetchPlaces(
            'search',
            createNameSearchParams(parsedId),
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
