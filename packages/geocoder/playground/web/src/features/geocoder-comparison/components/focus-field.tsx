import { useId } from 'react';
import type * as Utils from 'utils';

interface FocusFieldProps {
    focus: Utils.LngLat | undefined;
    onRemove: () => void;
}

const FocusField = (props: FocusFieldProps) => {
    const { focus, onRemove } = props;
    const hintId = useId();

    return (
        <div className="flex items-center gap-2 rounded border border-gray-300 px-3 py-2">
            {focus ? (
                <>
                    <span>
                        Focus: {focus.lat.toFixed(5)}, {focus.lng.toFixed(5)}
                    </span>
                    <span className="group relative">
                        <span
                            tabIndex={0}
                            aria-describedby={hintId}
                            className="grid size-4 cursor-help place-items-center rounded-full border border-gray-400 text-[10px] text-gray-500"
                        >
                            ?
                        </span>
                        <span
                            id={hintId}
                            role="tooltip"
                            className="pointer-events-none absolute top-full left-1/2 z-10 mt-1 -translate-x-1/2 rounded bg-gray-800 px-2 py-1 text-xs whitespace-nowrap text-white opacity-0 group-focus-within:opacity-100 group-hover:opacity-100"
                        >
                            Click the map to move it
                        </span>
                    </span>
                    <button
                        type="button"
                        onClick={onRemove}
                        className="cursor-pointer rounded border border-gray-300 px-1.5 text-xs text-gray-600 hover:bg-gray-100"
                    >
                        Remove
                    </button>
                </>
            ) : (
                <span className="text-gray-500">
                    No focus: click the map to set one
                </span>
            )}
        </div>
    );
};

export default FocusField;
