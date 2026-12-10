import type * as Utils from 'utils';
import { z } from 'zod';

// The services answer in GeoJSON
const RawResponseSchema = z.object({
    features: z.array(
        z.object({
            geometry: z.object({
                coordinates: z.tuple([z.number(), z.number()]),
            }),
        }),
    ),
});

// The position of each result the service gave, in its order
export const readRawPositions = (rawResponse: unknown): Utils.LngLat[] => {
    const { features } = RawResponseSchema.parse(rawResponse);
    return features.map((feature) => {
        const [lng, lat] = feature.geometry.coordinates;
        return { lng, lat };
    });
};
