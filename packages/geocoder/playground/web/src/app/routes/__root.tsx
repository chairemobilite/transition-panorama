import { createRootRoute, Link, Outlet } from '@tanstack/react-router';

const RootLayout = () => {
    return (
        <>
            <nav className="flex gap-4 border-b border-gray-300 px-4 py-2">
                <Link to="/" activeProps={{ className: 'font-semibold' }}>
                    Query
                </Link>
                <Link to="/batch" activeProps={{ className: 'font-semibold' }}>
                    Batch
                </Link>
            </nav>
            <Outlet />
        </>
    );
};

export const Route = createRootRoute({
    component: RootLayout,
});
