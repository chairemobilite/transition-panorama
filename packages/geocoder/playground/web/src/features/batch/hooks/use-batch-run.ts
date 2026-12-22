import { type Dispatch, type SetStateAction, useState } from 'react';
import * as Utils from 'utils';

import { createGeocoder } from '../../../../../../src';
import {
    type PlaceSearchResult,
    runPlaceSearch,
} from '../../../../../benchmark/place-search-result';
import {
    createPlaceSearch,
    type SearchCase,
    type SearchOptions,
} from '../../../../../benchmark/search-case';
import type { GeocoderConfig } from '../../../config/config';
import type { GeocoderColumn } from '../types/geocoder-column';

const searchOptions: SearchOptions = {
    isWithLanguage: false,
    isWithFocus: false,
};

const runSearchCase = async (
    geocoderConfig: GeocoderConfig,
    searchCase: SearchCase,
): Promise<Utils.Result<PlaceSearchResult, string>> => {
    try {
        const placeSearchResult = await runPlaceSearch(
            (options) => {
                return createGeocoder(
                    geocoderConfig.providerName,
                    geocoderConfig.url,
                    options,
                );
            },
            createPlaceSearch(searchCase, searchOptions),
        );
        return Utils.ok(placeSearchResult);
    } catch (error) {
        return Utils.err(
            error instanceof Error ? error.message : String(error),
        );
    }
};

export const useBatchRun = (
    setGeocoderColumns: Dispatch<SetStateAction<GeocoderColumn[]>>,
) => {
    const [isRunning, setIsRunning] = useState(false);

    const addSearchCaseResult = (
        columnIndex: number,
        searchCaseResult: Utils.Result<PlaceSearchResult, string>,
    ) => {
        setGeocoderColumns((previous) => {
            const geocoderColumn = previous.at(columnIndex);
            if (!geocoderColumn) {
                return previous;
            }
            return previous.with(columnIndex, {
                ...geocoderColumn,
                searchCaseResults: [
                    ...geocoderColumn.searchCaseResults,
                    searchCaseResult,
                ],
            });
        });
    };

    const runColumn = async (
        geocoderConfig: GeocoderConfig,
        columnIndex: number,
        searchCases: SearchCase[],
    ) => {
        // One after the other, not to overload the geocoder
        for (const searchCase of searchCases) {
            addSearchCaseResult(
                columnIndex,
                await runSearchCase(geocoderConfig, searchCase),
            );
        }
    };

    const run = async (
        geocoderColumns: GeocoderColumn[],
        searchCases: SearchCase[],
    ) => {
        setGeocoderColumns((previous) => {
            return previous.map((geocoderColumn) => {
                return { ...geocoderColumn, searchCaseResults: [] };
            });
        });
        setIsRunning(true);
        await Promise.all(
            geocoderColumns.map((geocoderColumn, columnIndex) => {
                return runColumn(
                    geocoderColumn.geocoderConfig,
                    columnIndex,
                    searchCases,
                );
            }),
        );
        setIsRunning(false);
    };

    return { isRunning, run };
};
