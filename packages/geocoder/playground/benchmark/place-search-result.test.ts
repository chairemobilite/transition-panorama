import { expect, it } from 'vitest';

import type { Geocoder, GeocoderOptions } from '../../src';

import { runPlaceSearch } from './place-search-result';

// Finds one place named like the text, from a raw answer holding the text
const createGeocoder = (options: GeocoderOptions): Geocoder => {
    return {
        searchPlaces: (search) => {
            options.onResponse?.({ text: search.text });
            return Promise.resolve([
                {
                    id: search.text,
                    label: search.text,
                    position: { lng: 1, lat: 2 },
                },
            ]);
        },
        lookUpPlace: () => Promise.resolve(null),
    };
};

it('gives the places with the raw answer they were made from', async () => {
    const result = await runPlaceSearch(createGeocoder, {
        text: 'text',
    });
    expect(result).toMatchObject({
        places: [{ label: 'text' }],
        rawResponse: { text: 'text' },
    });
});
