import * as Utils from 'utils';
import { expect, it } from 'vitest';
import { z } from 'zod';

import { parseFeatures } from './features';

const FeatureSchema = z.object({ name: z.string() });

it('parses the features', () => {
    expect(
        parseFeatures(FeatureSchema, {
            features: [{ name: 'A' }, { name: 'B' }],
        }),
    ).toEqual([{ name: 'A' }, { name: 'B' }]);
});

it("skips the features that don't fit the schema", () => {
    expect(
        parseFeatures(FeatureSchema, {
            features: [{ name: 1 }, { name: 'B' }],
        }),
    ).toEqual([{ name: 'B' }]);
});

it('throws an UpstreamError on an answer without features', () => {
    expect(() => parseFeatures(FeatureSchema, { results: [] })).toThrow(
        new Utils.UpstreamError('Unexpected answer'),
    );
});
