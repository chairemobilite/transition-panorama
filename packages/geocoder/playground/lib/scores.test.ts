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

// Where a result without a box is
const createLocation = (position: Utils.LngLat) => {
    return { position, bbox: undefined };
};

const nearLocation = createLocation(nearPosition);

const farLocation = createLocation(farPosition);

describe('findRank', () => {
    it('ranks the searched place first', () => {
        expect(
            findRank(
                [[nearLocation], [farLocation]],
                expectedPosition,
                maxDistanceMeters,
            ),
        ).toBe(1);
    });

    it('ranks the searched place further down', () => {
        expect(
            findRank(
                [[farLocation], [nearLocation]],
                expectedPosition,
                maxDistanceMeters,
            ),
        ).toBe(2);
    });

    it('gives null without the searched place', () => {
        expect(
            findRank([[farLocation]], expectedPosition, maxDistanceMeters),
        ).toBe(null);
    });

    it('takes a result within the given distance as the searched place', () => {
        expect(findRank([[farLocation]], expectedPosition, 30)).toBe(1);
    });

    it('takes a result with any of its locations near as the searched place', () => {
        expect(
            findRank(
                [[farLocation, nearLocation]],
                expectedPosition,
                maxDistanceMeters,
            ),
        ).toBe(1);
    });

    it('takes a result whose box holds the expected position, however far its point', () => {
        const location = {
            position: { lng: 1, lat: 1 },
            bbox: { west: -1, south: -1, east: 2, north: 2 },
        };
        expect(
            findRank([[location]], expectedPosition, maxDistanceMeters),
        ).toBe(1);
    });

    it('takes a result whose box is within the given distance', () => {
        const location = {
            position: { lng: 0, lat: 1 },
            bbox: { west: -1, south: nearPosition.lat, east: 1, north: 1 },
        };
        expect(
            findRank([[location]], expectedPosition, maxDistanceMeters),
        ).toBe(1);
    });

    // Just documenting the current behaviour.
    // Not sure what should happen in this case. Probably can't happen.
    it('leaves out a result whose box is farther than the given distance, however near its point', () => {
        const location = {
            position: nearPosition,
            bbox: { west: -1, south: farPosition.lat, east: 1, north: 1 },
        };
        expect(
            findRank([[location]], expectedPosition, maxDistanceMeters),
        ).toBe(null);
    });

    it('takes a box across the antimeridian', () => {
        const location = {
            position: { lng: 180, lat: 0 },
            bbox: { west: 179, south: -1, east: -179, north: 1 },
        };
        expect(
            findRank([[location]], { lng: -179.5, lat: 0 }, maxDistanceMeters),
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
        readRawLocation: (raw) => {
            return { position: Utils.LngLatSchema.parse(raw), bbox: undefined };
        },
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
