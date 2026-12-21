import type * as Utils from 'utils';

import type { LanguageTag, PlaceSearch } from '../../src';

// A real search, with where the searched place really is
export interface SearchCase {
    text: string;
    // The language the search was made in
    language?: LanguageTag | undefined;
    // Where the places closer should come first
    focus?: Utils.LngLat | undefined;
    expectedPosition: Utils.LngLat;
}

// Which of a search case's optional fields the searches use
export interface SearchOptions {
    isWithLanguage: boolean;
    isWithFocus: boolean;
}

export const createPlaceSearch = (
    searchCase: SearchCase,
    searchOptions: SearchOptions,
): PlaceSearch => {
    return {
        text: searchCase.text,
        language: searchOptions.isWithLanguage
            ? searchCase.language
            : undefined,
        focus: searchOptions.isWithFocus ? searchCase.focus : undefined,
    };
};
