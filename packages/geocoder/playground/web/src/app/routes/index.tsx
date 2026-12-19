import { createFileRoute } from '@tanstack/react-router';

import GeocoderComparison from '../../features/geocoder-comparison/components/geocoder-comparison';

export const Route = createFileRoute('/')({
    component: GeocoderComparison,
});
