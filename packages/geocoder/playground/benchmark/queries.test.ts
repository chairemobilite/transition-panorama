import { expect, it } from 'vitest';

import { parseQueries } from './queries';

it('reads the text and the expected position', () => {
    const csvText = ['query,lat,lng', 'text,2,1'].join('\n');
    expect(parseQueries(csvText)).toEqual({
        isOk: true,
        value: [
            { search: { text: 'text' }, expectedPosition: { lng: 1, lat: 2 } },
        ],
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
    expect(parseQueries(csvText)).toMatchObject({ isOk: false });
});
