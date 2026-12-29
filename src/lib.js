export async function api(url, options = {}) {
  if (options.json) { options.body = JSON.stringify(options.json); options.headers = { 'Content-Type': 'application/json' }; }
  const res = await fetch(url, options);
  const body = await res.json().catch(() => ({}));
  if (res.status === 401 && !url.startsWith('/api/auth')) location.reload();
  if (!res.ok) throw new Error(body.error || 'Request failed. Is the server running?');
  return body;
}
let loading;
async function engine() {
  loading ||= (async () => {
    const { default: Human } = await import('@vladmandic/human');
    const human = new Human({
      backend: 'webgl', modelBasePath: '/models/', cacheSensitivity: 0, filter: { enabled: false },
      face: { enabled: true, detector: { rotation: true, maxDetected: 5, minConfidence: 0.5 }, mesh: { enabled: true }, iris: { enabled: false }, description: { enabled: true }, emotion: { enabled: false } },
      body: { enabled: false }, hand: { enabled: false }, object: { enabled: false }, gesture: { enabled: false },
    });
    await human.load();
    return human;
  })().catch(e => { loading = null; throw e; });
  return loading;
}
export async function prepare(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Only JPG, PNG or WebP images are accepted.');
  if (file.size > 8 * 1024 * 1024) throw new Error('The photograph is larger than 8 MB.');
  const bmp = await createImageBitmap(file).catch(() => { throw new Error('This image could not be read.'); });
  const k = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * k); canvas.height = Math.round(bmp.height * k);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const human = await engine();
  // The mesh stage drops weaker faces, so count with the detector alone first.
  const counted = (await human.detect(canvas, { face: { mesh: { enabled: false } } })).face;
  if (counted.length > 1) throw new Error(`${counted.length} faces detected. Use a photograph with exactly one face.`);
  const { face } = await human.detect(canvas, { face: { mesh: { enabled: true } } });
  if (!face.length) throw new Error('No face detected. Use a clear, front-facing photograph.');
  if (face.length > 1) throw new Error(`${face.length} faces detected. Use a photograph with exactly one face.`);
  if (face[0].embedding?.length !== 1024) throw new Error('Could not extract an embedding from this face.');
  const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.92));
  return { blob, url: URL.createObjectURL(blob), embedding: Array.from(face[0].embedding), box: face[0].box, size: [canvas.width, canvas.height], score: face[0].score };
}
export const when = t => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
