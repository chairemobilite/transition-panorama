import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import * as YAML from 'yaml';
import { z } from 'zod';

import { geocoderProviderNames } from '../src/geocoder-provider-names';

const configFileName = 'config.yaml';

export const configPath = fileURLToPath(
    new URL(configFileName, import.meta.url),
);

// Like utils' schemas, which Vite can't load here: it leaves packages to Node,
// which can't run their TypeScript source
const LngLatSchema = z.object({
    lng: z.number().min(-180).max(180),
    lat: z.number().min(-90).max(90),
});

const MapCameraSchema = z.object({
    center: LngLatSchema,
    zoom: z.number().min(0).max(24),
});

const ConfigSchema = z.object({
    // The geocoders to search with
    geocoders: z.array(
        z.object({
            // Tells it apart from the others
            name: z.string().min(1),
            // Photon, Pelias or Nominatim
            provider: z.enum(geocoderProviderNames),
            // The service's base url
            url: z.url(),
            // The least time between two searches
            throttleMs: z.number().int().positive().default(300),
            // Unchecked params for each path under the url
            params: z
                .record(z.string(), z.record(z.string(), z.string()))
                .default({}),
            // Allows many searches in a row, unlike most public instances
            isBatchable: z.boolean().default(false),
        }),
    ),
    // The focus the searches start with: places closer to it come first
    defaultFocus: LngLatSchema.optional(),
    // The map the places are shown on
    map: z
        .object({
            // The url of the map's style
            style: z
                .url()
                .default('https://tiles.openfreemap.org/styles/positron'),
            // Where the map starts
            defaultCamera: MapCameraSchema.default({
                center: { lng: 0, lat: 20 },
                zoom: 1,
            }),
        })
        .prefault({}),
    // Identifies you to the public APIs
    userAgent: z.string().min(1),
});

export type Config = z.infer<typeof ConfigSchema>;

export const readConfig = (): Config => {
    if (!existsSync(configPath)) {
        throw new Error(
            `Missing ${configFileName} in the playground: copy and edit config.example.yaml to start`,
        );
    }
    return ConfigSchema.parse(YAML.parse(readFileSync(configPath, 'utf8')));
};
