import type { Place } from './geocoder';

// A feature, and the place it makes
export interface FeatureAndPlace<Feature> {
    feature: Feature;
    place: Place;
}

// Features that are the same place, in the order of the first of each
export type PlaceGroup<Feature> = [
    FeatureAndPlace<Feature>,
    ...FeatureAndPlace<Feature>[],
];

// Whether two features are the same place
export type SamePlaceRule<Feature> = (
    featureAndPlace: FeatureAndPlace<Feature>,
    otherFeatureAndPlace: FeatureAndPlace<Feature>,
) => boolean;

// How features group into places
export type PlaceGrouper<Feature> = (
    features: Feature[],
) => PlaceGroup<Feature>[];

/**
 * Groups the features that are the same place.
 * @param features The features, ranked
 * @param createPlace Creates the place of a feature
 * @param isSamePlace Whether two features are the same place
 * @returns The groups, each led by its highest-ranked feature, and ranked by it
 */
export const groupSamePlaces = <Feature>(
    features: Feature[],
    createPlace: (feature: Feature) => Place,
    isSamePlace: SamePlaceRule<Feature>,
): PlaceGroup<Feature>[] => {
    let groups: PlaceGroup<Feature>[] = [];
    for (const feature of features) {
        const featureAndPlace = { feature, place: createPlace(feature) };
        // Matching one feature of a group is enough, and matching several
        // groups shows that they are the same place
        const [firstGroup, ...otherGroups] = groups.filter((group) => {
            return group.some((groupedFeatureAndPlace) => {
                return isSamePlace(featureAndPlace, groupedFeatureAndPlace);
            });
        });
        if (!firstGroup) {
            groups.push([featureAndPlace]);
            continue;
        }
        // Keeps the groups in the order of their first feature
        firstGroup.push(featureAndPlace, ...otherGroups.flat());
        groups = groups.filter((group) => !otherGroups.includes(group));
    }
    return groups;
};

/**
 * Creates the places of the features.
 * @param features The features, ranked
 * @param groupFeatures Groups the features that are the same place
 * @returns The place of the first feature of each group
 */
export const createPlaces = <Feature>(
    features: Feature[],
    groupFeatures: PlaceGrouper<Feature>,
): Place[] => {
    return groupFeatures(features).map((group) => {
        const [first] = group;
        return first.place;
    });
};
