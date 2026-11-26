import { Map } from '@vis.gl/react-maplibre';
import { setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { useState, type ReactNode } from 'react';
import type * as Utils from 'utils';

// MapLibre locates its worker relative to its own file, which breaks once
// Vite bundles it
setWorkerUrl(maplibreWorkerUrl);

interface MapPanelProps {
    style: string;
    initialCamera: Utils.MapCamera;
    onMapClick: (position: Utils.LngLat) => void;
    children?: ReactNode;
}

const MapPanel = (props: MapPanelProps) => {
    const { style, initialCamera, onMapClick, children } = props;
    const [isDragging, setIsDragging] = useState(false);

    return (
        <details open className="rounded border border-gray-300">
            <summary className="cursor-pointer px-3 py-2 select-none">
                Map
            </summary>
            <div className="h-72">
                <Map
                    initialViewState={{
                        longitude: initialCamera.center.lng,
                        latitude: initialCamera.center.lat,
                        zoom: initialCamera.zoom,
                    }}
                    mapStyle={style}
                    cursor={isDragging ? 'grabbing' : 'crosshair'}
                    onDragStart={() => {
                        setIsDragging(true);
                    }}
                    onDragEnd={() => {
                        setIsDragging(false);
                    }}
                    onClick={(event) => {
                        const { lng, lat } = event.lngLat;
                        onMapClick({ lng, lat });
                    }}
                >
                    {children}
                </Map>
            </div>
        </details>
    );
};

export default MapPanel;
