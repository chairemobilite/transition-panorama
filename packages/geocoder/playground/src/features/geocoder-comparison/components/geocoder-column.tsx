import { useEffect } from 'react';
import { useDebounce } from 'use-debounce';
import type * as Utils from 'utils';

import type { GeocoderConfig } from '../../../config/config';
import { usePlaceSearchQuery } from '../api/place-search';
import type { SearchResult } from '../utils/raw-results';

import SearchResultItem from './search-result-item';

const noResults: SearchResult[] = [];

interface GeocoderColumnProps {
    geocoderConfig: GeocoderConfig;
    text: string;
    language: string;
    focus: Utils.LngLat | undefined;
    color: string;
    onResultsChange: (geocoderUrl: string, results: SearchResult[]) => void;
}

const GeocoderColumn = (props: GeocoderColumnProps) => {
    const { geocoderConfig, text, language, focus, color, onResultsChange } =
        props;
    const throttleOptions = {
        leading: true,
        maxWait: geocoderConfig.throttleMs,
    };
    const [throttledText] = useDebounce(
        text,
        geocoderConfig.throttleMs,
        throttleOptions,
    );
    const [throttledLanguage] = useDebounce(
        language,
        geocoderConfig.throttleMs,
        throttleOptions,
    );
    const [throttledFocus] = useDebounce(
        focus,
        geocoderConfig.throttleMs,
        throttleOptions,
    );
    const { data, error, isFetching } = usePlaceSearchQuery(
        geocoderConfig,
        throttledText,
        throttledLanguage,
        throttledFocus,
    );
    const results = data?.results;
    useEffect(() => {
        onResultsChange(geocoderConfig.url, results ?? noResults);
    }, [onResultsChange, geocoderConfig.url, results]);

    return (
        <section className="flex min-w-80 flex-1 flex-col gap-2">
            <h2 className="flex items-center gap-2 font-semibold">
                <span
                    style={{ backgroundColor: color }}
                    className="size-3 rounded-full"
                />
                {geocoderConfig.name}
            </h2>
            {error ? (
                <p className="text-red-700">{error.message}</p>
            ) : (
                <ol
                    className={`flex list-decimal flex-col gap-1 pl-6 ${isFetching ? 'opacity-50' : ''}`}
                >
                    {data?.results.map((result, index) => (
                        <SearchResultItem
                            key={`${index}-${result.place?.id ?? 'skipped'}`}
                            geocoderConfig={geocoderConfig}
                            result={result}
                            language={throttledLanguage}
                        />
                    ))}
                    {data?.placesWithoutRaw.map((place, index) => (
                        <li key={index} className="text-red-700">
                            {place.label} (Bug to investigate: no raw result has
                            this place&apos;s id)
                        </li>
                    ))}
                </ol>
            )}
        </section>
    );
};

export default GeocoderColumn;
