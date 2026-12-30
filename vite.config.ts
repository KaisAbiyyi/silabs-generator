import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// SILABS_PORT moves both "bun run dev" and "bun run start" when 5176 is taken.
const port = Number(process.env.SILABS_PORT) || 5176;

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	// Pre-bundle the map stack at startup so the first visit to stage 2 does not trigger a dependency reload.
	optimizeDeps: { include: ['bits-ui', 'maplibre-gl', 'terra-draw', 'terra-draw-maplibre-gl-adapter', 'suncalc', '@turf/area',
			// The studio loads these lazily; pre-bundle them so its first visit does not reload the page.
			'three', 'three/webgpu', 'three/addons/postprocessing/EffectComposer.js', 'three/addons/postprocessing/OutputPass.js',
			'three/addons/postprocessing/RenderPass.js', 'three/addons/postprocessing/SSAOPass.js',
			'three/examples/jsm/controls/OrbitControls.js', '@jsquash/png/decode.js', '@jsquash/png/encode.js', '@jsquash/webp/decode.js'] },
	server: { host: '127.0.0.1', port, strictPort: true }
});
