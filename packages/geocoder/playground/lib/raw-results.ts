import type * as Utils from 'utils';
import { z } from 'zod';

import type { GeocoderProviderName, Place } from '../../src';
import { type Bbox, FeatureCollectionSchema } from '../../src/features';
import * as Nominatim from '../../src/nominatim';
import * as Pelias from '../../src/pelias';
import * as Photon from '../../src/photon';
import type { PlaceGrouper } from '../../src/place-groups';

// The raw results the geocoder makes one place of
export interface RawGroup {
    // As the service gave them, the place being made of the first
    raws: unknown[];
    // The id of the place the geocoder makes of them, or null when it makes
    // none
    placeId: string | null;
}

const createRawGroupFinder = <Feature>(
    featureSchema: z.ZodType<Feature>,
    groupFeatures: PlaceGrouper<Feature>,
) => {
    return (response: unknown): RawGroup[] => {
        const raws =
            FeatureCollectionSchema.safeParse(response).data?.features ?? [];
        // Each group keeps the index of its first raw result in the answer,
        // to be in the service's order
        const groups: { rawIndex: number; group: RawGroup }[] = [];
        const rawIndexes = new Map<Feature, number>();
        raws.forEach((raw, index) => {
            const result = featureSchema.safeParse(raw);
            if (result.success) {
                rawIndexes.set(result.data, index);
            } else {
                groups.push({
                    rawIndex: index,
                    group: { raws: [raw], placeId: null },
                });
            }
        });
        // Never -1, only for the types
        const findRawIndex = (feature: Feature) =>
            rawIndexes.get(feature) ?? -1;
        for (const placeGroup of groupFeatures([...rawIndexes.keys()])) {
            const [first] = placeGroup;
            groups.push({
                rawIndex: findRawIndex(first.feature),
                group: {
                    raws: placeGroup.map((featureAndPlace) =>
                        raws.at(findRawIndex(featureAndPlace.feature)),
                    ),
                    placeId: first.place.id,
                },
            });
        }
        return groups
            .toSorted((a, b) => a.rawIndex - b.rawIndex)
            .map(({ group }) => group);
    };
};

// Where a raw result is
export interface RawLocation {
    position: Utils.LngLat;
    bbox: Bbox | undefined;
}

// How to read a geocoder's raw results
export interface RawResultReader {
    // Splits the answer in the groups of raw results it makes places of
    findRawGroups: (response: unknown) => RawGroup[];
    // Throws on a raw result that doesn't fit the geocoder's schema
    readRawLocation: (raw: unknown) => RawLocation;
}

const createRawResultReader = <
    Feature extends { geometry: { coordinates: [number, number] } },
>(
    featureSchema: z.ZodType<Feature>,
    groupFeatures: PlaceGrouper<Feature>,
    findBbox: (feature: Feature) => Bbox | undefined,
): RawResultReader => {
    return {
        findRawGroups: createRawGroupFinder(featureSchema, groupFeatures),
        readRawLocation: (raw) => {
            const feature = featureSchema.parse(raw);
            const [lng, lat] = feature.geometry.coordinates;
            return { position: { lng, lat }, bbox: findBbox(feature) };
        },
    };
};

export const rawResultReaders = {
    nominatim: createRawResultReader(
        Nominatim.FeatureSchema,
        Nominatim.groupFeatures,
        (feature) => feature.bbox,
    ),
    pelias: createRawResultReader(
        Pelias.FeatureSchema,
        Pelias.groupFeatures,
        (feature) => feature.bbox,
    ),
    photon: createRawResultReader(
        Photon.FeatureSchema,
        Photon.groupFeatures,
        (feature) => feature.properties.extent,
    ),
} satisfies Record<GeocoderProviderName, RawResultReader>;

// Each result the service gave, in its order
export const readRaws = (rawResponse: unknown): unknown[] => {
    return FeatureCollectionSchema.parse(rawResponse).features;
};

export interface SearchResult {
    // Null for raw results of which the geocoder returned no place, like the
    // ones that don't match its schema
    place: Place | null;
    // As the service gave them: the raw results merged into the place, to be
    // compared with the one the place was made of
    raws: unknown[];
}

export interface SearchResults {
    // In the order of the service's answer
    results: SearchResult[];
    // Returned without a raw result of the same id, which is a bug
    placesWithoutRaw: Place[];
}

export const matchPlaces = (
    rawGroups: RawGroup[],
    places: Place[],
): SearchResults => {
    return {
        results: rawGroups.map((rawGroup) => {
            return {
                place:
                    places.find((place) => place.id === rawGroup.placeId) ??
                    null,
                raws: rawGroup.raws,
            };
        }),
        placesWithoutRaw: places.filter(
            (place) =>
                !rawGroups.some((rawGroup) => rawGroup.placeId === place.id),
        ),
    };
};
