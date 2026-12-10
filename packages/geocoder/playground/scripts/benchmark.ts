import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { createServer } from 'vite';

import { createGeocoder, type Geocoder, type GeocoderOptions } from '../../src';
import { parseQueries, type Query } from '../benchmark/queries';
import { findRank, type Score, summarizeRanks } from '../benchmark/scores';
import { searchQueries } from '../benchmark/searches';
import { type Config, readConfig } from '../config';
import { createProxy, createProxyPath } from '../geocoder-proxy';

const defaultMaxDistanceMeters = 100;

const usage = `Usage: yarn benchmark <queries.csv> [--max-distance <meters>]

See the geocoder package's README for the CSV's columns and the options.`;

const fail: (message: string) => never = (message) => {
    console.error(message);
    process.exit(1);
};

const readOptions = () => {
    const { values: options, positionals } = parseArgs({
        allowPositionals: true,
        options: {
            'max-distance': {
                type: 'string',
                default: String(defaultMaxDistanceMeters),
            },
        },
    });
    const [queriesPath] = positionals;
    const maxDistanceMeters = Number(options['max-distance']);
    if (queriesPath === undefined || !(maxDistanceMeters > 0)) {
        return fail(usage);
    }
    return { queriesPath, maxDistanceMeters };
};

const findBenchmarkedGeocoders = (config: Config) => {
    const benchmarkedGeocoders = config.geocoders.flatMap(
        (geocoderConfig, index) => {
            return geocoderConfig.isBenchmarked
                ? [{ geocoderConfig, index }]
                : [];
        },
    );
    if (benchmarkedGeocoders.length === 0) {
        return fail('No geocoder has isBenchmarked: true in config.yaml');
    }
    return benchmarkedGeocoders;
};

const readQueries = (queriesPath: string) => {
    const parsedQueries = parseQueries(readFileSync(queriesPath, 'utf8'));
    if (!parsedQueries.isOk) {
        return fail(parsedQueries.error);
    }
    if (parsedQueries.value.length === 0) {
        return fail('The CSV has no queries');
    }
    return parsedQueries.value;
};

// A server with only the geocoders' proxy, to reach them as the web app does
const startProxyServer = async (config: Config) => {
    const server = await createServer({
        // A config file found in the folder would silently change the server
        configFile: false,
        // No app to serve
        appType: 'custom',
        // Only the benchmark's output
        logLevel: 'silent',
        // Nothing goes to a browser, so no dependency to scan for it
        optimizeDeps: { noDiscovery: true },
        server: {
            proxy: createProxy(config),
            // Nothing to reload
            watch: null,
        },
    });
    await server.listen();
    // Never empty, only for the types
    const [serverUrl = ''] = server.resolvedUrls?.local ?? [];
    return { server, origin: serverUrl.replace(/\/$/, '') };
};

const scoreGeocoder = async (
    createGeocoderWith: (options: GeocoderOptions) => Geocoder,
    queries: Query[],
    maxDistanceMeters: number,
): Promise<Score> => {
    const results = await searchQueries(createGeocoderWith, queries);
    const ranks = queries.map((query, index) => {
        return findRank(
            // Never empty, only for the types
            results.at(index)?.places.map((place) => place.position) ?? [],
            query.expectedPosition,
            maxDistanceMeters,
        );
    });
    return summarizeRanks(ranks);
};

// What changes the results, so a run's scores can be told apart
const printSettings = (settings: [string, string][]) => {
    const labelWidth = Math.max(
        ...settings.map((setting) => {
            const [label] = setting;
            return label.length;
        }),
    );
    for (const [label, value] of settings) {
        console.log(`${label.padEnd(labelWidth)}  ${value}`);
    }
    console.log();
};

const formatShare = (count: number, totalCount: number) => {
    return `${((count / totalCount) * 100).toFixed(1)} %`;
};

const printScores = (scores: { name: string; score: Score }[]) => {
    console.table(
        Object.fromEntries(
            scores.map((geocoderScore) => {
                const { name, score } = geocoderScore;
                return [
                    name,
                    {
                        queries: score.queryCount,
                        'found first': formatShare(
                            score.foundFirstCount,
                            score.queryCount,
                        ),
                        found: formatShare(score.foundCount, score.queryCount),
                    },
                ];
            }),
        ),
    );
};

const main = async () => {
    const { queriesPath, maxDistanceMeters } = readOptions();
    const config = readConfig();
    const benchmarkedGeocoders = findBenchmarkedGeocoders(config);
    const queries = readQueries(queriesPath);
    const { server, origin } = await startProxyServer(config);
    try {
        printSettings([['Max distance', `${maxDistanceMeters} m`]]);
        console.log(`Searching with ${benchmarkedGeocoders.length} geocoders…`);
        const scores = await Promise.all(
            benchmarkedGeocoders.map(async (benchmarkedGeocoder) => {
                const { geocoderConfig, index } = benchmarkedGeocoder;
                const score = await scoreGeocoder(
                    (options) => {
                        return createGeocoder(
                            geocoderConfig.provider,
                            `${origin}${createProxyPath(index)}`,
                            options,
                        );
                    },
                    queries,
                    maxDistanceMeters,
                );
                console.log(`Done with ${geocoderConfig.name}`);
                return { name: geocoderConfig.name, score };
            }),
        );
        printScores(scores);
    } finally {
        await server.close();
    }
};

await main();
