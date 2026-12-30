// The part of the Editor page a viewer with an agent needs: one document, one viewport, the agent
// host and save/open/reload. The authoring steps follow sibambo-editor's +page.svelte.
import { AgentHost, type AgentCall, type AgentHostState, type AgentReply } from '../engine/agent/agent-host';
import type { FloorPlanJson } from '../engine/agent/plan-types';
import { RenderViewTool } from '../engine/agent/render-view';
import { AuthoringClient } from '../engine/authoring/bomc-authoring-client';
import { graphsEqual } from '../engine/authoring/history';
import { modelMetadata } from '../engine/authoring/model';
import type { AuthoringCheckpoint, AuthoringResult } from '../engine/authoring/protocol';
import { projectAuthoringScene } from '../engine/authoring/scene';
import { BomcDocument } from '../engine/bomc-document/document';
import { BomcWriter } from '../engine/bomc-document/writer';
import type { AdaptedBomcResult } from '../engine/e4-import/types';
import type { NavigationTool } from '../engine/viewport/camera-navigation';
import type { PreparedSceneViewport, PreparedSceneViewportInput } from '../engine/viewport';

export type StudioViewport = Pick<PreparedSceneViewport,
	'setOrbitControlsEnabled' | 'setDisplayState' | 'setAuthoringBounds' | 'setDomainOverlay' |
	'setNavigationTools' | 'setOnNavigationTool' | 'setNavigationAxesVisible' |
	'focusBounds' | 'setOnReady' | 'setScene' | 'fit' | 'levelCamera' | 'dispose'>;

export type StudioDeps = {
	createClient: () => AuthoringClient;
	/** A new viewport in its own element inside the page's host; `remove` takes that element away. */
	mountViewport: (input: PreparedSceneViewportInput) => Promise<{ viewport: StudioViewport; remove: () => void }>;
	/** Read-only import of a BOMC file that this document model cannot edit. */
	loadPreview: (buffer: ArrayBuffer, sourceName: string) => Promise<AdaptedBomcResult>;
	/** The brief's saved model on the SILABS server. */
	store: { load: () => Promise<ArrayBuffer | null>; save: (bytes: ArrayBuffer) => Promise<void> };
	download: (bytes: Uint8Array, fileName: string) => void;
	readyTimeoutMs?: number;
};

export type StudioState = Readonly<{
	phase: 'starting' | 'ready' | 'failed';
	kind: 'none' | 'authoring' | 'viewer';
	name: string;
	revision: number | null;
	unsaved: boolean;
	/** The model on screen is in the brief folder (as of its last save or load). */
	stored: boolean;
	busy: '' | 'opening' | 'saving';
	recovering: boolean;
	error: string;
	notice: string;
	modules: readonly { id: string; name: string }[];
	agent: AgentHostState | null;
	/** What a left drag does. A middle drag always moves the view. */
	tool: NavigationTool;
	axes: boolean;
}>;

const EMPTY_SCENE = { meshes: [], groups: [], edgeSets: [], solidEdgeSets: [], totalUnits: 0, totalTriangles: 0, totalVertices: 0 };
const EMPTY_BOUNDS = { min: { x: -5, y: 0, z: -5 }, max: { x: 5, y: 3, z: 5 } };
const DISPLAY = { faceStyle: 'shaded-textures' as const, effects: { xray: false, ambientOcclusion: false } };

/**
 * The engine's focusBounds stands well back (it suits drawing). Studio only looks at the house, so it
 * frames a box of the same centre at this fraction of the size.
 */
const FRAME = 0.65;
function framed(bounds: typeof EMPTY_BOUNDS): typeof EMPTY_BOUNDS {
	const axis = (name: 'x' | 'y' | 'z', side: -1 | 1) =>
		(bounds.min[name] + bounds.max[name]) / 2 + side * ((bounds.max[name] - bounds.min[name]) / 2) * FRAME;
	return { min: { x: axis('x', -1), y: axis('y', -1), z: axis('z', -1) }, max: { x: axis('x', 1), y: axis('y', 1), z: axis('z', 1) } };
}

const message = (cause: unknown, fallback: string) => (cause instanceof Error && cause.message ? cause.message : fallback);

export class StudioController {
	state: StudioState = Object.freeze({
		phase: 'starting', kind: 'none', name: '', revision: null, unsaved: false, stored: false, busy: '',
		recovering: false, error: '', notice: '', modules: [], agent: null, tool: 'orbit', axes: true
	});

