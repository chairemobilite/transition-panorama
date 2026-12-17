import { useCallback, useSyncExternalStore } from 'react';

interface ElementSize {
    width: number;
    height: number;
}

/** The element's size on screen, in pixels, `0` without element. Updated as it's resized. */
export const useElementSize = (element: HTMLElement | null): ElementSize => {
    const subscribe = useCallback(
        (onChange: () => void) => {
            const resizeObserver = new ResizeObserver(onChange);
            if (element) {
                resizeObserver.observe(element);
            }
            return () => {
                resizeObserver.disconnect();
            };
        },
        [element],
    );
    // As text, so an unchanged size is equal and doesn't redraw
    const size = useSyncExternalStore(
        subscribe,
        () =>
            `${String(element?.offsetWidth ?? 0)} ${String(element?.offsetHeight ?? 0)}`,
    );
    const [width = 0, height = 0] = size.split(' ').map(Number);
    return { width, height };
};
