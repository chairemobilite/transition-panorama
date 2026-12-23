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

// A partial schema of Pelias' answers
// https://github.com/pelias/documentation/blob/master/autocomplete.md
// https://github.com/pelias/documentation/blob/master/place.md

export const FeatureSchema = z.object({
    geometry: PointGeometrySchema,
    bbox: GeoJsonBboxSchema.optional(),
    properties: z.object({
        gid: z.string(),
        label: z.string(),
    }),
});

type Feature = z.infer<typeof FeatureSchema>;

const createAutocompleteParams = (search: PlaceSearch) => {
    const { text, focus } = search;
    const params = new URLSearchParams({ text });
    if (focus) {
        params.set('focus.point.lon', String(focus.lng));
        params.set('focus.point.lat', String(focus.lat));
    }
    return params;
};

const createPlaceId = (feature: Feature) => {
    return feature.properties.gid;
};

const createPlace = (feature: Feature): Place => {
    const { geometry, properties } = feature;
    return {
        id: createPlaceId(feature),
        label: properties.label,
        position: {
            lng: geometry.coordinates[0],
            lat: geometry.coordinates[1],
        },
    };
};

// TODO: Pelias leaves the address out of the labels of venues, so the stores of
// a chain in a city share one, like "Dollarama, Montreal, QC, Canada". This
// wrongly makes them a single place.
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

export class PeliasGeocoder implements Geocoder {
    constructor(
        private readonly url: string,
        private readonly options: GeocoderOptions = {},
    ) {}

    async searchPlaces(search: PlaceSearch): Promise<Place[]> {
        const features = await this.fetchFeatures(
            'autocomplete',
            createAutocompleteParams(search),
            search.language,
        );
        return createPlaces(features, groupFeatures);
    }

    async lookUpPlace(lookup: PlaceLookup): Promise<Place | null> {
        const { id, language } = lookup;
        const [feature] = await this.fetchFeatures(
            'place',
            new URLSearchParams({ ids: id }),
            language,
        );
        if (!feature) {
            return null;
        }
        return createPlace(feature);
    }

    private async fetchFeatures(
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
        return features;
    }
}
