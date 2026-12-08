import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// Relative base so the build works on a custom domain or a GitHub Pages subpath.
export default defineConfig({
    base: './',
    plugins: [vue()],
    build: {
        chunkSizeWarningLimit: 900
    }
});
