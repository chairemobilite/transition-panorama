import { Marker } from '@vis.gl/react-maplibre';
import type * as Utils from 'utils';

interface ResultMarkerProps {
    position: Utils.LngLat;
    number: number;
    color: string;
}

const ResultMarker = (props: ResultMarkerProps) => {
    const { position, number, color } = props;

    return (
        <Marker longitude={position.lng} latitude={position.lat}>
            <div
                style={{ backgroundColor: color }}
                className="grid size-5 place-items-center rounded-full border border-white text-[10px] font-semibold text-white shadow"
            >
                {number}
            </div>
        </Marker>
    );
};

export default ResultMarker;
