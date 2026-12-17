import type * as Utils from 'utils';

import { useMapSnapshot } from '@/hooks/map/use-map-snapshot';
import { useElementSize } from '@/hooks/use-element-size';

const clamp = (value: number, min: number, max: number) =>
    Math.min(Math.max(value, min), max);

/**
 * Where to centre `element`, as a map marker is by default, so it's entirely on the map: `point`,
 * or the nearest place inside the map when it would overflow. Updated as the map moves and as the
 * element changes size.
 */
export const useElementInView = (
    point: Utils.LngLat,
    element: HTMLElement | null,
): Utils.LngLat => {
    const size = useElementSize(element);
    const centerPosition = useMapSnapshot('move', (map) => {
        const container = map.getContainer();
        const pointOnScreen = map.project(point);
        const centerOnScreen = {
            x: clamp(
                pointOnScreen.x,
                size.width / 2,
                container.clientWidth - size.width / 2,
            ),
            y: clamp(
                pointOnScreen.y,
                size.height / 2,
                container.clientHeight - size.height / 2,
            ),
        };
        const isInside =
            centerOnScreen.x === pointOnScreen.x &&
            centerOnScreen.y === pointOnScreen.y;
        // Unprojecting the point would give the same place, but its rounding
        // could change on each move and cause a redraw
        const { lng, lat } = isInside
            ? point
            : map.unproject([centerOnScreen.x, centerOnScreen.y]);
        return `${String(lng)} ${String(lat)}`;
    });
    // Never missing, only for the types
    const [lng = point.lng, lat = point.lat] = centerPosition
        .split(' ')
        .map(Number);
    return { lng, lat };
};
