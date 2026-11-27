import type { SearchResult } from '../utils/raw-results';

import ResultMarker from './result-marker';

interface ResultMarkersProps {
    results: SearchResult[];
    color: string;
}

const ResultMarkers = (props: ResultMarkersProps) => {
    const { results, color } = props;

    return results.map((result, resultIndex) => {
        if (!result.place) {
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
