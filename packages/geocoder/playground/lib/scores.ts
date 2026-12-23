import { distance } from '@turf/turf';
import type * as Utils from 'utils';

import type { Bbox } from '../../src/features';

import type { PlaceSearchResult } from './place-search-result';
import {
    type RawLocation,
    type RawResultReader,
    readRaws,
} from './raw-results';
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

const measureMeters = (from: Utils.LngLat, to: Utils.LngLat) => {
    return distance([from.lng, from.lat], [to.lng, to.lat], {
        units: 'meters',
    });
};

const isBetweenWestAndEast = (lng: number, west: number, east: number) => {
    // A box across the antimeridian, like Fiji's, has a west greater than its
    // east: its longitudes are those from the west to 180, and from -180 to
    // the east
    return west <= east
        ? lng >= west && lng <= east
        : lng >= west || lng <= east;
};

// The point of the box nearest to the position, the position itself when the
// box holds it
const findNearestPosition = (
    position: Utils.LngLat,
    bbox: Bbox,
): Utils.LngLat => {
    const lat = Math.min(Math.max(position.lat, bbox.south), bbox.north);
    if (isBetweenWestAndEast(position.lng, bbox.west, bbox.east)) {
        return { lng: position.lng, lat };
    }
    const west = { lng: bbox.west, lat };
    const east = { lng: bbox.east, lat };
    return measureMeters(position, west) <= measureMeters(position, east)
        ? west
        : east;
};

const isAtExpectedPosition = (
    location: RawLocation,
    expectedPosition: Utils.LngLat,
    maxDistanceMeters: number,
) => {
    const nearestPosition = location.bbox
        ? findNearestPosition(expectedPosition, location.bbox)
        : location.position;
    return (
        measureMeters(nearestPosition, expectedPosition) <= maxDistanceMeters
    );
};

/**
 * The rank of the searched place among the results, from 1, or null when none
 * is at the expected position
 * @param locationsByResult Each result's locations: it is the searched place
 * when any of them is at the expected position
 * @param maxDistanceMeters How far a location, or its box when it has one, can
 * be from the expected position and still be the searched place
 */
export const findRank = (
    locationsByResult: RawLocation[][],
    expectedPosition: Utils.LngLat,
    maxDistanceMeters: number,
): number | null => {
    const index = locationsByResult.findIndex((locations) => {
        return locations.some((location) => {
            return isAtExpectedPosition(
                location,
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
 * @param maxDistanceMeters How far a location, or its box when it has one, can
 * be from the expected position and still be the searched place
 */
export const rankSearchCaseResult = (
    searchCase: SearchCase,
    placeSearchResult: PlaceSearchResult,
    rawResultReader: RawResultReader,
    maxDistanceMeters: number,
): SearchCaseRanks => {
    const { places, rawResponse } = placeSearchResult;
    const { findRawGroups, readRawLocation } = rawResultReader;
    const rawGroups = findRawGroups(rawResponse);
    // A place is at the expected position when any of the raw results it
    // merges is
    const placeLocations = places.map((place) => {
        const rawGroup = rawGroups.find((group) => {
            return group.placeId === place.id;
        });
        // A bug of the geocoder
        if (!rawGroup) {
            throw new Error(`The place ${place.id} has no raw results`);
        }
        return rawGroup.raws.map(readRawLocation);
    });
    const rawLocations = readRaws(rawResponse).map((raw) => {
        return [readRawLocation(raw)];
    });
    return {
        rank: findRank(
            placeLocations,
            searchCase.expectedPosition,
            maxDistanceMeters,
        ),
        rawRank: findRank(
            rawLocations,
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
