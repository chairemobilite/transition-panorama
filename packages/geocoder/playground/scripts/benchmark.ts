import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import type * as Utils from 'utils';
import { createServer } from 'vite';

import { createGeocoder, type Geocoder, type GeocoderOptions } from '../../src';
import { parseQueries, type Query } from '../benchmark/queries';
import { readRawPositions } from '../benchmark/raw-positions';
import { findRank, type Score, summarizeRanks } from '../benchmark/scores';
import { type SearchResult, searchQueries } from '../benchmark/searches';
import { type Config, readConfig } from '../config';
import { createProxy, createProxyPath } from '../geocoder-proxy';

const usage = `Usage: yarn benchmark <queries.csv> --max-distance <meters>
                      [--without-language]

Searches each query of the CSV with the geocoders that have
\`isBenchmarked: true\` in config.yaml, and prints how often each one finds
the searched place.

The CSV has a header, and a row per query. A relative path to it starts from
the geocoder package's folder.

Columns:
  query     What was searched
  lat       The latitude of the searched place
  lng       The longitude of the searched place
  language  Optional, the language of the search, as a tag like fr-CA

Options:
  --max-distance <meters>  How far a place can be from where the searched
                           place really is, and still be it
  --without-language       Searches without the language column, to compare
                           with the searches that use it`;

// Users rarely look further down the results
const firstResultCount = 4;

const fail: (message: string) => never = (message) => {
    console.error(message);
    process.exit(1);
};

const readOptions = () => {
    const { values: options, positionals } = parseArgs({
        allowPositionals: true,
        options: {
            'max-distance': { type: 'string' },
            'without-language': { type: 'boolean' },
        },
    });
    const [queriesPath] = positionals;
    const maxDistanceMeters = Number(options['max-distance']);
    if (queriesPath === undefined || !(maxDistanceMeters > 0)) {
        return fail(usage);
    }
    return {
        queriesPath,
        maxDistanceMeters,
        isWithoutLanguage: options['without-language'] ?? false,
    };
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

const readQueries = (queriesPath: string, isWithoutLanguage: boolean) => {
    const parsedQueries = parseQueries(readFileSync(queriesPath, 'utf8'));
    if (!parsedQueries.isOk) {
        return fail(parsedQueries.error);
    }
    if (parsedQueries.value.length === 0) {
        return fail('The CSV has no queries');
    }
    if (!isWithoutLanguage) {
        return parsedQueries.value;
    }
    return parsedQueries.value.map((query) => {
        return { ...query, search: { ...query.search, language: undefined } };
    });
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

interface GeocoderScores {
    // Of the places the geocoder gives
    score: Score;
    // Of the results as the service answered them, before they were made
    // into places
    rawScore: Score;
}

const scoreGeocoder = async (
    createGeocoderWith: (options: GeocoderOptions) => Geocoder,
    queries: Query[],
    maxDistanceMeters: number,
): Promise<GeocoderScores> => {
    const results = await searchQueries(createGeocoderWith, queries);
    const rankResults = (
        readPositions: (result: SearchResult) => Utils.LngLat[],
    ) => {
        return queries.map((query, index) => {
            const result = results.at(index);
            return findRank(
                // Never empty, only for the types
                result ? readPositions(result) : [],
                query.expectedPosition,
                maxDistanceMeters,
            );
        });
    };
    return {
        score: summarizeRanks(
            rankResults((result) => {
                return result.places.map((place) => place.position);
            }),
            firstResultCount,
        ),
        rawScore: summarizeRanks(
            rankResults((result) => readRawPositions(result.rawResponse)),
            firstResultCount,
        ),
    };
};

const formatShare = (count: number, totalCount: number) => {
    return `${((count / totalCount) * 100).toFixed(1)} %`;
};

const printScores = (allScores: { name: string; scores: GeocoderScores }[]) => {
    console.table(
        Object.fromEntries(
            allScores.map((namedScores) => {
                const { name, scores } = namedScores;
                const { score, rawScore } = scores;
                return [
                    name,
                    {
                        queries: score.queryCount,
                        'found first': formatShare(
                            score.foundFirstCount,
                            score.queryCount,
                        ),
                        [`found in first ${firstResultCount}`]: formatShare(
                            score.foundAmongFirstCount,
                            score.queryCount,
                        ),
                        found: formatShare(score.foundCount, score.queryCount),
                        [`raw found in first ${firstResultCount}`]: formatShare(
                            rawScore.foundAmongFirstCount,
                            rawScore.queryCount,
                        ),
                        'raw found': formatShare(
                            rawScore.foundCount,
                            rawScore.queryCount,
                        ),
                    },
                ];
            }),
        ),
    );
};

const main = async () => {
    const { queriesPath, maxDistanceMeters, isWithoutLanguage } = readOptions();
    const config = readConfig();
    const benchmarkedGeocoders = findBenchmarkedGeocoders(config);
    const queries = readQueries(queriesPath, isWithoutLanguage);
    const { server, origin } = await startProxyServer(config);
    try {
        console.log(`Searching with ${benchmarkedGeocoders.length} geocoders…`);
        const allScores = await Promise.all(
            benchmarkedGeocoders.map(async (benchmarkedGeocoder) => {
                const { geocoderConfig, index } = benchmarkedGeocoder;
                const scores = await scoreGeocoder(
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
                return { name: geocoderConfig.name, scores };
            }),
        );
        printScores(allScores);
    } finally {
        await server.close();
    }
};

await main();
