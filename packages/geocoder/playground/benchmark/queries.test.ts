import { expect, it } from 'vitest';

import { createPlaceSearch, parseSearchCases } from './queries';

it('reads the text and the expected position', () => {
    const csvText = ['query,lat,lng', 'text,2,1'].join('\n');
    expect(parseSearchCases(csvText)).toEqual({
        isOk: true,
        value: [
            {
                text: 'text',
                language: undefined,
                focus: undefined,
                expectedPosition: { lng: 1, lat: 2 },
            },
        ],
    });
});

it('reads the language, when a row has one', () => {
    const csvText = [
        'query,lat,lng,language',
        'text,2,1,fr-CA',
        'text,2,1,',
    ].join('\n');
    expect(parseSearchCases(csvText)).toMatchObject({
        isOk: true,
        value: [{ language: 'fr-CA' }, { language: undefined }],
    });
});

it('reads the focus, when a row has one', () => {
    const csvText = [
        'query,lat,lng,focus_lat,focus_lng',
        'text,2,1,4,3',
        'text,2,1,,',
    ].join('\n');
    expect(parseSearchCases(csvText)).toMatchObject({
        isOk: true,
        value: [{ focus: { lng: 3, lat: 4 } }, { focus: undefined }],
    });
});

it.each([
    ['no text', ',2,1'],
    ['a blank text', '  ,2,1'],
    ['no latitude', 'text,,1'],
    ['a latitude out of range', 'text,95,1'],
    ['a latitude that is not a number', 'text,not a number,1'],
    ['a longitude out of range', 'text,2,181'],
])('fails on a row with %s', (_problem, row) => {
    const csvText = ['query,lat,lng', 'text,2,1', row].join('\n');
    expect(parseSearchCases(csvText)).toMatchObject({ isOk: false });
});

it.each([
    ['a focus latitude without its longitude', 'text,2,1,4,'],
    ['a focus latitude out of range', 'text,2,1,95,3'],
])('fails on a row with %s', (_problem, row) => {
    const csvText = ['query,lat,lng,focus_lat,focus_lng', row].join('\n');
    expect(parseSearchCases(csvText)).toMatchObject({ isOk: false });
});

it('fails on a row with a language that is not a language tag', () => {
    const csvText = ['query,lat,lng,language', 'text,2,1,fr_CA'].join('\n');
    expect(parseSearchCases(csvText)).toMatchObject({ isOk: false });
});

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
