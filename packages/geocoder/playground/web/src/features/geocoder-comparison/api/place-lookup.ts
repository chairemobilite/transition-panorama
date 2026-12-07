import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';

import {
    createGeocoder,
    type Place,
    type PlaceLookup,
} from '../../../../../../src';
import type { GeocoderConfig } from '../../../config/config';

export interface LookupResult {
    place: Place | null;
    // As the service gave it. Undefined when the geocoder asked nothing, like
    // for an id it can't parse.
    raw: unknown;
}

const fetchPlaceLookup = async (
    geocoderConfig: GeocoderConfig,
    lookup: PlaceLookup,
): Promise<LookupResult> => {
    let raw: unknown;
    const geocoder = createGeocoder(
        geocoderConfig.providerName,
        geocoderConfig.url,
        {
            onResponse: (data) => {
                raw = data;
            },
        },
    );
    const place = await geocoder.lookUpPlace(lookup);
    return { place, raw };
};

// Looks up nothing until there's a lookup
export const usePlaceLookupQuery = (
    geocoderConfig: GeocoderConfig,
    lookup: PlaceLookup | null,
) => {
    return useQuery(
        queryOptions({
            queryKey: [
                'placeLookup',
                geocoderConfig.url,
                lookup?.id,
                lookup?.language,
            ],
            queryFn: lookup
                ? () => fetchPlaceLookup(geocoderConfig, lookup)
                : skipToken,
            staleTime: Infinity,
        }),
    );
};
