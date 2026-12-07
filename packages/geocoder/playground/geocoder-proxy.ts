import type { ProxyOptions } from 'vite';

import type { Config } from './config';

// Each geocoder's requests go under its own path
export const createProxyPath = (index: number) => `/geocoders/${index}`;

// The params of the path, on top of the ones the geocoder sends
const addParams = (
    path: string,
    paramsByPath: Record<string, Record<string, string>>,
) => {
    // The base only lets URL parse a path
    const url = new URL(path, 'http://dummy');
    const params = paramsByPath[url.pathname.replace(/^\//, '')] ?? {};
    for (const [name, value] of Object.entries(params)) {
        url.searchParams.set(name, value);
    }
    return `${url.pathname}${url.search}`;
};

export const createProxy = (config: Config): Record<string, ProxyOptions> => {
    return Object.fromEntries(
        config.geocoders.map((geocoder, index) => {
            const proxyPath = createProxyPath(index);
            return [
                proxyPath,
                {
                    target: geocoder.url,
                    changeOrigin: true,
                    rewrite: (path) => {
                        return addParams(
                            path.slice(proxyPath.length),
                            geocoder.params,
                        );
                    },
                    headers: { 'User-Agent': config.userAgent },
                    // The geocoders send the language in a header, not in the
                    // URL. Some services, like Photon's public instance, let
                    // the browser cache their answers without saying they
                    // depend on it, so it would show an answer in another
                    // language.
                    configure: (proxy) => {
                        proxy.on('proxyRes', (proxyRes) => {
                            const vary = proxyRes.headers.vary ?? '';
                            if (/accept-language/i.test(vary)) {
                                return;
                            }
                            proxyRes.headers.vary = [vary, 'Accept-Language']
                                .filter(Boolean)
                                .join(', ');
                        });
                    },
                },
            ];
        }),
    );
};
