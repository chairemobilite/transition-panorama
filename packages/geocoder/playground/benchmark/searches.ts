import type { Geocoder, GeocoderOptions, Place } from '../../src';

import type { Query } from './queries';

export interface SearchResult {
    places: Place[];
    // As the service answered, before it was made into places
    rawResponse: unknown;
}

// One query after the other, in their order
export const searchQueries = async (
    createGeocoder: (options: GeocoderOptions) => Geocoder,
    queries: Query[],
): Promise<SearchResult[]> => {
    let rawResponse: unknown;
    const geocoder = createGeocoder({
        onResponse: (response) => {
            rawResponse = response;
        },
    });
    const results: SearchResult[] = [];
    for (const query of queries) {
        const places = await geocoder.searchPlaces(query.search);
        results.push({ places, rawResponse });
    }
    return results;
};
