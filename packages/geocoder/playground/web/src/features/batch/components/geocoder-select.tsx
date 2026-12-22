import type { GeocoderConfig } from '../../../config/config';

interface GeocoderSelectProps {
    geocoderConfigs: GeocoderConfig[];
    selectedGeocoderConfig: GeocoderConfig | undefined;
    onSelect: (geocoderConfig: GeocoderConfig) => void;
}

const GeocoderSelect = (props: GeocoderSelectProps) => {
    const { geocoderConfigs, selectedGeocoderConfig, onSelect } = props;

    return (
        <select
            value={
                selectedGeocoderConfig
                    ? geocoderConfigs.indexOf(selectedGeocoderConfig)
                    : ''
            }
            onChange={(event) => {
                const geocoderConfig = geocoderConfigs.at(
                    Number(event.target.value),
                );
                if (!geocoderConfig) {
                    return;
                }
                onSelect(geocoderConfig);
            }}
            className="cursor-pointer rounded border border-gray-300 px-2 py-1 hover:bg-gray-100"
        >
            {selectedGeocoderConfig ? null : (
                <option value="" disabled>
                    Add a geocoder
                </option>
            )}
            {geocoderConfigs.map((geocoderConfig, geocoderIndex) => (
                // The geocoders come from the config, which doesn't change
                <option key={geocoderIndex} value={geocoderIndex}>
                    {geocoderConfig.name}
                </option>
            ))}
        </select>
    );
};

export default GeocoderSelect;
