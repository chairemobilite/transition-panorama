import { createColumnHelper, tableFeatures } from '@tanstack/react-table';

import type { SearchCase } from '../../../../../benchmark/search-case';

export const batchTableFeatures = tableFeatures({});

export const batchTableColumnHelper = createColumnHelper<
    typeof batchTableFeatures,
    SearchCase
>();
