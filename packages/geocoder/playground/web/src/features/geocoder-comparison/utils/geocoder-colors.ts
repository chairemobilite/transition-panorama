const geocoderColors = [
    '#2563eb',
    '#16a34a',
    '#ea580c',
    '#9333ea',
    '#db2777',
    '#0891b2',
];

export const getGeocoderColor = (geocoderIndex: number) => {
    return geocoderColors.at(geocoderIndex) ?? 'black';
};
