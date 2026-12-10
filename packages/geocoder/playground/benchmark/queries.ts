import Papa from 'papaparse';
import * as Utils from 'utils';
import { z } from 'zod';

import type { LanguageTag, PlaceSearch } from '../../src';

export interface Query {
    search: PlaceSearch;
    expectedPosition: Utils.LngLat;
    // The language the search was made in
    language?: LanguageTag | undefined;
}

// Ensure an empty cell does not give 0
const NumberCellSchema = z.string().trim().min(1).pipe(z.coerce.number());

// An empty cell, like a missing column, gives no language
const LanguageCellSchema = z
    .literal('')
    .transform(() => undefined)
    .or(Utils.LanguageTagSchema)
    .optional();

const RowSchema = z.object({
    query: z.string().trim().min(1),
    lat: NumberCellSchema.pipe(Utils.LatitudeSchema),
    lng: NumberCellSchema.pipe(Utils.LongitudeSchema),
    language: LanguageCellSchema,
});

type Row = z.infer<typeof RowSchema>;

const createQuery = (row: Row): Query => {
    return {
        search: { text: row.query },
        expectedPosition: { lng: row.lng, lat: row.lat },
        language: row.language,
    };
};

export const parseQueries = (
    csvText: string,
): Utils.Result<Query[], string> => {
    // Not streamed: the files are expected to be small, and validating them
    // first finds the invalid rows before any time is spent on queries.
    const { data: rows } = Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
    });
    const result = z.array(RowSchema).safeParse(rows);
    if (!result.success) {
        return Utils.err(z.prettifyError(result.error));
    }
    return Utils.ok(result.data.map(createQuery));
};
