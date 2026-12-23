import type { SearchResult } from '../../../../../lib/raw-results';

import ResultMarker from './result-marker';

interface ResultMarkersProps {
    results: SearchResult[];
    hiddenPlaceIds: ReadonlySet<string>;
    color: string;
}

const ResultMarkers = (props: ResultMarkersProps) => {
    const { results, hiddenPlaceIds, color } = props;

    return results.map((result, resultIndex) => {
        if (!result.place || hiddenPlaceIds.has(result.place.id)) {
            return null;
        }
        return (
            <ResultMarker
                key={resultIndex}
                position={result.place.position}
                number={resultIndex + 1}
                color={color}
            />
        );
    });
};

export default ResultMarkers;
