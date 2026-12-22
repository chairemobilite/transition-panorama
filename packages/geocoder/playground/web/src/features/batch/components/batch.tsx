import { useState } from 'react';
import type * as Utils from 'utils';

import type { SearchCase } from '../../../../../benchmark/search-case';
import { parseSearchCases } from '../../../../../benchmark/search-cases-csv';
import type { GeocoderConfig } from '../../../config/config';
import type { GeocoderColumn } from '../types/geocoder-column';

import BatchTable from './batch-table';

const Batch = () => {
    // Null until a file is loaded
    const [parsedSearchCases, setParsedSearchCases] = useState<Utils.Result<
        SearchCase[],
        string
    > | null>(null);
    const [geocoderColumns, setGeocoderColumns] = useState<GeocoderColumn[]>(
        [],
    );

    const loadSearchCases = (csvText: string) => {
        setParsedSearchCases(parseSearchCases(csvText));
    };
    const selectColumnGeocoder = (
        columnIndex: number,
        geocoderConfig: GeocoderConfig,
    ) => {
        setGeocoderColumns((previous) => {
            return previous.with(columnIndex, { geocoderConfig });
        });
    };
    const addGeocoderColumn = (geocoderConfig: GeocoderConfig) => {
        setGeocoderColumns((previous) => {
            return [...previous, { geocoderConfig }];
        });
    };

    return (
        <main className="flex flex-col gap-4 p-4">
            <BatchTable
                geocoderColumns={geocoderColumns}
                meta={{
                    searchCases: parsedSearchCases?.isOk
                        ? parsedSearchCases.value
                        : undefined,
                    onSearchCasesLoad: loadSearchCases,
                    onColumnGeocoderSelect: selectColumnGeocoder,
                    onGeocoderColumnAdd: addGeocoderColumn,
                }}
            />
            {parsedSearchCases === null || parsedSearchCases.isOk ? null : (
                <pre className="max-h-64 overflow-auto rounded border border-red-300 bg-red-50 p-2 text-sm whitespace-pre-wrap text-red-800">
                    {parsedSearchCases.error}
                </pre>
            )}
        </main>
    );
};

export default Batch;