	private client: AuthoringClient | null = null;
	private viewport: StudioViewport | null = null;
	private removeViewport: (() => void) | null = null;
	private checkpoint: AuthoringCheckpoint | null = null;
	private bounds = EMPTY_BOUNDS;
	/** A file opened from disk is not the brief's saved model until Simpan. */
	private fromFile = false;
	private viewerBytes: Uint8Array | null = null;
	private generation = 0;
	private disposed = false;
	private unsubscribeRecovery: (() => void) | null = null;
	private readonly renderViewTool = new RenderViewTool();
	private readonly agentHost: AgentHost<AuthoringClient>;

	constructor(private readonly deps: StudioDeps, private readonly onState: (state: StudioState) => void = () => {}) {
		this.agentHost = new AgentHost<AuthoringClient>({
			getClient: () => this.client,
			getCheckpoint: () => this.checkpoint,
			accept: (client, result, token) => this.applyResult(client, result, token as number),
			pageTools: { render_view: (args, checkpoint) => this.renderViewTool.render(args, checkpoint.snapshot) },
			isOwnerBusy: () => this.state.busy !== '' || this.state.recovering,
			getModeling: () => ({ path: [], selection: [] }),
			getMode: () => (this.state.kind === 'authoring' ? 'authoring' : 'imported'),
			captureGeneration: () => this.generation,
			onChange: (agent) => this.update({ agent })
		});
	}

	private update(patch: Partial<StudioState>) {
		if (this.disposed) return;
		this.state = Object.freeze({ ...this.state, ...patch });
		this.onState(this.state);
	}

	/** Opens the brief's saved model, or starts an empty one. A saved model that fails to open is never replaced. */
	async start(): Promise<boolean> {
		let saved: ArrayBuffer | null;
		try {
			saved = await this.deps.store.load();
		} catch (cause) {
			this.update({ phase: 'failed', error: `Model tersimpan tidak bisa dibaca: ${message(cause, 'gagal')}` });
			return false;
		}
		return saved ? this.load(saved, 'model.bomc', false) : this.createNew();
	}

	openFile(file: { name: string; arrayBuffer: () => Promise<ArrayBuffer> }): Promise<boolean> {
		return file.arrayBuffer().then(
			(buffer) => this.load(buffer, file.name, true),
			(cause) => { this.update({ error: message(cause, 'File tidak bisa dibaca.') }); return false; }
		);
	}

	private async createNew(): Promise<boolean> {
		const request = ++this.generation;
		this.update({ busy: 'opening', error: '', notice: '' });
		const client = this.deps.createClient();
		try {
			const created = await client.create(crypto.randomUUID());
			return await this.showAuthoring(request, client, created.checkpoint, false);
		} catch (cause) {
			return this.openFailed(request, client, cause, 'Model baru tidak bisa dibuat.');
		}
	}

	private async load(buffer: ArrayBuffer, sourceName: string, fromFile: boolean): Promise<boolean> {
		const request = ++this.generation;
		this.update({ busy: 'opening', error: '', notice: '' });
		const client = this.deps.createClient();
		try {
			const inspection = await client.open(buffer.slice(0));
			if (request !== this.generation) { void client.close(); return false; }
			if (inspection.kind === 'authoring') return await this.showAuthoring(request, client, inspection.checkpoint, fromFile);
			await client.close();
			return await this.showViewer(request, buffer, sourceName, inspection.reason);
		} catch (cause) {
			return this.openFailed(request, client, cause, 'File model tidak bisa dibuka.');
		}
	}

	private openFailed(request: number, client: AuthoringClient, cause: unknown, fallback: string): false {
		if (client !== this.client) void client.close();
		if (request === this.generation) {
			this.update({ busy: '', phase: this.state.kind === 'none' ? 'failed' : 'ready', error: message(cause, fallback) });
		}
		return false;
	}

	private async showAuthoring(request: number, client: AuthoringClient, checkpoint: AuthoringCheckpoint, fromFile: boolean): Promise<boolean> {
		const mounted = await this.deps.mountViewport({ scene: EMPTY_SCENE, scenes: [], activeSceneId: null, editorMode: true });
		try {
			mounted.viewport.setOrbitControlsEnabled(true);
			mounted.viewport.setDisplayState(DISPLAY);
			const bounds = this.project(mounted.viewport, checkpoint, true);
			await this.ready(mounted.viewport);
			if (request !== this.generation || this.disposed) { mounted.viewport.dispose(); mounted.remove(); void client.close(); return false; }
			this.release();
			this.client = client;
			this.viewport = mounted.viewport;
			this.applyView(mounted.viewport);
			this.removeViewport = mounted.remove;
			this.checkpoint = checkpoint;
			this.bounds = bounds;
			this.fromFile = fromFile;
			this.viewerBytes = null;
			this.watchRecovery(client);
			this.update({ phase: 'ready', kind: 'authoring', busy: '', recovering: false, ...this.describe(checkpoint) });
			return true;
		} catch (cause) {
			mounted.viewport.dispose();
			mounted.remove();
			throw cause;
		}
	}

