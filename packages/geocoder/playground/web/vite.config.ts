import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig, type Plugin, type ProxyOptions } from 'vite';

import { type Config, configPath, readConfig } from '../config';

import type { GeocoderConfig } from './src/config/config';

// The browser reaches each geocoder through the dev server, which avoids CORS
const createProxyPath = (index: number) => `/geocoders/${index}`;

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

const createProxy = (config: Config): Record<string, ProxyOptions> => {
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

const createGeocoderConfigs = (config: Config): GeocoderConfig[] => {
    return config.geocoders.map((geocoder, index) => {
        return {
            name: geocoder.name,
            providerName: geocoder.provider,
            url: createProxyPath(index),
            throttleMs: geocoder.throttleMs,
        };
    });
};

const restartOnConfigChange = (): Plugin => ({
    name: 'restart-on-config-change',
    configureServer(server) {
        server.watcher.add(configPath);
        server.watcher.on('change', (file) => {
            if (file === configPath) {
                void server.restart();
            }
        });
    },
});

export default defineConfig(() => {
    const config = readConfig();
    return {
        plugins: [
            react(),
            babel({ presets: [reactCompilerPreset()] }),
            tailwindcss(),
            restartOnConfigChange(),
        ],
        define: {
            __CONFIG__: {
                geocoders: createGeocoderConfigs(config),
                defaultFocus: config.defaultFocus ?? null,
                map: config.map,
            },
        },
        server: { proxy: createProxy(config) },
    };
});
