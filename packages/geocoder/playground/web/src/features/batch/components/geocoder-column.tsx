import type { CellContext, HeaderContext } from '@tanstack/react-table';

import type { SearchCase } from '../../../../../benchmark/search-case';
import { config } from '../../../config/config';
import type { GeocoderColumn } from '../types/geocoder-column';

import {
    type batchTableFeatures,
    batchTableColumnHelper,
} from './batch-table-features';
import GeocoderSelect from './geocoder-select';

type BatchHeaderContext = HeaderContext<typeof batchTableFeatures, SearchCase>;
type BatchCellContext = CellContext<typeof batchTableFeatures, SearchCase>;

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

const GeocoderCell = (props: BatchCellContext) => {
    const columnMeta = props.column.columnDef.meta;
    if (!columnMeta) {
        throw new Error('A geocoder column needs the column meta');
    }
    const searchCaseResult = columnMeta.geocoderColumn.searchCaseResults.at(
        props.row.index,
    );
    if (!searchCaseResult) {
        return null;
    }
    if (!searchCaseResult.isOk) {
        return <span className="text-red-800">{searchCaseResult.error}</span>;
    }
    const [firstPlace] = searchCaseResult.value.places;
    if (!firstPlace) {
        return <span className="text-gray-500">No places</span>;
    }
    return firstPlace.label;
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
        cell: GeocoderCell,
        meta: { geocoderColumn, columnIndex },
    });
};

export const addGeocoderColumn = batchTableColumnHelper.display({
    id: 'add-geocoder',
    header: AddGeocoderHeader,
});
