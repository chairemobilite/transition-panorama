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
    geocoders: z.array(
        z.object({
            name: z.string().min(1),
            provider: z.enum(geocoderProviderNames),
            url: z.url(),
            throttleMs: z.number().int().positive().default(300),
            // Unchecked params for each path under the url
            params: z
                .record(z.string(), z.record(z.string(), z.string()))
                .default({}),
            // Searched by the benchmark, which sends many requests: never for
            // public instances
            isBenchmarked: z.boolean().default(false),
        }),
    ),
    defaultFocus: LngLatSchema.optional(),
    map: z
        .object({
            style: z
                .url()
                .default('https://tiles.openfreemap.org/styles/positron'),
            defaultCamera: MapCameraSchema.default({
                center: { lng: 0, lat: 20 },
                zoom: 1,
            }),
        })
        .prefault({}),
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
