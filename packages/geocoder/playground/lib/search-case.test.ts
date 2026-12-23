import { expect, it } from 'vitest';

import { createPlaceSearch } from './search-case';

const searchCase = {
    text: 'text',
    language: 'fr-CA',
    focus: { lng: 3, lat: 4 },
    expectedPosition: { lng: 1, lat: 2 },
};

it('searches with the text only, unless asked', () => {
    expect(
        createPlaceSearch(searchCase, {
            isWithLanguage: false,
            isWithFocus: false,
        }),
    ).toEqual({ text: 'text', language: undefined, focus: undefined });
});

it('searches with the language and the focus, when asked', () => {
    expect(
        createPlaceSearch(searchCase, {
            isWithLanguage: true,
            isWithFocus: true,
        }),
    ).toEqual({
        text: 'text',
        language: 'fr-CA',
        focus: { lng: 3, lat: 4 },
    });
});
