import { distance } from '@turf/turf';
import type * as Utils from 'utils';

import type { PlaceSearchResult } from './place-search-result';
import { type RawResultReader, readRaws } from './raw-results';
import type { SearchCase } from './search-case';

export interface SearchCaseRanks {
    // Among the places the geocoder gives
    rank: number | null;
    // Among the results as the service answered them, before they were made
    // into places
    rawRank: number | null;
}

export interface Score {
    searchCaseCount: number;
    // The search cases with the searched place among their first places, for
    // each of the given counts, in their order
    foundInTopCounts: number[];
    // The search cases with the searched place among their places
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
 * @param positionsByResult Each result's positions: it is the searched place
 * when any of them is near the expected position
 * @param maxDistanceMeters How far a result can be from the expected position
 * and still be the searched place
 */
export const findRank = (
    positionsByResult: Utils.LngLat[][],
    expectedPosition: Utils.LngLat,
    maxDistanceMeters: number,
): number | null => {
    const index = positionsByResult.findIndex((positions) => {
        return positions.some((position) => {
            return isNearExpectedPosition(
                position,
                expectedPosition,
                maxDistanceMeters,
            );
        });
    });
    return index === -1 ? null : index + 1;
};

/**
 * @param rawResultReader Reads the raw answer of the geocoder that made the
 * places
 * @param maxDistanceMeters How far a result can be from the expected position
 * and still be the searched place
 */
export const rankSearchCaseResult = (
    searchCase: SearchCase,
    placeSearchResult: PlaceSearchResult,
    rawResultReader: RawResultReader,
    maxDistanceMeters: number,
): SearchCaseRanks => {
    const { places, rawResponse } = placeSearchResult;
    const { findRawGroups, readRawPosition } = rawResultReader;
    const rawGroups = findRawGroups(rawResponse);
    // A place is near when any of the raw results it merges is
    const placePositions = places.map((place) => {
        const rawGroup = rawGroups.find((group) => {
            return group.placeId === place.id;
        });
        // A bug of the geocoder
        if (!rawGroup) {
            throw new Error(`The place ${place.id} has no raw results`);
        }
        return rawGroup.raws.map(readRawPosition);
    });
    const rawPositions = readRaws(rawResponse).map((raw) => {
        return [readRawPosition(raw)];
    });
    return {
        rank: findRank(
            placePositions,
            searchCase.expectedPosition,
            maxDistanceMeters,
        ),
        rawRank: findRank(
            rawPositions,
            searchCase.expectedPosition,
            maxDistanceMeters,
        ),
    };
};

/**
 * The score of the search cases with these ranks
 * @param topCounts How many first places to look among, like 1 and 4
 */
export const summarizeRanks = (
    ranks: (number | null)[],
    topCounts: number[],
): Score => {
    return {
        searchCaseCount: ranks.length,
        foundInTopCounts: topCounts.map((topCount) => {
            return ranks.filter((rank) => rank !== null && rank <= topCount)
                .length;
        }),
        foundCount: ranks.filter((rank) => rank !== null).length,
    };
};
