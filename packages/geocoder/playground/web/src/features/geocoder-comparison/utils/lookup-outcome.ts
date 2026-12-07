import type { Place } from '../../../../../../src';

export type LookupOutcome = 'notFound' | 'samePlace' | 'differentPlace';

const isSamePlace = (place: Place, otherPlace: Place) => {
    return (
        place.id === otherPlace.id &&
        place.label === otherPlace.label &&
        place.position.lng === otherPlace.position.lng &&
        place.position.lat === otherPlace.position.lat
    );
};

export const createLookupOutcome = (
    searchedPlace: Place,
    lookedUpPlace: Place | null,
): LookupOutcome => {
    if (!lookedUpPlace) {
        return 'notFound';
    }
    return isSamePlace(searchedPlace, lookedUpPlace)
        ? 'samePlace'
        : 'differentPlace';
};
