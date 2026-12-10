import { expect, it } from 'vitest';

import { readRawPositions } from './raw-positions';

const createPointFeature = (lng: number, lat: number) => {
    return { geometry: { type: 'Point', coordinates: [lng, lat] } };
};

it('reads the position of each result, in their order', () => {
    expect(
        readRawPositions({
            features: [createPointFeature(1, 2), createPointFeature(3, 4)],
        }),
    ).toEqual([
        { lng: 1, lat: 2 },
        { lng: 3, lat: 4 },
    ]);
});

it('reads no positions when there are no results', () => {
    expect(readRawPositions({ features: [] })).toEqual([]);
});

it('fails on an answer that is not GeoJSON', () => {
    expect(() => readRawPositions({ results: [] })).toThrow();
});

it('fails on a result without valid coordinates', () => {
    const brokenFeature = {
        geometry: { type: 'Point', coordinates: ['1', '2'] },
    };
    expect(() => {
        return readRawPositions({ features: [brokenFeature] });
    }).toThrow();
});
