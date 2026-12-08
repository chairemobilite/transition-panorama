import type { Geocoder, Place } from '../../src';

import type { Query } from './queries';

// One query after the other, in their order
export const searchQueries = async (
    geocoder: Geocoder,
    queries: Query[],
): Promise<Place[][]> => {
    const results: Place[][] = [];
    for (const query of queries) {
        results.push(await geocoder.searchPlaces(query.search));
    }
    return results;
};
