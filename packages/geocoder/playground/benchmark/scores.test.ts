import { destination } from '@turf/turf';
import { describe, expect, it } from 'vitest';

import { findRank, summarizeRanks } from './scores';

const maxDistanceMeters = 10;

const expectedPosition = { lng: 0, lat: 0 };

// A place this far north of the expected position
const createPlaceAt = (distanceMeters: number) => {
    // Never 0, only for the types
    const [lng = 0, lat = 0] = destination(
        [expectedPosition.lng, expectedPosition.lat],
        distanceMeters,
        0,
        { units: 'meters' },
    ).geometry.coordinates;
    return {
        id: String(distanceMeters),
        label: String(distanceMeters),
        position: { lng, lat },
    };
};

const nearPlace = createPlaceAt(5);

const farPlace = createPlaceAt(20);

describe('findRank', () => {
    it('ranks the searched place first', () => {
        expect(
            findRank(
                [nearPlace, farPlace],
                expectedPosition,
                maxDistanceMeters,
            ),
        ).toBe(1);
    });

    it('ranks the searched place further down', () => {
        expect(
            findRank(
                [farPlace, nearPlace],
                expectedPosition,
                maxDistanceMeters,
            ),
        ).toBe(2);
    });

    it('gives null without the searched place', () => {
        expect(findRank([farPlace], expectedPosition, maxDistanceMeters)).toBe(
            null,
        );
    });

    it('takes a place within the given distance as the searched one', () => {
        expect(findRank([farPlace], expectedPosition, 30)).toBe(1);
    });
});

it('counts the queries found first, and those found at all', () => {
    expect(summarizeRanks([1, 2, null, 1])).toEqual({
        queryCount: 4,
        foundFirstCount: 2,
        foundCount: 3,
    });
});
