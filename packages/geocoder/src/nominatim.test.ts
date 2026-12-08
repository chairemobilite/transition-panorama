import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import * as Utils from 'utils';
import {
    afterAll,
    afterEach,
    beforeAll,
    describe,
    expect,
    it,
    vi,
} from 'vitest';

import { NominatimGeocoder } from './nominatim';

const nominatimUrl = 'http://nominatim.test';

const position = { lng: 1, lat: 2 };

const createFeature = (properties: Record<string, unknown>) => {
    return {
        type: 'Feature',
        geometry: {
            type: 'Point',
            coordinates: [position.lng, position.lat],
        },
        properties: {
            category: 'category',
            type: 'type',
            display_name: 'Name, City',
            ...properties,
        },
    };
};

// A feature, and the place it becomes
const feature = createFeature({ osm_type: 'way', osm_id: 3 });
const place = { id: 'W3', label: 'Name, City', position };

// A feature that isn't an OSM object, like a postcode, and the id of its place
const nonOsmProperties = {
    category: 'place',
    type: 'postcode',
    name: 'H2X 1Y4',
};
const nonOsmFeature = createFeature(nonOsmProperties);
const nonOsmId = 'place=postcode/H2X 1Y4@1,2';

const server = setupServer();

beforeAll(() => {
    server.listen({ onUnhandledFrame: 'error' });
});

afterEach(() => {
    server.resetHandlers();
});

afterAll(() => {
    server.close();
});

// Answers the requests to a path with the features, and returns spies called
// with the search params and the Accept-Language header of each request
const setUpFakeEndpoint = (path: string, features: unknown[]) => {
    const searchParamsSpy =
        vi.fn<(searchParams: Record<string, string>) => void>();
    const languageSpy = vi.fn<(language: string | null) => void>();
    server.use(
        http.get(`${nominatimUrl}/${path}`, (info) => {
            const { searchParams } = new URL(info.request.url);
            searchParamsSpy(Object.fromEntries(searchParams));
            languageSpy(info.request.headers.get('Accept-Language'));
            return HttpResponse.json({ type: 'FeatureCollection', features });
        }),
    );
    return { searchParamsSpy, languageSpy };
};

const geocoder = new NominatimGeocoder(nominatimUrl);

describe('searchPlaces', () => {
    it('sends the text, and a box around the focus', async () => {
        const { searchParamsSpy } = setUpFakeEndpoint('search', []);
        const focusBoxHalfSizeDegrees = 1;
        await new NominatimGeocoder(nominatimUrl, {
            focusBoxHalfSizeDegrees,
        }).searchPlaces({ text: 'text', focus: { lng: 1, lat: 10 } });
        expect(searchParamsSpy).toHaveBeenCalledWith({
            q: 'text',
            format: 'geojson',
            viewbox: '0,9,2,11',
        });
    });

    it('sends only the text without a focus', async () => {
        const { searchParamsSpy } = setUpFakeEndpoint('search', []);
        await geocoder.searchPlaces({ text: 'text' });
        expect(searchParamsSpy).toHaveBeenCalledWith({
            q: 'text',
            format: 'geojson',
        });
    });

    it('cuts the box at the poles and the antimeridian', async () => {
        const { searchParamsSpy } = setUpFakeEndpoint('search', []);
        const focusBoxHalfSizeDegrees = 1;
        await new NominatimGeocoder(nominatimUrl, {
            focusBoxHalfSizeDegrees,
        }).searchPlaces({ text: 'text', focus: { lng: 180, lat: -90 } });
        expect(searchParamsSpy).toHaveBeenCalledWith(
            expect.objectContaining({ viewbox: '179,-90,180,-89' }),
        );
    });

    it('returns the features as places', async () => {
        setUpFakeEndpoint('search', [feature]);
        expect(await geocoder.searchPlaces({ text: 'text' })).toEqual([place]);
    });

    it('prefixes the ids with the OSM type of each place', async () => {
        setUpFakeEndpoint('search', [
            createFeature({ osm_type: 'node', osm_id: 1, display_name: 'A' }),
            createFeature({ osm_type: 'way', osm_id: 2, display_name: 'B' }),
            createFeature({
                osm_type: 'relation',
                osm_id: 3,
                display_name: 'C',
            }),
        ]);
        const places = await geocoder.searchPlaces({ text: 'text' });
        expect(places.map((foundPlace) => foundPlace.id)).toEqual([
            'N1',
            'W2',
            'R3',
        ]);
    });

    it('identifies a feature that is no OSM object by its tag, name and position', async () => {
        setUpFakeEndpoint('search', [nonOsmFeature]);
        const [foundPlace] = await geocoder.searchPlaces({ text: 'text' });
        expect(foundPlace?.id).toBe(nonOsmId);
    });

    it('skips the other features without a known OSM type and id', async () => {
        setUpFakeEndpoint('search', [
            createFeature({}),
            createFeature({ osm_type: 'other', osm_id: 4 }),
            feature,
        ]);
        expect(await geocoder.searchPlaces({ text: 'text' })).toEqual([place]);
    });

    it('keeps only the first of the features with the same label', async () => {
        setUpFakeEndpoint('search', [
            feature,
            createFeature({ osm_type: 'node', osm_id: 4 }),
        ]);
        expect(await geocoder.searchPlaces({ text: 'text' })).toEqual([place]);
    });
});