	private async showViewer(request: number, buffer: ArrayBuffer, sourceName: string, reason: string): Promise<boolean> {
		const loaded = await this.deps.loadPreview(buffer.slice(0), sourceName);
		if (request !== this.generation) return false;
		const sceneId = loaded.activeSceneId ?? loaded.scenes[0]?.id ?? '';
		const mounted = await this.deps.mountViewport({
			scene: loaded.preparedRuntimeScene, appearance: loaded.appearance, scenes: loaded.scenes,
			activeSceneId: sceneId, clipPlanes: loaded.clipPlanes, encodingProfile: loaded.encodingContract?.profile, editorMode: false
		});
		try {
			mounted.viewport.setScene(loaded.scenes.find((scene) => scene.id === sceneId) ?? null);
			mounted.viewport.setDisplayState(DISPLAY);
			mounted.viewport.setOrbitControlsEnabled(true);
			await this.ready(mounted.viewport);
		} catch (cause) {
			mounted.viewport.dispose();
			mounted.remove();
			throw cause;
		}
		if (request !== this.generation || this.disposed) { mounted.viewport.dispose(); mounted.remove(); return false; }
		this.release();
		this.viewport = mounted.viewport;
		this.applyView(mounted.viewport);
		this.removeViewport = mounted.remove;
		this.viewerBytes = new Uint8Array(buffer);
		this.update({
			phase: 'ready', kind: 'viewer', busy: '', recovering: false, unsaved: false, stored: false, revision: null, modules: [],
			name: loaded.modelName || sourceName, notice: `Hanya bisa dilihat, tidak bisa diubah: ${reason}`
		});
		return true;
	}

	private ready(target: StudioViewport): Promise<void> {
		return new Promise((resolve, reject) => {
			const timer = setTimeout(() => { target.setOnReady(undefined); reject(new Error('Tampilan 3D tidak siap. Coba muat ulang halaman.')); }, this.deps.readyTimeoutMs ?? 30_000);
			target.setOnReady(() => { clearTimeout(timer); target.setOnReady(undefined); resolve(); });
		});
	}

	private project(viewport: StudioViewport, checkpoint: AuthoringCheckpoint, focus: boolean) {
		const projected = projectAuthoringScene(checkpoint.snapshot, DISPLAY);
		const bounds = checkpoint.snapshot.graph.meshes.length ? projected.bounds : EMPTY_BOUNDS;
		viewport.setAuthoringBounds(bounds);
		viewport.setDomainOverlay('editor-authoring-content', projected.group);
		if (focus) viewport.focusBounds(framed(bounds));
		return bounds;
	}

	private describe(checkpoint: AuthoringCheckpoint): Partial<StudioState> {
		const { graph } = checkpoint.snapshot;
		const saved = checkpoint.history.savedGraph;
		// A new, untouched document has nothing worth warning about.
		const changed = saved === null ? graph.meshes.length > 0 || checkpoint.history.undo.length > 0 : !graphsEqual(saved, graph);
		let modules: { id: string; name: string }[] = [];
		try {
			modules = (modelMetadata(graph).arch?.modules ?? []).map((entry) => ({ id: entry.module.moduleId, name: entry.module.name ?? entry.module.moduleId }));
		} catch { /* a document without readable architecture has no floor plans */ }
		const name = graph.name && graph.name !== 'Untitled' ? graph.name : 'Model rumah';
		return { name, revision: checkpoint.snapshot.revision, unsaved: this.fromFile || changed, stored: !this.fromFile && saved !== null, modules };
	}

	/** Applies an acknowledged result and reports whether the viewport actually shows it. */
	private applyResult(client: AuthoringClient, result: AuthoringResult, request: number): 'rendered' | 'render-failed' | 'stale' {
		if (request !== this.generation || client !== this.client || !this.viewport) return 'stale';
		const first = !this.checkpoint?.snapshot.graph.meshes.length;
		this.checkpoint = result.checkpoint;
		this.update(this.describe(result.checkpoint));
		try {
			// The camera frames the first geometry once; after that the owner's view stays put.
			this.bounds = this.project(this.viewport, result.checkpoint, first && result.checkpoint.snapshot.graph.meshes.length > 0);
			return 'rendered';
		} catch (cause) {
			this.update({ error: `Model berubah tetapi tampilan gagal digambar: ${message(cause, 'gagal')}` });
			return 'render-failed';
		}
	}

	private watchRecovery(client: AuthoringClient) {
		this.unsubscribeRecovery = client.subscribeRecovery((recovery) => {
			if (client !== this.client) return;
			this.update({ recovering: recovery.phase !== 'ready' });
			if (recovery.phase === 'ready' && client.checkpoint && this.viewport) {
				this.checkpoint = client.checkpoint;
				this.bounds = this.project(this.viewport, client.checkpoint, false);
				this.update({ error: '', ...this.describe(client.checkpoint) });
			} else if (recovery.phase === 'failed') {
				this.update({ error: 'Pemulihan model gagal. Muat ulang halaman untuk membuka versi tersimpan.' });
			}
		});
	}

