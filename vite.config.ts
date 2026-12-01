import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig({
    plugins: [
        {
            name: 'components-gallery-route',
            configureServer(server) {
                server.middlewares.use((request, _response, next) => {
                    // Vite otherwise resolves /components to the root components.json file.
                    if (request.url?.split('?')[0] === '/components') request.url = '/index.html'
                    next()
                })
            },
        },
        tailwindcss(),
        react(),
    ],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
        },
    },
    build: {
        rollupOptions: {
            output: {
                manualChunks: {
                    'vendor-react': ['react', 'react-dom'],
                    'vendor-router': ['react-router-dom'],
                    'vendor-i18n': ['i18next', 'react-i18next'],
                },
            },
        },
    },
})
