<script lang="ts" module>
	export type MapMode = 'pan' | 'pin' | 'draw' | 'edges';
</script>

<script lang="ts">
	// Stage-2 map (plan D9, C-SITE 3/4/8). OSM raster tiles only, north-up, no GPS, no satellite.
	// The browser talks to tile.openstreetmap.org and nothing else; every other request goes to our server.
	import { onDestroy, onMount } from 'svelte';
	import 'maplibre-gl/dist/maplibre-gl.css';
	import type { Map as MlMap, Marker, GeoJSONSource, MapMouseEvent } from 'maplibre-gl';
	import { OSM_ATTRIBUTION, type LonLat, type Pin } from '$lib/onboarding/site';

	let {
		mode = 'pan', pin = null, lot = null, frontEdges = [], buildable = null,
		onpin, ondrawn, onedge
	}: {
		mode?: MapMode; pin?: Pin | null; lot?: LonLat[] | null; frontEdges?: number[]; buildable?: LonLat[] | null;
		onpin?: (p: Pin) => void; ondrawn?: (ring: LonLat[]) => void; onedge?: (i: number) => void;
	} = $props();

	const ACCENT = '#2F6F5E';
	const FRONT = '#B7791F';
	let container: HTMLDivElement;
	let map: MlMap | null = null;
	let marker: Marker | null = null;
	let draw: any = null;
	let ready = $state(false);
	let ml: typeof import('maplibre-gl') | null = null;

	onMount(async () => {
		ml = await import('maplibre-gl');
		const { TerraDraw, TerraDrawPolygonMode, TerraDrawSelectMode } = await import('terra-draw');
		const { TerraDrawMapLibreGLAdapter } = await import('terra-draw-maplibre-gl-adapter');
		map = new ml.Map({
			container,
			style: {
				version: 8,
				sources: {
					osm: {
						type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19,
						attribution: OSM_ATTRIBUTION
					}
				},
				layers: [{ id: 'osm', type: 'raster', source: 'osm' }]
			},
			center: [117.5, -2.5],
			zoom: 4,
			maxZoom: 19,
			dragRotate: false,
			pitchWithRotate: false,
			touchPitch: false,
			attributionControl: { compact: false },
			canvasContextAttributes: { preserveDrawingBuffer: true }
		});
		map.touchZoomRotate.disableRotation();
		map.keyboard.disableRotation();
		map.addControl(new ml.NavigationControl({ showCompass: false }), 'top-right');
		map.addControl(new ml.ScaleControl({ unit: 'metric' }), 'bottom-left');
		map.on('load', () => {
			const m = map!;
			m.addSource('lot', { type: 'geojson', data: empty() });
			m.addSource('edges', { type: 'geojson', data: empty() });
			m.addSource('buildable', { type: 'geojson', data: empty() });
			m.addLayer({ id: 'lot-fill', type: 'fill', source: 'lot', paint: { 'fill-color': ACCENT, 'fill-opacity': 0.15 } });
			m.addLayer({ id: 'buildable-line', type: 'line', source: 'buildable', paint: { 'line-color': ACCENT, 'line-width': 1.5, 'line-dasharray': [2, 2] } });
			m.addLayer({ id: 'edges-line', type: 'line', source: 'edges', paint: {
				'line-color': ['case', ['get', 'front'], FRONT, ACCENT], 'line-width': ['case', ['get', 'front'], 6, 3]
			} });
			m.addLayer({ id: 'edges-hit', type: 'line', source: 'edges', paint: { 'line-color': '#000', 'line-opacity': 0, 'line-width': 18 } });
			m.on('click', 'edges-hit', (e) => {
				if (mode !== 'edges') return;
				const i = e.features?.[0]?.properties?.i;
				if (typeof i === 'number') onedge?.(i);
			});
			m.on('mouseenter', 'edges-hit', () => { if (mode === 'edges') m.getCanvas().style.cursor = 'pointer'; });
			m.on('mouseleave', 'edges-hit', () => { m.getCanvas().style.cursor = ''; });

			draw = new TerraDraw({
				adapter: new TerraDrawMapLibreGLAdapter({ map: m }),
				modes: [
					new TerraDrawPolygonMode({ pointerDistance: 12, styles: { fillColor: ACCENT, fillOpacity: 0.15, outlineColor: ACCENT, outlineWidth: 2 } }),
					new TerraDrawSelectMode({
						flags: { polygon: { feature: { coordinates: { midpoints: true, draggable: true, deletable: true } } } }
					})
				]
			});
			draw.start();
			draw.setMode('static');
			draw.on('finish', (id: string | number) => emitDrawn(id));
			draw.on('change', (ids: (string | number)[], type: string) => {
				if (type === 'update' && draw.getMode() === 'select') for (const id of ids) emitDrawn(id);
			});
			ready = true;
		});
		map.on('click', (e: MapMouseEvent) => {
			if (mode !== 'pin') return;
			onpin?.({ lat: e.lngLat.lat, lon: e.lngLat.lng });
		});
	});

	function emitDrawn(id: string | number) {
		const f = draw?.getSnapshotFeature(id);
		if (!f || f.geometry.type !== 'Polygon') return;
		const ring = (f.geometry.coordinates[0] as number[][]).map((c) => [c[0], c[1]] as LonLat);
		ondrawn?.(ring);
		if (draw.getMode() === 'polygon') draw.setMode('select');
	}

	onDestroy(() => {
		try { draw?.stop(); } catch { /* map already gone */ }
		map?.remove();
		map = null;
	});

	function empty(): GeoJSON.FeatureCollection { return { type: 'FeatureCollection', features: [] }; }

	// ---- sync props → map ----
	$effect(() => {
		const m = map, p = pin;
		if (!ready || !m || !ml) return;
		if (!p) { marker?.remove(); marker = null; return; }
		if (!marker) {
			marker = new ml.Marker({ color: ACCENT, draggable: true }).setLngLat([p.lon, p.lat]).addTo(m);
			if (!m.getBounds().contains([p.lon, p.lat]) || m.getZoom() < 15) m.jumpTo({ center: [p.lon, p.lat], zoom: 18 });
			marker.on('dragend', () => { const ll = marker!.getLngLat(); onpin?.({ lat: ll.lat, lon: ll.lng }); });
		} else marker.setLngLat([p.lon, p.lat]);
	});

	$effect(() => {
		const m = map, ring = lot, fe = frontEdges;
		if (!ready || !m) return;
		const lotSrc = m.getSource('lot') as GeoJSONSource, edgeSrc = m.getSource('edges') as GeoJSONSource;
		if (!ring || ring.length < 3) { lotSrc.setData(empty()); edgeSrc.setData(empty()); return; }
		lotSrc.setData({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[...ring, ring[0]]] } }] });
		edgeSrc.setData({
			type: 'FeatureCollection',
			features: ring.map((a, i) => ({
				type: 'Feature', properties: { i, front: fe.includes(i) },
				geometry: { type: 'LineString', coordinates: [a, ring[(i + 1) % ring.length]] }
			}))
		});
	});

	$effect(() => {
		const m = map, b = buildable;
		if (!ready || !m) return;
		(m.getSource('buildable') as GeoJSONSource).setData(b && b.length >= 3
			? { type: 'FeatureCollection', features: [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: [...b, b[0]] } }] }
			: empty());
	});

	$effect(() => {
		const md = mode;
		if (!ready || !draw) return;
		if (md === 'draw') {
			if (draw.getSnapshot().length === 0) draw.setMode('polygon');
			else draw.setMode('select');
		} else {
			// The lot layer owns the display outside the drawing step, so front edges stay visible on top.
			draw.setMode('static');
			draw.clear();
		}
		if (map) map.getCanvas().style.cursor = md === 'pin' ? 'crosshair' : '';
	});

	// ---- imperative API ----
	export function flyTo(lon: number, lat: number, zoom = 18) {
		map?.jumpTo({ center: [lon, lat], zoom });
	}
	export function centre(): Pin | null {
		if (!map) return null;
		const c = map.getCenter();
		return { lat: c.lat, lon: c.lng };
	}
	export function clearDrawing() {
		draw?.clear();
		if (mode === 'draw' && draw) draw.setMode('polygon');
	}
	export function isReady() { return ready; }

	/** Export the north-up map as a 1024×1024 PNG with lot outline, front edges, north arrow and scale bar. */
	export async function snapshot(): Promise<{ blob: Blob; widthPx: number; heightPx: number } | null> {
		const m = map;
		if (!m || !lot || lot.length < 3) return null;
		const lons = lot.map((p) => p[0]), lats = lot.map((p) => p[1]);
		m.fitBounds([[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]], { padding: 60, animate: false, maxZoom: 19 });
		await new Promise<void>((resolve) => {
			const t = setTimeout(resolve, 8000);
			m.once('idle', () => { clearTimeout(t); resolve(); });
			m.triggerRepaint();
		});
		const src = m.getCanvas();
		const side = Math.min(src.width, src.height);
		const sx = (src.width - side) / 2, sy = (src.height - side) / 2;
		const out = document.createElement('canvas');
		out.width = 1024; out.height = 1024;
		const ctx = out.getContext('2d')!;
		ctx.drawImage(src, sx, sy, side, side, 0, 0, 1024, 1024);
		// scale: metres per output pixel at the centre
		const cssSide = side / (window.devicePixelRatio || 1);
		const rect = container.getBoundingClientRect();
		const cx = rect.width / 2, cy = rect.height / 2;
		const a = m.unproject([cx - cssSide / 2, cy]), b = m.unproject([cx + cssSide / 2, cy]);
		const metres = a.distanceTo(b);
		const mPerPx = metres / 1024;
		const nice = [1, 2, 5, 10, 20, 50, 100, 200, 500].reduce((best, v) => (v / mPerPx <= 260 ? v : best), 1);
		const barPx = nice / mPerPx;
		ctx.fillStyle = 'rgba(255,255,255,0.85)';
		ctx.fillRect(16, 1024 - 64, barPx + 40, 48);
		ctx.fillStyle = '#1F2328';
		ctx.fillRect(36, 1024 - 30, barPx, 6);
		ctx.font = '600 18px system-ui, sans-serif';
		ctx.fillText(`${nice} m`, 36, 1024 - 38);
		// north arrow
		ctx.fillStyle = 'rgba(255,255,255,0.85)';
		ctx.fillRect(1024 - 76, 16, 60, 76);
		ctx.fillStyle = '#1F2328';
		ctx.beginPath(); ctx.moveTo(1024 - 46, 26); ctx.lineTo(1024 - 60, 66); ctx.lineTo(1024 - 46, 56); ctx.lineTo(1024 - 32, 66); ctx.closePath(); ctx.fill();
		ctx.fillText('U', 1024 - 52, 86);
		ctx.font = '14px system-ui, sans-serif';
		ctx.fillText(OSM_ATTRIBUTION, 16, 24);
		try {
			const blob = await new Promise<Blob | null>((res) => out.toBlob(res, 'image/png'));
			return blob ? { blob, widthPx: 1024, heightPx: 1024 } : null;
		} catch {
			return null; // SecurityError: tainted canvas
		}
	}
</script>

<div class="relative h-[420px] w-full overflow-hidden rounded-[12px] border border-[#e6e6df]" bind:this={container} data-testid="map" aria-label="Peta lokasi" role="application"></div>
