import { describe, expect, it } from 'vitest';

import { rawResultReaders, readRaws } from './raw-results';

const createPeliasFeature = (bbox?: number[]) => {
    return {
        geometry: { coordinates: [1, 2] },
        bbox,
        properties: { gid: 'gid', label: 'label' },
    };
};

const createPhotonFeature = (extent?: number[]) => {
    return {
        geometry: { coordinates: [1, 2] },
        properties: {
            osm_key: 'place',
            osm_value: 'city',
            name: 'name',
            extent,
        },
    };
};

const createNominatimFeature = (bbox: number[]) => {
    return {
        geometry: { coordinates: [1, 2] },
        bbox,
        properties: {
            category: 'place',
            type: 'city',
            name: 'name',
            display_name: 'name',
        },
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

describe('readRawLocation', () => {
    const bbox = { west: 0, south: 1, east: 2, north: 3 };

    it('reads the position of a result without a box', () => {
        expect(
            rawResultReaders.pelias.readRawLocation(createPeliasFeature()),
        ).toEqual({ position: { lng: 1, lat: 2 }, bbox: undefined });
    });

    it('reads the box of Pelias and Nominatim', () => {
        expect(
            rawResultReaders.pelias.readRawLocation(
                createPeliasFeature([0, 1, 2, 3]),
            ).bbox,
        ).toEqual(bbox);
        expect(
            rawResultReaders.nominatim.readRawLocation(
                createNominatimFeature([0, 1, 2, 3]),
            ).bbox,
        ).toEqual(bbox);
    });

    it("reads Photon's extent", () => {
        expect(
            rawResultReaders.photon.readRawLocation(
                createPhotonFeature([0, 3, 2, 1]),
            ).bbox,
        ).toEqual(bbox);
    });

    it("fails on a result that doesn't fit the geocoder's schema", () => {
        expect(() => {
            return rawResultReaders.pelias.readRawLocation({
                geometry: { coordinates: [1, 2] },
            });
        }).toThrow();
    });
});
