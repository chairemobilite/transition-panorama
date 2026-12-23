import { useState } from 'react';

import type { SearchResult } from '../../../../../lib/raw-results';
import type { GeocoderConfig } from '../../../config/config';
import { usePlaceLookupQuery } from '../api/place-lookup';

import LookupResult from './lookup-result';

interface SearchResultItemProps {
    geocoderConfig: GeocoderConfig;
    result: SearchResult;
    language: string;
    isShownOnMap: boolean;
    onShownOnMapChange: (isShown: boolean) => void;
}

const SearchResultItem = (props: SearchResultItemProps) => {
    const {
        geocoderConfig,
        result,
        language,
        isShownOnMap,
        onShownOnMapChange,
    } = props;
    const [isRawShown, setIsRawShown] = useState(false);
    const [isLookupAsked, setIsLookupAsked] = useState(false);
    const lookup =
        isLookupAsked && result.place
            ? { id: result.place.id, language: language || undefined }
            : null;
    const {
        data: lookupResult,
        error: lookupError,
        isFetching: isLookingUp,
    } = usePlaceLookupQuery(geocoderConfig, lookup);

    return (
        <li>
            {result.place ? (
                <input
                    type="checkbox"
                    aria-label="Show on the map"
                    checked={isShownOnMap}
                    onChange={(event) => {
                        onShownOnMapChange(event.target.checked);
                    }}
                    className="mr-1 cursor-pointer align-middle"
                />
            ) : null}
            <button
                type="button"
                aria-expanded={isRawShown}
                aria-label="Raw results"
                onClick={() => {
                    setIsRawShown(!isRawShown);
                }}
                className="mr-1 inline-flex size-6 cursor-pointer items-center justify-center rounded text-lg text-gray-500 select-none hover:bg-gray-100 hover:text-gray-800"
            >
                {isRawShown ? '▾' : '▸'}
            </button>
            <span className={result.place ? '' : 'text-gray-400'}>
                {result.place?.label ?? 'Skipped'}
            </span>
            {result.raws.length > 1 ? (
                <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-800">
                    {result.raws.length} raw results
                </span>
            ) : null}
            {result.place ? (
                <button
                    type="button"
                    disabled={isLookingUp}
                    onClick={() => {
                        setIsLookupAsked(true);
                    }}
                    className="ml-2 cursor-pointer rounded border border-gray-300 px-1.5 text-xs text-gray-600 hover:bg-gray-100 disabled:opacity-50"
                >
                    Look up
                </button>
            ) : null}
            {lookupError ? (
                <p className="ml-7 text-sm text-red-700">
                    {lookupError.message}
                </p>
            ) : null}
            {result.place && lookupResult ? (
                <LookupResult
                    searchedPlace={result.place}
                    lookupResult={lookupResult}
                />
            ) : null}
            {isRawShown ? (
                <div className="flex flex-col gap-1">
                    {result.raws.map((raw, rawIndex) => (
                        <pre
                            key={rawIndex}
                            className="overflow-x-auto rounded bg-gray-100 p-2 text-xs"
                        >
                            {JSON.stringify(raw, null, 2)}
                        </pre>
                    ))}
                </div>
            ) : null}
        </li>
    );
};

export default SearchResultItem;
