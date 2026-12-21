import { destination } from '@turf/turf';
import { describe, expect, it } from 'vitest';

import { findRank, summarizeRanks } from './scores';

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
                [nearPosition, farPosition],
                expectedPosition,
                maxDistanceMeters,
            ),
        ).toBe(1);
    });

    it('ranks the searched place further down', () => {
        expect(
            findRank(
                [farPosition, nearPosition],
                expectedPosition,
                maxDistanceMeters,
            ),
        ).toBe(2);
    });

    it('gives null without the searched place', () => {
        expect(
            findRank([farPosition], expectedPosition, maxDistanceMeters),
        ).toBe(null);
    });

    it('takes a result within the given distance as the searched place', () => {
        expect(findRank([farPosition], expectedPosition, 30)).toBe(1);
    });
});

it('counts the search cases found in each top, and at all', () => {
    expect(summarizeRanks([1, 2, 3, null, 1], [1, 2])).toEqual({
        searchCaseCount: 5,
        foundInTopCounts: [2, 3],
        foundCount: 4,
    });
});
