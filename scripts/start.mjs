// Runs the production build ("bun run build" first). SILABS is a local app: it listens on 127.0.0.1.
process.env.HOST ??= '127.0.0.1';
process.env.PORT ??= process.env.SILABS_PORT || '5176';
// adapter-node refuses bodies over 512 KB by default; a saved model and a rendered view are larger.
process.env.BODY_SIZE_LIMIT ??= '70M';
await import('../build/index.js');
