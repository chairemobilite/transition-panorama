import { describe, expect, it } from 'vitest';

import { rawResultReaders, readRaws } from './raw-results';

const createPeliasFeature = () => {
    return {
        geometry: { coordinates: [1, 2] },
        properties: { gid: 'gid', label: 'label' },
    };
};

describe('readRaws', () => {
    it('reads each result, in their order', () => {
        const features = [createPeliasFeature(), createPeliasFeature()];
        expect(readRaws({ features })).toEqual(features);
    });

    it('fails on an answer that is not GeoJSON', () => {
        expect(() => readRaws({ results: [] })).toThrow();
    });
});

describe('readRawPosition', () => {
    it('reads the position of a result', () => {
        expect(
            rawResultReaders.pelias.readRawPosition(createPeliasFeature()),
        ).toEqual({ lng: 1, lat: 2 });
    });

    it("fails on a result that doesn't fit the geocoder's schema", () => {
        expect(() => {
            return rawResultReaders.pelias.readRawPosition({
                geometry: { coordinates: [1, 2] },
            });
        }).toThrow();
    });
});
