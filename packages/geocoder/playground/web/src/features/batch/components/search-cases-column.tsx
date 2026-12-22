import type { HeaderContext } from '@tanstack/react-table';

import type { SearchCase } from '../../../../../benchmark/search-case';
import FileLoader from '../../../components/file-loader';

import {
    type batchTableFeatures,
    batchTableColumnHelper,
} from './batch-table-features';

const SearchCasesHeader = (
    props: HeaderContext<typeof batchTableFeatures, SearchCase, string>,
) => {
    const { meta } = props.table.options;
    if (!meta) {
        throw new Error('The search cases column needs the table meta');
    }
    const { searchCases, onSearchCasesLoad } = meta;

    return (
        <FileLoader
            label={
                searchCases
                    ? `Search cases (${searchCases.length})`
                    : 'Search cases'
            }
            onLoad={onSearchCasesLoad}
        />
    );
};

export const searchCasesColumn = batchTableColumnHelper.accessor('text', {
    id: 'searchCase',
    header: SearchCasesHeader,
});
