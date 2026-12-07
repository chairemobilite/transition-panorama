import { Marker } from '@vis.gl/react-maplibre';
import type * as Utils from 'utils';

interface FocusMarkerProps {
    position: Utils.LngLat;
}

const FocusMarker = (props: FocusMarkerProps) => {
    const { position } = props;

    return (
        <Marker
            longitude={position.lng}
            latitude={position.lat}
            style={{ zIndex: 1 }}
        >
            <div className="relative size-5 drop-shadow-[0_0_1px_white]">
                <div className="absolute top-1/2 left-0 h-0.5 w-full -translate-y-1/2 bg-gray-800" />
                <div className="absolute top-0 left-1/2 h-full w-0.5 -translate-x-1/2 bg-gray-800" />
            </div>
        </Marker>
    );
};

export default FocusMarker;
