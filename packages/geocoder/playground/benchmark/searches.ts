import type { Geocoder, GeocoderOptions, Place } from '../../src';

import {
    createPlaceSearch,
    type SearchCase,
    type SearchOptions,
} from './search-case';

export interface SearchResult {
    places: Place[];
    // As the service answered, before it was made into places
    rawResponse: unknown;
}

// One search case after the other, in their order
export const runSearchCases = async (
    createGeocoder: (options: GeocoderOptions) => Geocoder,
    searchCases: SearchCase[],
    searchOptions: SearchOptions,
): Promise<SearchResult[]> => {
    let rawResponse: unknown;
    const geocoder = createGeocoder({
        onResponse: (response) => {
            rawResponse = response;
        },
    });
    const results: SearchResult[] = [];
    for (const searchCase of searchCases) {
        const places = await geocoder.searchPlaces(
            createPlaceSearch(searchCase, searchOptions),
        );
        results.push({ places, rawResponse });
    }
    return results;
};
