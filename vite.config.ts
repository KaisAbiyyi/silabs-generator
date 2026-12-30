import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	// Pre-bundle the map stack at startup so the first visit to stage 2 does not trigger a dependency reload.
	optimizeDeps: { include: ['bits-ui', 'maplibre-gl', 'terra-draw', 'terra-draw-maplibre-gl-adapter', 'suncalc', '@turf/area'] },
	server: { host: '127.0.0.1', port: 5176, strictPort: true }
});
