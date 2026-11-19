import type { GeocoderProviderName } from '../../../src';

export interface GeocoderConfig {
    name: string;
    providerName: GeocoderProviderName;
    url: string;
}

declare const __CONFIG__: {
    geocoders: GeocoderConfig[];
};

export const config = __CONFIG__;
