import Papa from 'papaparse';
import * as Utils from 'utils';
import { z } from 'zod';

import type { LanguageTag, PlaceSearch } from '../../src';

export interface SearchCase {
    search: PlaceSearch;
    expectedPosition: Utils.LngLat;
    // The language the search was made in
    language?: LanguageTag | undefined;
    // Where the places closer should come first
    focus?: Utils.LngLat | undefined;
}

// Ensure an empty cell does not give 0
const NumberCellSchema = z.string().trim().min(1).pipe(z.coerce.number());

// An empty cell gives no value, like a missing column
const EmptyCellSchema = z.literal('').transform(() => undefined);

const RowSchema = z
    .object({
        query: z.string().trim().min(1),
        lat: NumberCellSchema.pipe(Utils.LatitudeSchema),
        lng: NumberCellSchema.pipe(Utils.LongitudeSchema),
        language: EmptyCellSchema.or(Utils.LanguageTagSchema).optional(),
        focus_lat: EmptyCellSchema.or(
            NumberCellSchema.pipe(Utils.LatitudeSchema),
        ).optional(),
        focus_lng: EmptyCellSchema.or(
            NumberCellSchema.pipe(Utils.LongitudeSchema),
        ).optional(),
    })
    .refine((row) => {
        return (row.focus_lat === undefined) === (row.focus_lng === undefined);
    }, 'Expected both focus_lat and focus_lng, or neither');

type Row = z.infer<typeof RowSchema>;

const createFocus = (row: Row): Utils.LngLat | undefined => {
    if (row.focus_lat === undefined || row.focus_lng === undefined) {
        return undefined;
    }
    return { lng: row.focus_lng, lat: row.focus_lat };
};

const createSearchCase = (row: Row): SearchCase => {
    return {
        search: { text: row.query },
        expectedPosition: { lng: row.lng, lat: row.lat },
        language: row.language,
        focus: createFocus(row),
    };
};

export const parseSearchCases = (
    csvText: string,
): Utils.Result<SearchCase[], string> => {
    // Not streamed: the files are expected to be small, and validating them
    // first finds the invalid rows before any time is spent searching.
    const { data: rows } = Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,
    });
    const result = z.array(RowSchema).safeParse(rows);
    if (!result.success) {
        return Utils.err(z.prettifyError(result.error));
    }
    return Utils.ok(result.data.map(createSearchCase));
};
