import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import type * as Utils from 'utils';
import { createServer } from 'vite';

import { createGeocoder, type Geocoder, type GeocoderOptions } from '../../src';
import { parseSearchCases, type SearchCase } from '../benchmark/queries';
import { readRawPositions } from '../benchmark/raw-positions';
import { findRank, type Score, summarizeRanks } from '../benchmark/scores';
import { type SearchResult, runSearchCases } from '../benchmark/searches';
import { type Config, readConfig } from '../config';
import { createProxy, createProxyPath } from '../geocoder-proxy';

const defaultMaxDistanceMeters = 100;
const defaultTopCounts = [1, 4];

const usage = `Usage: yarn benchmark <search-cases.csv> [--max-distance <meters>]
                      [--top <counts>] [--with-language] [--with-focus]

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
            top: { type: 'string', default: defaultTopCounts.join(',') },
            'with-language': { type: 'boolean' },
            'with-focus': { type: 'boolean' },
        },
    });
    const [searchCasesPath] = positionals;
    const maxDistanceMeters = Number(options['max-distance']);
    const topCounts = [...new Set(options.top.split(',').map(Number))].sort(
        (a, b) => a - b,
    );
    if (
        searchCasesPath === undefined ||
        !(maxDistanceMeters > 0) ||
        !topCounts.every((topCount) => {
            return Number.isInteger(topCount) && topCount >= 1;
        })
    ) {
        return fail(usage);
    }
    return {
        searchCasesPath,
        maxDistanceMeters,
        topCounts,
        searchColumns: {
            isWithLanguage: options['with-language'] ?? false,
            isWithFocus: options['with-focus'] ?? false,
        },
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

// What the searches use of the CSV's optional columns
interface SearchColumns {
    isWithLanguage: boolean;
    isWithFocus: boolean;
}

const readSearchCases = (
    searchCasesPath: string,
    searchColumns: SearchColumns,
) => {
    const parsedSearchCases = parseSearchCases(
        readFileSync(searchCasesPath, 'utf8'),
    );
    if (!parsedSearchCases.isOk) {
        return fail(parsedSearchCases.error);
    }
    if (parsedSearchCases.value.length === 0) {
        return fail('The CSV has no search cases');
    }
    const { isWithLanguage, isWithFocus } = searchColumns;
    return parsedSearchCases.value.map((searchCase) => {
        const search = { ...searchCase.search };
        if (isWithLanguage) {
            search.language = searchCase.language;
        }
        if (isWithFocus) {
            search.focus = searchCase.focus;
        }
        return { ...searchCase, search };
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
    searchCases: SearchCase[],
    maxDistanceMeters: number,
    topCounts: number[],
): Promise<GeocoderScores> => {
    const results = await runSearchCases(createGeocoderWith, searchCases);
    const rankResults = (
        readPositions: (result: SearchResult) => Utils.LngLat[],
    ) => {
        return searchCases.map((searchCase, index) => {
            const result = results.at(index);
            return findRank(
                // Never empty, only for the types
                result ? readPositions(result) : [],
                searchCase.expectedPosition,
                maxDistanceMeters,
            );
        });
    };
    return {
        score: summarizeRanks(
            rankResults((result) => {
                return result.places.map((place) => place.position);
            }),
            topCounts,
        ),
        rawScore: summarizeRanks(
            rankResults((result) => readRawPositions(result.rawResponse)),
            topCounts,
        ),
    };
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

const printScores = (
    allScores: { name: string; scores: GeocoderScores }[],
    topCounts: number[],
) => {
    const formatColumns = (score: Score, prefix: string) => {
        return {
            ...Object.fromEntries(
                topCounts.map((topCount, index) => {
                    return [
                        `${prefix}top ${topCount}`,
                        formatShare(
                            // Never missing, only for the types
                            score.foundInTopCounts.at(index) ?? 0,
                            score.searchCaseCount,
                        ),
                    ];
                }),
            ),
            [`${prefix}found`]: formatShare(
                score.foundCount,
                score.searchCaseCount,
            ),
        };
    };
    console.table(
        Object.fromEntries(
            allScores.map((namedScores) => {
                const { name, scores } = namedScores;
                const { score, rawScore } = scores;
                return [
                    name,
                    {
                        'search cases': score.searchCaseCount,
                        ...formatColumns(score, ''),
                        ...formatColumns(rawScore, 'raw '),
                    },
                ];
            }),
        ),
    );
};

const main = async () => {
    const { searchCasesPath, maxDistanceMeters, topCounts, searchColumns } =
        readOptions();
    const config = readConfig();
    const benchmarkedGeocoders = findBenchmarkedGeocoders(config);
    const searchCases = readSearchCases(searchCasesPath, searchColumns);
    const { server, origin } = await startProxyServer(config);
    try {
        printSettings([
            ['Max distance', `${maxDistanceMeters} m`],
            ['Top', topCounts.join(', ')],
            ['Language', searchColumns.isWithLanguage ? 'used' : 'not used'],
            ['Focus', searchColumns.isWithFocus ? 'used' : 'not used'],
        ]);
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
                    searchCases,
                    maxDistanceMeters,
                    topCounts,
                );
                console.log(`Done with ${geocoderConfig.name}`);
                return { name: geocoderConfig.name, scores };
            }),
        );
        printScores(allScores, topCounts);
    } finally {
        await server.close();
    }
};

await main();
