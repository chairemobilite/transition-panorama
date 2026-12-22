import {
    createColumnHelper,
    metaHelper,
    tableFeatures,
} from '@tanstack/react-table';

import type { SearchCase } from '../../../../../benchmark/search-case';

// What the headers and cells need from the page
export interface BatchTableMeta {
    searchCases: SearchCase[] | undefined;
    onSearchCasesLoad: (csvText: string) => void;
}

export const batchTableFeatures = tableFeatures({
    tableMeta: metaHelper<BatchTableMeta>(),
});

export const batchTableColumnHelper = createColumnHelper<
    typeof batchTableFeatures,
    SearchCase
>();
