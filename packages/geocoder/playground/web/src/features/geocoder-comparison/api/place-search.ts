import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';
import type * as Utils from 'utils';

import { createGeocoder, type PlaceSearch } from '../../../../../../src';
import { runPlaceSearch } from '../../../../../lib/place-search-result';
import {
    matchPlaces,
    rawResultReaders,
    type SearchResults,
} from '../../../../../lib/raw-results';
import type { GeocoderConfig } from '../../../config/config';

const fetchPlaceSearch = async (
    geocoderConfig: GeocoderConfig,
    search: PlaceSearch,
): Promise<SearchResults> => {
    const { places, rawResponse } = await runPlaceSearch((options) => {
        return createGeocoder(
            geocoderConfig.providerName,
            geocoderConfig.url,
            options,
        );
    }, search);
    const rawGroups =
        rawResultReaders[geocoderConfig.providerName].findRawGroups(
            rawResponse,
        );
    return matchPlaces(rawGroups, places);
};

export const createPlaceSearchQueryOptions = (
    geocoderConfig: GeocoderConfig,
    text: string,
    language: string,
    focus: Utils.LngLat | undefined,
) => {
    const trimmedText = text.trim();
    const trimmedLanguage = language.trim() || undefined;
    return queryOptions({
        queryKey: [
            'placeSearch',
            geocoderConfig.url,
            trimmedText,
            trimmedLanguage,
            focus,
        ],
        queryFn: trimmedText
            ? () =>
                  fetchPlaceSearch(geocoderConfig, {
                      text: trimmedText,
                      focus,
                      language: trimmedLanguage,
                  })
            : skipToken,
        // The previous results stay while typing, but not once the text is
        // erased
        placeholderData: (previousResults) => {
            return trimmedText ? previousResults : undefined;
        },
        staleTime: Infinity,
    });
};

export const usePlaceSearchQuery = (
    geocoderConfig: GeocoderConfig,
    text: string,
    language: string,
    focus: Utils.LngLat | undefined,
) => {
    return useQuery(
        createPlaceSearchQueryOptions(geocoderConfig, text, language, focus),
    );
};
