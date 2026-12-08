import { expect, it } from 'vitest';

import type { Geocoder } from '../../src';

import { searchQueries } from './searches';

const position = { lng: 1, lat: 2 };

const createQuery = (text: string) => {
    return { search: { text }, expectedPosition: position };
};

// Finds one place named like the text
const geocoder: Geocoder = {
    searchPlaces: (search) => {
        return Promise.resolve([
            { id: search.text, label: search.text, position },
        ]);
    },
    lookUpPlace: () => Promise.resolve(null),
};

it('gives the places found for each query, in their order', async () => {
    const results = await searchQueries(geocoder, [
        createQuery('text'),
        createQuery('other text'),
    ]);
    expect(results).toMatchObject([
        [{ label: 'text' }],
        [{ label: 'other text' }],
    ]);
});
