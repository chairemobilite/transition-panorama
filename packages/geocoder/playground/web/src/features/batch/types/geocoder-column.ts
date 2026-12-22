import type * as Utils from 'utils';

import type { PlaceSearchResult } from '../../../../../benchmark/place-search-result';
import type { GeocoderConfig } from '../../../config/config';

export interface GeocoderColumn {
    geocoderConfig: GeocoderConfig;
    // In the search cases' order, as far as the searches went
    searchCaseResults: Utils.Result<PlaceSearchResult, string>[];
}
