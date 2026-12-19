import { createFileRoute } from '@tanstack/react-router';

import Batch from '../../features/batch/components/batch';

export const Route = createFileRoute('/batch')({
    component: Batch,
});
