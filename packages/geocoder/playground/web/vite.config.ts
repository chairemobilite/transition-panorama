import { fileURLToPath } from 'node:url';

import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

import { type Config, configPath, readConfig } from '../config';
import { createProxy, createProxyPath } from '../geocoder-proxy';

import type { GeocoderConfig } from './src/config/config';

const createGeocoderConfigs = (config: Config): GeocoderConfig[] => {
    return config.geocoders.map((geocoder, index) => {
        return {
            name: geocoder.name,
            providerName: geocoder.provider,
            url: createProxyPath(index),
            throttleMs: geocoder.throttleMs,
            isBatchable: geocoder.isBatchable,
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
            // Before the React plugin, as TanStack Router requires
            tanstackRouter({
                target: 'react',
                autoCodeSplitting: true,
                routesDirectory: fileURLToPath(
                    new URL('src/app/routes', import.meta.url),
                ),
                generatedRouteTree: fileURLToPath(
                    new URL('src/app/routeTree.gen.ts', import.meta.url),
                ),
            }),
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
        // The browser reaches each geocoder through the dev server, which
        // avoids CORS
        server: { proxy: createProxy(config) },
    };
});
