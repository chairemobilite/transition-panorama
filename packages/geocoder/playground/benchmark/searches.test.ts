import { expect, it } from 'vitest';

import type { Geocoder, GeocoderOptions } from '../../src';

import { runSearchCases } from './searches';

const position = { lng: 1, lat: 2 };

const createSearchCase = (text: string) => {
    return { text, expectedPosition: position };
};

// Finds one place named like the text, from a raw answer holding the text
const createGeocoder = (options: GeocoderOptions): Geocoder => {
    return {
        searchPlaces: (search) => {
            options.onResponse?.({ text: search.text });
            return Promise.resolve([
                {
                    id: search.text,
                    label: search.text,
                    position,
                },
            ]);
        },
        lookUpPlace: () => Promise.resolve(null),
    };
};

it('gives the places and the raw answer of each search case, in their order', async () => {
    const results = await runSearchCases(
        createGeocoder,
        [createSearchCase('text'), createSearchCase('other text')],
        { isWithLanguage: false, isWithFocus: false },
    );
    expect(results).toMatchObject([
        { places: [{ label: 'text' }], rawResponse: { text: 'text' } },
        {
            places: [{ label: 'other text' }],
            rawResponse: { text: 'other text' },
        },
    ]);
});
