import assert from 'node:assert/strict';
import { Miniflare } from 'miniflare';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from 'vinext/server/image-optimization';

// Resolve the exact Sharp instance used by Miniflare, not Next's separate copy.
const require = createRequire(import.meta.url);
const miniflareRequire = createRequire(require.resolve('miniflare'));
const sharp = miniflareRequire('sharp');
// Execute the actual Worker fetch branch. Only the unrelated SSR entry is substituted.
const compiledWorker = ts.transpileModule(readFileSync('worker/index.ts', 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText.replace(/^import .*;\r?\n/gm, '').replace('export default worker;', 'return worker;');
const worker = new Function('handleImageOptimization', 'DEFAULT_DEVICE_SIZES', 'DEFAULT_IMAGE_SIZES', 'handler', compiledWorker)(handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES, { fetch() { throw new Error('SSR branch is not part of this image check'); } });
const mf = new Miniflare({ modules: true, compatibilityDate: '2026-07-22', images: { binding: 'IMAGES' }, script: `export default { async fetch(request, env) { return (await env.IMAGES.input(request.body).transform({width: 2}).output({format: 'image/png'})).response(); } }` });
try {
  for (const format of ['png', 'jpeg', 'webp', 'avif']) {
    const input = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#2f8f83' } }).toFormat(format).toBuffer();
    const response = await mf.dispatchFetch('http://localhost/image', { method: 'POST', body: input });
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /image\/png/);
    const output = await response.arrayBuffer();
    const metadata = await sharp(Buffer.from(output)).metadata();
    assert.equal(metadata.width, 2);
    assert.equal(metadata.format, 'png');
    console.log(`${format} -> IMAGES transform -> png width=2 PASS (${output.byteLength} bytes)`);
  }
  const input = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#2f8f83' } }).png().toBuffer();
  const env = { IMAGES: await mf.getImagesBinding('IMAGES'), ASSETS: { async fetch() { return new Response(input, { headers: { 'Content-Type': 'image/png' } }); } } };
  const ctx = { waitUntil() {}, passThroughOnException() {} };
  const routeResponse = await worker.fetch(new Request('http://localhost/_vinext/image?url=/synthetic.png&w=16&q=80'), env, ctx);
  assert.equal(routeResponse.status, 200);
  const routeMetadata = await sharp(Buffer.from(await routeResponse.arrayBuffer())).metadata();
  assert.equal(routeMetadata.width, 16);
  const invalidWidth = await worker.fetch(new Request('http://localhost/_vinext/image?url=/synthetic.png&w=3&q=80'), env, ctx);
  assert.equal(invalidWidth.status, 400);
  console.log('actual Worker /_vinext/image -> actual Vinext handler -> local IMAGES width=16 PASS; invalid width 400 PASS');
  const malformed = await mf.dispatchFetch('http://localhost/image', { method: 'POST', body: 'not an image' });
  const malformedBytes = Buffer.from(await malformed.arrayBuffer());
  await assert.rejects(async () => sharp(malformedBytes).metadata());
  console.log(`invalid image yields no decodable image (binding status ${malformed.status}); Miniflare Sharp ${sharp.versions.sharp}`);
} finally { await mf.dispose(); }
