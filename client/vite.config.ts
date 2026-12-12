import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { VitePWA } from 'vite-plugin-pwa'


export default defineConfig(({ mode }) => {
const env = loadEnv(mode, process.cwd(), '')
return {
    server: {
        port: 3000,
        proxy: {
            '/api/swagger': {
                target: 'http://localhost:5036',
                changeOrigin: true,
                rewrite: (path) => path.replace(/^\/api\/swagger/, '/swagger')
            },
            '/api': {
                target: 'http://localhost:5036',
                changeOrigin: true,
                secure: false,
            },
            '/uploads': {
                target: 'http://localhost:5036',
                changeOrigin: true,
                secure: false,
            },

        },
        allowedHosts: env.VITE_ALLOWED_HOSTS ? env.VITE_ALLOWED_HOSTS.split(',') : [],
    },
    plugins: [
        react(),
        VitePWA({
            registerType: 'autoUpdate',
            manifest: {
                name: 'Erik & Hannas Recept',
                short_name: 'Heap',
                start_url: '/',
                display: 'fullscreen',
                display_override: ['fullscreen', 'standalone'],
                background_color: '#8EA16F',
                theme_color: '#8EA16F',
                icons: [
                    {
                        src: '/icons/icon-192x192.png',
                        sizes: '192x192',
                        type: 'image/png',
                        purpose: 'any',
                    },
                    {
                        src: '/icons/icon-192x192-maskable.png',
                        sizes: '192x192',
                        type: 'image/png',
                        purpose: 'maskable',
                    },
                    {
                        src: '/icons/icon-512x512.png',
                        sizes: '512x512',
                        type: 'image/png',
                        purpose: 'any',
                    },
                    {
                        src: '/icons/icon-512x512-maskable.png',
                        sizes: '512x512',
                        type: 'image/png',
                        purpose: 'maskable',
                    },
                ],
            },
            workbox: { navigateFallback: '/index.html' },
        }),
    ],
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
        },
    },
    test: {
        environment: 'jsdom',
        setupFiles: './src/test/setup.ts',
        css: true,

        coverage: {
            provider: 'v8',
            reporter: ['text', 'html', 'lcov'],
            include: ['src/**/*.{ts,tsx}'],
            exclude: [
                'src/assets/**',
                'src/**/*.css',
                'src/test/**',
                'src/**/*.d.ts',
                'src/types/**',
                'src/main.tsx',
                'src/App.tsx',
            ],
        },
    },
}
})
