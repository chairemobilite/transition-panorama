import { distance } from '@turf/turf';
import type * as Utils from 'utils';

import type { Place } from '../../src';

export interface Score {
    queryCount: number;
    // The queries whose first place is the searched one
    foundFirstCount: number;
    // The queries with the searched place among their places
    foundCount: number;
}

const isNearExpectedPosition = (
    place: Place,
    expectedPosition: Utils.LngLat,
    maxDistanceMeters: number,
) => {
    const distanceMeters = distance(
        [place.position.lng, place.position.lat],
        [expectedPosition.lng, expectedPosition.lat],
        { units: 'meters' },
    );
    return distanceMeters <= maxDistanceMeters;
};

/**
 * The rank of the searched place among the places, from 1, or null when none
 * is near the expected position
 * @param maxDistanceMeters How far a place can be from the expected position
 * and still be the searched one
 */
export const findRank = (
    places: Place[],
    expectedPosition: Utils.LngLat,
    maxDistanceMeters: number,
): number | null => {
    const index = places.findIndex((place) => {
        return isNearExpectedPosition(
            place,
            expectedPosition,
            maxDistanceMeters,
        );
    });
    return index === -1 ? null : index + 1;
};

// The score of the queries with these ranks
export const summarizeRanks = (ranks: (number | null)[]): Score => {
    return {
        queryCount: ranks.length,
        foundFirstCount: ranks.filter((rank) => rank === 1).length,
        foundCount: ranks.filter((rank) => rank !== null).length,
    };
};
