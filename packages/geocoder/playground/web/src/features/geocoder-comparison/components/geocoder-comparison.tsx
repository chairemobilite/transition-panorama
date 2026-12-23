import { useState } from 'react';
import * as Utils from 'utils';

import type { SearchResult } from '../../../../../lib/raw-results';
import { config } from '../../../config/config';
import { getGeocoderColor } from '../utils/geocoder-colors';

import FocusField from './focus-field';
import FocusMarker from './focus-marker';
import GeocoderColumn from './geocoder-column';
import MapPanel from './map-panel';
import ResultMarkers from './result-markers';

const GeocoderComparison = () => {
    const [text, setText] = useState('');
    const [languageText, setLanguageText] = useState('');
    const [lastValidLanguage, setLastValidLanguage] = useState('');
    const isLanguageValid = languageText.trim() === lastValidLanguage;
    const [focus, setFocus] = useState(config.defaultFocus ?? undefined);
    const [resultsByGeocoderUrl, setResultsByGeocoderUrl] = useState<
        Record<string, SearchResult[]>
    >({});
    const [hiddenPlaceIdsByGeocoderUrl, setHiddenPlaceIdsByGeocoderUrl] =
        useState<Record<string, ReadonlySet<string>>>({});
    const updateHiddenPlaceIds = (
        geocoderUrl: string,
        hiddenPlaceIds: Set<string>,
    ) => {
        setHiddenPlaceIdsByGeocoderUrl((previous) => {
            return { ...previous, [geocoderUrl]: hiddenPlaceIds };
        });
    };
    const updateResults = (geocoderUrl: string, results: SearchResult[]) => {
        setResultsByGeocoderUrl((previous) => {
            return previous[geocoderUrl] === results
                ? previous
                : { ...previous, [geocoderUrl]: results };
        });
    };

    return (
        <main className="flex flex-col gap-4 p-4">
            <MapPanel
                style={config.map.style}
                initialCamera={config.map.defaultCamera}
                onMapClick={setFocus}
            >
                {config.geocoders.map((geocoderConfig, geocoderIndex) => (
                    <ResultMarkers
                        key={geocoderConfig.url}
                        results={resultsByGeocoderUrl[geocoderConfig.url] ?? []}
                        hiddenPlaceIds={
                            hiddenPlaceIdsByGeocoderUrl[geocoderConfig.url] ??
                            new Set()
                        }
                        color={getGeocoderColor(geocoderIndex)}
                    />
                ))}
                {focus ? <FocusMarker position={focus} /> : null}
            </MapPanel>
            <div className="flex gap-2">
                <input
                    type="search"
                    aria-label="Place to search"
                    placeholder="Place to search"
                    value={text}
                    onChange={(event) => {
                        setText(event.target.value);
                    }}
                    className="flex-1 rounded border border-gray-300 px-3 py-2"
                />
                <input
                    type="text"
                    aria-label="Language"
                    aria-invalid={!isLanguageValid}
                    placeholder="Language, like fr-CA (the browser's when empty)"
                    value={languageText}
                    onChange={(event) => {
                        const { value } = event.target;
                        setLanguageText(value);
                        const trimmedValue = value.trim();
                        if (
                            trimmedValue === '' ||
                            Utils.isLanguageTag(trimmedValue)
                        ) {
                            setLastValidLanguage(trimmedValue);
                        }
                    }}
                    className="w-96 rounded border border-gray-300 px-3 py-2 aria-invalid:border-red-500"
                />
                <FocusField
                    focus={focus}
                    onRemove={() => {
                        setFocus(undefined);
                    }}
                />
            </div>
            <div className="flex gap-4">
                {config.geocoders.map((geocoderConfig, geocoderIndex) => (
                    <GeocoderColumn
                        key={geocoderConfig.url}
                        geocoderConfig={geocoderConfig}
                        text={text}
                        language={lastValidLanguage}
                        focus={focus}
                        color={getGeocoderColor(geocoderIndex)}
                        onResultsChange={updateResults}
                        hiddenPlaceIds={
                            hiddenPlaceIdsByGeocoderUrl[geocoderConfig.url] ??
                            new Set()
                        }
                        onHiddenPlaceIdsChange={updateHiddenPlaceIds}
                    />
                ))}
            </div>
        </main>
    );
};

export default GeocoderComparison;
