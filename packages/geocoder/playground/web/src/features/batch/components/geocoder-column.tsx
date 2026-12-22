import type { HeaderContext } from '@tanstack/react-table';

import type { SearchCase } from '../../../../../benchmark/search-case';
import { config } from '../../../config/config';
import type { GeocoderColumn } from '../types/geocoder-column';

import {
    type batchTableFeatures,
    batchTableColumnHelper,
} from './batch-table-features';
import GeocoderSelect from './geocoder-select';

type BatchHeaderContext = HeaderContext<typeof batchTableFeatures, SearchCase>;

const batchableGeocoderConfigs = config.geocoders.filter((geocoderConfig) => {
    return geocoderConfig.isBatchable;
});

const GeocoderHeader = (props: BatchHeaderContext) => {
    const tableMeta = props.table.options.meta;
    const columnMeta = props.column.columnDef.meta;
    if (!tableMeta || !columnMeta) {
        throw new Error('A geocoder column needs the table and column meta');
    }
    const { onColumnGeocoderSelect } = tableMeta;
    const { geocoderColumn, columnIndex } = columnMeta;

    return (
        <GeocoderSelect
            geocoderConfigs={batchableGeocoderConfigs}
            selectedGeocoderConfig={geocoderColumn.geocoderConfig}
            onSelect={(geocoderConfig) => {
                onColumnGeocoderSelect(columnIndex, geocoderConfig);
            }}
        />
    );
};

const AddGeocoderHeader = (props: BatchHeaderContext) => {
    const tableMeta = props.table.options.meta;
    if (!tableMeta) {
        throw new Error('The geocoder adding column needs the table meta');
    }

    return (
        <GeocoderSelect
            geocoderConfigs={batchableGeocoderConfigs}
            selectedGeocoderConfig={undefined}
            onSelect={tableMeta.onGeocoderColumnAdd}
        />
    );
};

export const createGeocoderColumn = (
    geocoderColumn: GeocoderColumn,
    columnIndex: number,
) => {
    return batchTableColumnHelper.display({
        id: `geocoder-${columnIndex}`,
        header: GeocoderHeader,
        meta: { geocoderColumn, columnIndex },
    });
};

export const addGeocoderColumn = batchTableColumnHelper.display({
    id: 'add-geocoder',
    header: AddGeocoderHeader,
});
