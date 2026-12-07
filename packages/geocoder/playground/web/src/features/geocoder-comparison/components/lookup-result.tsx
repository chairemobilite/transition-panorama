import { useState } from 'react';

import type { Place } from '../../../../../../src';
import type { LookupResult as LookupResultData } from '../api/place-lookup';
import {
    createLookupOutcome,
    type LookupOutcome,
} from '../utils/lookup-outcome';

interface LookupResultProps {
    searchedPlace: Place;
    lookupResult: LookupResultData;
}

const LookupOutcomeText = (props: { outcome: LookupOutcome }) => {
    const { outcome } = props;
    switch (outcome) {
        case 'notFound':
            return <span className="text-red-700">✗ Not found</span>;
        case 'samePlace':
            return <span className="text-green-700">✓ Same place</span>;
        case 'differentPlace':
            return <span className="text-amber-700">≠ Different place</span>;
    }
};

const LookupResult = (props: LookupResultProps) => {
    const { searchedPlace, lookupResult } = props;
    const [isRawShown, setIsRawShown] = useState(false);

    return (
        <div className="ml-7 text-sm">
            <button
                type="button"
                aria-expanded={isRawShown}
                aria-label="Raw lookup answer"
                disabled={lookupResult.raw === undefined}
                onClick={() => {
                    setIsRawShown(!isRawShown);
                }}
                className="mr-1 inline-flex size-5 cursor-pointer items-center justify-center rounded text-gray-500 select-none hover:bg-gray-100 hover:text-gray-800 disabled:invisible"
            >
                {isRawShown ? '▾' : '▸'}
            </button>
            <LookupOutcomeText
                outcome={createLookupOutcome(searchedPlace, lookupResult.place)}
            />
            {isRawShown ? (
                <pre className="overflow-x-auto rounded bg-gray-100 p-2 text-xs">
                    {JSON.stringify(lookupResult.raw, null, 2)}
                </pre>
            ) : null}
        </div>
    );
};

export default LookupResult;
