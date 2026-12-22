import { batchTableColumnHelper } from './batch-table-features';

export const searchCasesColumn = batchTableColumnHelper.accessor('text', {
    id: 'searchCase',
    header: 'Search cases',
});
