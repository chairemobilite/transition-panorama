import { useState } from 'react';
import * as Utils from 'utils';

import { config } from '../../../config/config';

import FocusField from './focus-field';
import FocusMarker from './focus-marker';
import GeocoderColumn from './geocoder-column';
import MapPanel from './map-panel';

const GeocoderComparison = () => {
    const [text, setText] = useState('');
    const [languageText, setLanguageText] = useState('');
    const [lastValidLanguage, setLastValidLanguage] = useState('');
    const isLanguageValid = languageText.trim() === lastValidLanguage;
    const [focus, setFocus] = useState(config.defaultFocus ?? undefined);

    return (
        <main className="flex flex-col gap-4 p-4">
            <MapPanel
                style={config.map.style}
                initialCamera={config.map.defaultCamera}
                onMapClick={setFocus}
            >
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
                {config.geocoders.map((geocoderConfig) => (
                    <GeocoderColumn
                        key={geocoderConfig.url}
                        geocoderConfig={geocoderConfig}
                        text={text}
                        language={lastValidLanguage}
                        focus={focus}
                    />
                ))}
            </div>
        </main>
    );
};

export default GeocoderComparison;
