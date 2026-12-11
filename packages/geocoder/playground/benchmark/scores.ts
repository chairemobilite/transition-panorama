import { distance } from '@turf/turf';
import type * as Utils from 'utils';

export interface Score {
    queryCount: number;
    // The queries whose first place is the searched one
    foundFirstCount: number;
    // The queries with the searched place among their first places
    foundAmongFirstCount: number;
    // The queries with the searched place among their places
    foundCount: number;
}

const isNearExpectedPosition = (
    position: Utils.LngLat,
    expectedPosition: Utils.LngLat,
    maxDistanceMeters: number,
) => {
    const distanceMeters = distance(
        [position.lng, position.lat],
        [expectedPosition.lng, expectedPosition.lat],
        { units: 'meters' },
    );
    return distanceMeters <= maxDistanceMeters;
};

/**
 * The rank of the searched place among the results, from 1, or null when none
 * is near the expected position
 * @param maxDistanceMeters How far a result can be from the expected position
 * and still be the searched place
 */
export const findRank = (
    positions: Utils.LngLat[],
    expectedPosition: Utils.LngLat,
    maxDistanceMeters: number,
): number | null => {
    const index = positions.findIndex((position) => {
        return isNearExpectedPosition(
            position,
            expectedPosition,
            maxDistanceMeters,
        );
    });
    return index === -1 ? null : index + 1;
};

/**
 * The score of the queries with these ranks
 * @param firstCount How many places count as the first ones
 */
export const summarizeRanks = (
    ranks: (number | null)[],
    firstCount: number,
): Score => {
    return {
        queryCount: ranks.length,
        foundFirstCount: ranks.filter((rank) => rank === 1).length,
        foundAmongFirstCount: ranks.filter((rank) => {
            return rank !== null && rank <= firstCount;
        }).length,
        foundCount: ranks.filter((rank) => rank !== null).length,
    };
};