	/** Writes the document to the brief. A failed save keeps the old file and the unsaved state. */
	async save(): Promise<boolean> {
		const client = this.client;
		const checkpoint = this.checkpoint;
		if (!client || !checkpoint || this.state.kind !== 'authoring' || this.state.busy || this.state.recovering) return false;
		const request = this.generation;
		let writeId: string | null = null;
		this.update({ busy: 'saving', error: '', notice: '' });
		try {
			const write = await client.write();
			writeId = write.writeId;
			if (write.ownedBuffer.byteLength !== write.length) throw new Error('Panjang file hasil penulisan tidak cocok.');
			await this.deps.store.save(write.ownedBuffer);
			const acknowledged = await client.acknowledgeDownload(write.writeId, write.revision);
			writeId = null;
			this.fromFile = false;
			this.applyResult(client, acknowledged, request);
			this.update({ busy: '', notice: 'Tersimpan di folder brief.' });
			return true;
		} catch (cause) {
			let text = `Belum tersimpan: ${message(cause, 'penyimpanan gagal')}`;
			if (writeId) {
				try {
					this.applyResult(client, await client.cancelUnacknowledgedWrite(writeId), request);
				} catch (restore) {
					text += ` ${message(restore, 'Pemulihan gagal.')}`;
				}
			}
			this.update({ busy: '', error: text });
			return false;
		}
	}

	/** A copy of what is on screen; it does not change what counts as saved. */
	async download(): Promise<void> {
		const fileName = `${this.state.name.replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '') || 'model'}.bomc`;
		try {
			if (this.state.kind === 'viewer' && this.viewerBytes) {
				this.deps.download(this.viewerBytes, fileName);
				return;
			}
			const snapshot = this.checkpoint?.snapshot;
			if (!snapshot) return;
			const document = BomcDocument.fromGraph(snapshot.graph, snapshot.revision);
			const writer = new BomcWriter(document, { compressionMode: 'auto' });
			try {
				this.deps.download(new Uint8Array((await writer.write()).bytes), fileName);
			} finally {
				writer.dispose();
				document.dispose();
			}
		} catch (cause) {
			this.update({ error: `Unduhan gagal: ${message(cause, 'gagal')}` });
		}
	}

	/** The owner's view choices outlive the viewport, which is replaced when another file opens. */
	private applyView(viewport: StudioViewport): void {
		viewport.setNavigationTools(this.state.tool, 'pan');
		viewport.setNavigationAxesVisible(this.state.axes);
		viewport.setOnNavigationTool((tool) => this.update({ tool }));
	}

	setTool(tool: NavigationTool): void {
		this.viewport?.setNavigationTools(tool);
		this.update({ tool });
	}

	setAxes(axes: boolean): void {
		this.viewport?.setNavigationAxesVisible(axes);
		this.update({ axes });
	}

	zoomExtents(): void {
		if (!this.viewport) return;
		if (this.state.kind === 'authoring') {
			this.viewport.setAuthoringBounds(this.bounds);
			this.viewport.focusBounds(framed(this.bounds));
		} else {
			this.viewport.fit();
			this.viewport.levelCamera();
		}
	}

	async requestFloorPlan(moduleId: string, cutHeight: number): Promise<FloorPlanJson> {
		if (!this.client || this.state.kind !== 'authoring') throw new Error('Belum ada model yang bisa dibaca.');
		const response = await this.client.agent(
			{ tool: 'get_floor_plan', args: { moduleId, cutHeight, format: 'json' }, slot: 'denah', context: { mode: 'authoring', path: [], selection: [] } },
			null
		);
		if (!response.toolResult.ok) throw new Error(response.toolResult.error.message);
		return response.toolResult.result as FloorPlanJson;
	}

	handleAgentCall(call: AgentCall): Promise<AgentReply> {
		return this.agentHost.handle(call);
	}

	setPaused(paused: boolean): void {
		this.agentHost.setPaused(paused);
	}

	private release(): void {
		this.unsubscribeRecovery?.();
		this.unsubscribeRecovery = null;
		this.viewport?.dispose();
		this.removeViewport?.();
		void this.client?.close().catch(() => {});
		this.client = null;
		this.viewport = null;
		this.removeViewport = null;
		this.checkpoint = null;
	}

	dispose(): void {
		if (this.disposed) return;
		this.generation++;
		this.agentHost.dispose();
		this.renderViewTool.dispose();
		this.release();
		this.disposed = true;
	}
}
