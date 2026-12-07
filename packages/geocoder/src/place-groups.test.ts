import { expect, it } from 'vitest';

import type { Place } from './geocoder';
import {
    createPlaces,
    groupSamePlaces,
    type SamePlaceRule,
} from './place-groups';

interface Feature {
    name: string;
    // The names of the features it is the same place as
    sameAs: string[];
}

const createFeature = (name: string, sameAs: string[] = []): Feature => {
    return { name, sameAs };
};

const createPlace = (feature: Feature): Place => {
    return {
        id: feature.name,
        label: feature.name,
        position: { lng: 0, lat: 0 },
    };
};

const isSamePlace: SamePlaceRule<Feature> = (
    featureAndPlace,
    otherFeatureAndPlace,
) => {
    const { feature } = featureAndPlace;
    const { feature: otherFeature } = otherFeatureAndPlace;
    return (
        feature.sameAs.includes(otherFeature.name) ||
        otherFeature.sameAs.includes(feature.name)
    );
};

const groupFeatures = (features: Feature[]) => {
    return groupSamePlaces(features, createPlace, isSamePlace);
};

// The names of the features in each group
const groupNames = (features: Feature[]) => {
    return groupFeatures(features).map((group) => {
        return group.map((featureAndPlace) => featureAndPlace.feature.name);
    });
};

it('puts each feature in a group of its own when none are the same place', () => {
    expect(groupNames([createFeature('A'), createFeature('B')])).toEqual([
        ['A'],
        ['B'],
    ]);
});

it('groups a feature with the first feature of a group', () => {
    expect(groupNames([createFeature('A'), createFeature('B', ['A'])])).toEqual(
        [['A', 'B']],
    );
});

it('groups a feature with another feature of a group', () => {
    expect(
        groupNames([
            createFeature('A'),
            createFeature('B', ['A']),
            createFeature('C', ['B']),
        ]),
    ).toEqual([['A', 'B', 'C']]);
});

it('groups two features that a later feature shows are the same place', () => {
    expect(
        groupNames([
            createFeature('A'),
            createFeature('B'),
            createFeature('C'),
            createFeature('D', ['A', 'B']),
        ]),
    ).toEqual([['A', 'D', 'B'], ['C']]);
});

it('creates the place of the first feature of each group', () => {
    const places = createPlaces(
        [createFeature('A'), createFeature('B', ['A']), createFeature('C')],
        groupFeatures,
    );
    expect(places.map((place) => place.id)).toEqual(['A', 'C']);
});
