import type * as Utils from 'utils';

import type { GeocoderProviderName } from '../../../src';

export interface GeocoderConfig {
    name: string;
    providerName: GeocoderProviderName;
    url: string;
    throttleMs: number;
}

declare const __CONFIG__: {
    geocoders: GeocoderConfig[];
    defaultFocus: Utils.LngLat | null;
};

export const config = __CONFIG__;