describe('lookUpPlace', () => {
    it('sends the id', async () => {
        const { searchParamsSpy } = setUpFakeEndpoint('lookup', []);
        await geocoder.lookUpPlace({ id: place.id });
        expect(searchParamsSpy).toHaveBeenCalledWith({
            osm_ids: place.id,
            format: 'geojson',
        });
    });

    it('returns the feature as a place', async () => {
        setUpFakeEndpoint('lookup', [feature]);
        expect(await geocoder.lookUpPlace({ id: place.id })).toEqual(place);
    });

    it('returns null when no place has the id', async () => {
        setUpFakeEndpoint('lookup', []);
        expect(await geocoder.lookUpPlace({ id: place.id })).toBe(null);
    });

    it('returns null without a request for an id it never makes', async () => {
        const lookupSpies = setUpFakeEndpoint('lookup', []);
        const searchSpies = setUpFakeEndpoint('search', []);
        expect(await geocoder.lookUpPlace({ id: 'W3x' })).toBe(null);
        expect(lookupSpies.searchParamsSpy).not.toHaveBeenCalled();
        expect(searchSpies.searchParamsSpy).not.toHaveBeenCalled();
    });

    describe('features that are no OSM objects', () => {
        it('searches the name in a box around the position', async () => {
            const { searchParamsSpy } = setUpFakeEndpoint('search', []);
            await geocoder.lookUpPlace({ id: 'place=postcode/H2X 1Y4@10,20' });
            expect(searchParamsSpy).toHaveBeenCalledWith({
                q: 'H2X 1Y4',
                viewbox: '9.99,19.99,10.01,20.01',
                bounded: '1',
                format: 'geojson',
            });
        });

        it('finds the place with the id among the ones around', async () => {
            setUpFakeEndpoint('search', [
                createFeature({
                    ...nonOsmProperties,
                    name: 'Other name',
                    display_name: 'Other name, City',
                }),
                nonOsmFeature,
            ]);
            const foundPlace = await geocoder.lookUpPlace({ id: nonOsmId });
            expect(foundPlace?.id).toBe(nonOsmId);
        });

        it('returns null when no place around has the id', async () => {
            setUpFakeEndpoint('search', [
                createFeature({
                    ...nonOsmProperties,
                    name: 'Other name',
                    display_name: 'Other name, City',
                }),
            ]);
            expect(await geocoder.lookUpPlace({ id: nonOsmId })).toBe(null);
        });
    });
});

describe('language', () => {
    it('sends the language of a search', async () => {
        const { languageSpy } = setUpFakeEndpoint('search', []);
        await geocoder.searchPlaces({ text: 'text', language: 'fr-CA' });
        expect(languageSpy).toHaveBeenCalledWith('fr-CA');
    });

    it('sends the language of a lookup', async () => {
        const { languageSpy } = setUpFakeEndpoint('lookup', []);
        await geocoder.lookUpPlace({ id: place.id, language: 'fr-CA' });
        expect(languageSpy).toHaveBeenCalledWith('fr-CA');
    });
});

describe('onResponse', () => {
    it('receives the answer as it came', async () => {
        setUpFakeEndpoint('search', [feature]);
        const onResponse = vi.fn();
        await new NominatimGeocoder(nominatimUrl, { onResponse }).searchPlaces({
            text: 'text',
        });
        expect(onResponse).toHaveBeenCalledWith({
            type: 'FeatureCollection',
            features: [feature],
        });
    });
});

describe('errors', () => {
    it('throws an HttpUpstreamError with the HTTP error', async () => {
        server.use(
            http.get(`${nominatimUrl}/search`, () => {
                return new HttpResponse('Bad request', { status: 400 });
            }),
        );
        const search = geocoder.searchPlaces({ text: 'text' });
        await expect(search).rejects.toBeInstanceOf(Utils.HttpUpstreamError);
        await expect(search).rejects.toMatchObject({
            status: 400,
            data: 'Bad request',
        });
    });

    it('throws an UpstreamError when Nominatim is unreachable', async () => {
        server.use(
            http.get(`${nominatimUrl}/search`, () => {
                return HttpResponse.error();
            }),
        );
        await expect(geocoder.searchPlaces({ text: 'text' })).rejects.toThrow(
            new Utils.UpstreamError('Request failed'),
        );
    });

    it('throws an UpstreamError on an unexpected answer', async () => {
        server.use(
            http.get(`${nominatimUrl}/search`, () => {
                return HttpResponse.json({ results: [] });
            }),
        );
        await expect(geocoder.searchPlaces({ text: 'text' })).rejects.toThrow(
            new Utils.UpstreamError('Unexpected answer'),
        );
    });

    it('throws an UpstreamError on an answer that is not JSON', async () => {
        server.use(
            http.get(`${nominatimUrl}/search`, () => {
                return new HttpResponse('Not JSON');
            }),
        );
        await expect(geocoder.searchPlaces({ text: 'text' })).rejects.toThrow(
            new Utils.UpstreamError('Unexpected answer'),
        );
    });
});
