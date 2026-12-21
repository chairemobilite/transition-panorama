import type { Geocoder, GeocoderOptions, Place, PlaceSearch } from '../../src';

export interface PlaceSearchResult {
    places: Place[];
    // As the service answered, before it was made into places
    rawResponse: unknown;
}

export const runPlaceSearch = async (
    createGeocoder: (options: GeocoderOptions) => Geocoder,
    search: PlaceSearch,
): Promise<PlaceSearchResult> => {
    let rawResponse: unknown;
    const geocoder = createGeocoder({
        onResponse: (response) => {
            rawResponse = response;
        },
    });
    const places = await geocoder.searchPlaces(search);
    return { places, rawResponse };
};
