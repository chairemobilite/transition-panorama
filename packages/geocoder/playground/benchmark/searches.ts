import type { Geocoder, GeocoderOptions, Place } from '../../src';

import type { SearchCase } from './queries';

export interface SearchResult {
    places: Place[];
    // As the service answered, before it was made into places
    rawResponse: unknown;
}

// One search case after the other, in their order
export const runSearchCases = async (
    createGeocoder: (options: GeocoderOptions) => Geocoder,
    searchCases: SearchCase[],
): Promise<SearchResult[]> => {
    let rawResponse: unknown;
    const geocoder = createGeocoder({
        onResponse: (response) => {
            rawResponse = response;
        },
    });
    const results: SearchResult[] = [];
    for (const searchCase of searchCases) {
        const places = await geocoder.searchPlaces(searchCase.search);
        results.push({ places, rawResponse });
    }
    return results;
};
