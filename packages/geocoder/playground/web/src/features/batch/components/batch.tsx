import { useState } from 'react';
import type * as Utils from 'utils';

import type { SearchCase } from '../../../../../benchmark/search-case';
import { parseSearchCases } from '../../../../../benchmark/search-cases-csv';

import BatchTable from './batch-table';

const Batch = () => {
    // Null until a file is loaded
    const [parsedSearchCases, setParsedSearchCases] = useState<Utils.Result<
        SearchCase[],
        string
    > | null>(null);

    const loadSearchCases = (csvText: string) => {
        setParsedSearchCases(parseSearchCases(csvText));
    };

    return (
        <main className="flex flex-col gap-4 p-4">
            <BatchTable
                searchCases={
                    parsedSearchCases?.isOk
                        ? parsedSearchCases.value
                        : undefined
                }
                onSearchCasesLoad={loadSearchCases}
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
