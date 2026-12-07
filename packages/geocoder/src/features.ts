import * as Utils from 'utils';
import { z } from 'zod';

// The services answer in GeoJSON
const FeatureCollectionSchema = z.object({ features: z.array(z.unknown()) });

// Skips the features that don't fit the schema, not the whole answer.
// Services like Photon and Nominatim don't say which fields are always there,
// so one unexpected feature shouldn't lose the others.
export const parseFeatures = <Feature>(
    featureSchema: z.ZodType<Feature>,
    data: unknown,
): Feature[] => {
    const { features } = Utils.parseUpstreamResponse(
        FeatureCollectionSchema,
        data,
    );
    return features.flatMap((feature) => {
        const result = featureSchema.safeParse(feature);
        return result.success ? [result.data] : [];
    });
};
