import { expect, it } from 'vitest';

import { createLookupOutcome } from './lookup-outcome';

const searchedPlace = {
    id: 'id',
    label: 'Label',
    position: { lng: 1, lat: 2 },
};

it('finds the same place', () => {
    expect(createLookupOutcome(searchedPlace, { ...searchedPlace })).toBe(
        'samePlace',
    );
});

it('finds no place', () => {
    expect(createLookupOutcome(searchedPlace, null)).toBe('notFound');
});

it('finds a different place', () => {
    expect(
        createLookupOutcome(searchedPlace, {
            ...searchedPlace,
            label: 'Other label',
        }),
    ).toBe('differentPlace');
});
