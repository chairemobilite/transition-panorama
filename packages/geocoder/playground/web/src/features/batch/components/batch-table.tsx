import { useTable } from '@tanstack/react-table';

import type { SearchCase } from '../../../../../benchmark/search-case';

import {
    batchTableColumnHelper,
    batchTableFeatures,
} from './batch-table-features';
import { searchCasesColumn } from './search-cases-column';

// Stable, as the table recomputes its rows when they change
const columns = batchTableColumnHelper.columns([searchCasesColumn]);
const noSearchCases: SearchCase[] = [];

const BatchTable = () => {
    const table = useTable({
        features: batchTableFeatures,
        columns,
        data: noSearchCases,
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
