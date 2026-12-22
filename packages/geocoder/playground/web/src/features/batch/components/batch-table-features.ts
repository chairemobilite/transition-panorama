import {
    createColumnHelper,
    metaHelper,
    tableFeatures,
} from '@tanstack/react-table';

import type { SearchCase } from '../../../../../benchmark/search-case';
import type { GeocoderConfig } from '../../../config/config';
import type { GeocoderColumn } from '../types/geocoder-column';

// What the headers and cells need from the page
export interface BatchTableMeta {
    searchCases: SearchCase[] | undefined;
    onSearchCasesLoad: (csvText: string) => void;
    onColumnGeocoderSelect: (
        columnIndex: number,
        geocoderConfig: GeocoderConfig,
    ) => void;
    onGeocoderColumnAdd: (geocoderConfig: GeocoderConfig) => void;
}

// What a geocoder column's header and cells need from it
export interface BatchColumnMeta {
    geocoderColumn: GeocoderColumn;
    // Among the geocoder columns
    columnIndex: number;
}

export const batchTableFeatures = tableFeatures({
    tableMeta: metaHelper<BatchTableMeta>(),
    columnMeta: metaHelper<BatchColumnMeta>(),
});

export const batchTableColumnHelper = createColumnHelper<
    typeof batchTableFeatures,
    SearchCase
>();
