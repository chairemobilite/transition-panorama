import { destination } from '@turf/turf';
import * as Utils from 'utils';
import { describe, expect, it } from 'vitest';

import type { RawGroup, RawResultReader } from './raw-results';
import { findRank, rankSearchCaseResult, summarizeRanks } from './scores';

const maxDistanceMeters = 10;

const expectedPosition = { lng: 0, lat: 0 };

// A position this far north of the expected one
const createPositionAt = (distanceMeters: number) => {
    // Never 0, only for the types
    const [lng = 0, lat = 0] = destination(
        [expectedPosition.lng, expectedPosition.lat],
        distanceMeters,
        0,
        { units: 'meters' },
    ).geometry.coordinates;
    return { lng, lat };
};

const nearPosition = createPositionAt(5);

const farPosition = createPositionAt(20);

describe('findRank', () => {
    it('ranks the searched place first', () => {
        expect(
            findRank(
                [[nearPosition], [farPosition]],
                expectedPosition,
                maxDistanceMeters,
            ),
        ).toBe(1);
    });

    it('ranks the searched place further down', () => {
        expect(
            findRank(
                [[farPosition], [nearPosition]],
                expectedPosition,
                maxDistanceMeters,
            ),
        ).toBe(2);
    });

    it('gives null without the searched place', () => {
        expect(
            findRank([[farPosition]], expectedPosition, maxDistanceMeters),
        ).toBe(null);
    });

    it('takes a result within the given distance as the searched place', () => {
        expect(findRank([[farPosition]], expectedPosition, 30)).toBe(1);
    });

    it('takes a result with any of its positions near as the searched place', () => {
        expect(
            findRank(
                [[farPosition, nearPosition]],
                expectedPosition,
                maxDistanceMeters,
            ),
        ).toBe(1);
    });
});

const createPlace = (id: string, position: Utils.LngLat) => {
    return { id, label: 'label', position };
};

const searchCase = { text: 'text', expectedPosition };

// Reads raw results that are only positions, with the places made of the given
// groups
const createRawResultReader = (rawGroups: RawGroup[]): RawResultReader => {
    return {
        findRawGroups: () => rawGroups,
        readRawPosition: (raw) => Utils.LngLatSchema.parse(raw),
    };
};

describe('rankSearchCaseResult', () => {
    it('ranks the places and the raw results apart', () => {
        const placeSearchResult = {
            places: [createPlace('near', nearPosition)],
            rawResponse: { features: [farPosition, nearPosition] },
        };
        expect(
            rankSearchCaseResult(
                searchCase,
                placeSearchResult,
                createRawResultReader([
                    { raws: [nearPosition], placeId: 'near' },
                ]),
                maxDistanceMeters,
            ),
        ).toEqual({ rank: 1, rawRank: 2 });
    });

    it('finds a place by any of the raw results it merges', () => {
        const raws = [farPosition, nearPosition];
        const placeSearchResult = {
            places: [createPlace('merged', farPosition)],
            rawResponse: { features: raws },
        };
        expect(
            rankSearchCaseResult(
                searchCase,
                placeSearchResult,
                createRawResultReader([{ raws, placeId: 'merged' }]),
                maxDistanceMeters,
            ).rank,
        ).toBe(1);
    });

    it('fails on a place without raw results', () => {
        const placeSearchResult = {
            places: [createPlace('alone', nearPosition)],
            rawResponse: { features: [] },
        };
        expect(() => {
            return rankSearchCaseResult(
                searchCase,
                placeSearchResult,
                createRawResultReader([]),
                maxDistanceMeters,
            );
        }).toThrow();
    });
});

it('counts the search cases found in each top, and at all', () => {
    expect(summarizeRanks([1, 2, 3, null, 1], [1, 2])).toEqual({
        searchCaseCount: 5,
        foundInTopCounts: [2, 3],
        foundCount: 4,
    });
});
