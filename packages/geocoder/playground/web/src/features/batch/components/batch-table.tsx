import { useTable } from '@tanstack/react-table';
import { useMemo } from 'react';

import type { SearchCase } from '../../../../../benchmark/search-case';
import type { GeocoderColumn } from '../types/geocoder-column';

import {
    batchTableColumnHelper,
    batchTableFeatures,
    type BatchTableMeta,
} from './batch-table-features';
import { addGeocoderColumn, createGeocoderColumn } from './geocoder-column';
import { searchCasesColumn } from './search-cases-column';

interface BatchTableProps {
    geocoderColumns: GeocoderColumn[];
    meta: BatchTableMeta;
}

// Stable, as the table recomputes its rows when it changes
const noSearchCases: SearchCase[] = [];

const BatchTable = (props: BatchTableProps) => {
    const { geocoderColumns, meta } = props;
    // Stable while the geocoder columns are, as the table recomputes its
    // headers when they change
    const columns = useMemo(() => {
        return batchTableColumnHelper.columns([
            searchCasesColumn,
            ...geocoderColumns.map(createGeocoderColumn),
            addGeocoderColumn,
        ]);
    }, [geocoderColumns]);
    const table = useTable({
        features: batchTableFeatures,
        columns,
        data: meta.searchCases ?? noSearchCases,
        meta,
    });

    return (
        <table className="w-fit border-collapse text-left text-sm">
            <thead>
                {table.getHeaderGroups().map((headerGroup) => (
                    <tr key={headerGroup.id}>
                        {headerGroup.headers.map((header) => (
                            <th
                                key={header.id}
                                className="border border-gray-300 px-2 py-1 align-top font-normal"
                            >
                                <table.FlexRender header={header} />
                            </th>
                        ))}
                    </tr>
                ))}
            </thead>
            <tbody>
                {table.getRowModel().rows.map((row) => (
                    <tr key={row.id}>
                        {row.getAllCells().map((cell) => (
                            <td
                                key={cell.id}
                                className="border border-gray-300 px-2 py-1"
                            >
                                <table.FlexRender cell={cell} />
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
};

export default BatchTable;
