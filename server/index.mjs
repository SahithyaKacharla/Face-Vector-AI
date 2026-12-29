import express from 'express';
import multer from 'multer';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const data = process.env.DATA_DIR || path.join(root, 'data');
const uploads = path.join(data, 'uploads');
mkdirSync(uploads, { recursive: true });
const db = new DatabaseSync(path.join(data, 'app.db'));
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, username TEXT UNIQUE, salt TEXT, hash TEXT);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER, expires INTEGER);
CREATE TABLE IF NOT EXISTS people(id INTEGER PRIMARY KEY, name TEXT, uid TEXT UNIQUE COLLATE NOCASE, vector TEXT, vectors TEXT, images TEXT, created INTEGER);
CREATE TABLE IF NOT EXISTS attempts(id INTEGER PRIMARY KEY, ref TEXT, created INTEGER, person_id INTEGER, name TEXT, uid TEXT, status TEXT, cos REAL, l2 REAL, threshold REAL, image TEXT);
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT);`);

const FLOOR = 0.66, MARGIN = 0.05, BAND = 0.04;
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const unit = v => { const n = Math.sqrt(dot(v, v)) || 1; return v.map(x => x / n); };
const cosine = (a, b) => Math.max(-1, Math.min(1, dot(unit(a), unit(b))));
const valid = v => Array.isArray(v) && v.length === 1024 && v.every(Number.isFinite) && v.some(x => x !== 0);
const people = () => db.prepare('SELECT * FROM people ORDER BY created').all()
  .map(p => ({ ...p, vector: JSON.parse(p.vector), vectors: JSON.parse(p.vectors), images: JSON.parse(p.images) }));

function calibration() {
  const all = people();
  let genuine = null, impostor = null;
  for (const [i, p] of all.entries()) {
    for (const [a, v] of p.vectors.entries()) {
      for (const w of p.vectors.slice(a + 1)) genuine = Math.min(genuine ?? 1, cosine(v, w));
      for (const q of all.slice(i + 1)) for (const w of q.vectors) impostor = Math.max(impostor ?? -1, cosine(v, w));
    }
  }
  const measured = all.filter(p => p.vectors.length > 1).length >= 2;
  const calibrated = measured ? Math.max(FLOOR, Math.min(0.92, (genuine + impostor) / 2)) : null;
  const setting = Number(db.prepare("SELECT value FROM settings WHERE key='threshold'").get()?.value ?? 0.64);
  return { floor: FLOOR, setting, genuine, impostor, calibrated, inForce: calibrated ?? Math.max(FLOOR, setting) };
}

function saveImage(file) {
  const b = file.buffer;
  const ext = b[0] === 0xff && b[1] === 0xd8 ? 'jpg' : b.subarray(1, 4).toString() === 'PNG' ? 'png'
    : b.subarray(8, 12).toString() === 'WEBP' ? 'webp' : null;
  if (!ext) throw Object.assign(new Error('Only JPG, PNG or WebP images are accepted.'), { status: 400 });
  const name = `${randomBytes(16).toString('hex')}.${ext}`;
  writeFileSync(path.join(uploads, name), b);
  return name;
}
const removeImage = n => { if (n) try { unlinkSync(path.join(uploads, n)); } catch {} };
const fail = (res, code, error) => res.status(code).json({ error });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 4 } });

const app = express();
app.use(express.json({ limit: '1mb' }));
const cookie = req => /(?:^|;\s*)sid=([a-f0-9]+)/.exec(req.headers.cookie || '')?.[1];
const session = req => db.prepare('SELECT u.username FROM sessions s JOIN users u ON u.id=s.user_id WHERE token=? AND expires>?').get(cookie(req) || '', Date.now());
function signIn(res, id) {
  const token = randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(token, id, Date.now() + 7 * 864e5);
  res.setHeader('Set-Cookie', `sid=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800`);
}
const hasUser = () => !!db.prepare('SELECT 1 FROM users').get();
app.get('/api/auth/me', (req, res) => res.json({ user: session(req)?.username ?? null, needsSetup: !hasUser() }));
let failures = [];
app.post('/api/auth/:mode', (req, res) => {
  const { mode } = req.params;
  if (mode === 'logout') {
    db.prepare('DELETE FROM sessions WHERE token=?').run(cookie(req) || '');
    res.setHeader('Set-Cookie', 'sid=; Path=/; Max-Age=0');
    return res.json({});
  }
  const username = String(req.body.username || '').trim(), password = String(req.body.password || '');
  if (mode === 'setup') {
    if (hasUser()) return fail(res, 403, 'An account already exists. Sign in instead.');
    if (username.length < 3 || password.length < 8) return fail(res, 400, 'Username needs 3+ characters and password 8+.');
    const salt = randomBytes(16).toString('hex');
    const r = db.prepare('INSERT INTO users(username,salt,hash) VALUES(?,?,?)').run(username, salt, scryptSync(password, salt, 64).toString('hex'));
    signIn(res, r.lastInsertRowid);
    return res.json({ user: username });
  }
  if (mode !== 'login') return fail(res, 404, 'Not found');
  failures = failures.filter(t => t > Date.now() - 60000);
  if (failures.length >= 5) return fail(res, 429, 'Too many attempts. Wait a minute.');
  const u = db.prepare('SELECT * FROM users WHERE username=?').get(username);
  if (!u || !timingSafeEqual(Buffer.from(u.hash, 'hex'), scryptSync(password, u.salt, 64))) {
    failures.push(Date.now());
    return fail(res, 401, 'Wrong username or password.');
  }
  signIn(res, u.id);
  res.json({ user: username });
});

const auth = (req, res, next) => session(req) ? next() : fail(res, 401, 'Sign in required.');
app.use('/api', auth);
app.use('/images', auth, express.static(uploads));

app.get('/api/people', (req, res) => res.json(people()));
app.post('/api/people', upload.array('images', 4), (req, res) => {
  const name = String(req.body.name || '').trim(), uid = String(req.body.uid || '').trim();
  let vectors; try { vectors = JSON.parse(req.body.embeddings); } catch {}
  if (!name || !uid) return fail(res, 400, 'Full name and identification number are required.');
  if (req.body.consent !== 'true') return fail(res, 400, 'Consent is required before registration.');
  if (!req.files?.length || !Array.isArray(vectors) || vectors.length !== req.files.length || !vectors.every(valid))
    return fail(res, 400, 'Add at least one photograph with a detectable face.');
  if (db.prepare('SELECT 1 FROM people WHERE uid=?').get(uid)) return fail(res, 409, `The ID ${uid} is already registered.`);
  const units = vectors.map(unit);
  const centroid = unit(units[0].map((_, i) => units.reduce((s, v) => s + v[i], 0) / units.length));
  const images = [];
  try { for (const f of req.files) images.push(saveImage(f)); }
  catch (e) { images.forEach(removeImage); throw e; }
  db.prepare('INSERT INTO people(name,uid,vector,vectors,images,created) VALUES(?,?,?,?,?,?)')
    .run(name, uid, JSON.stringify(centroid), JSON.stringify(units), JSON.stringify(images), Date.now());
  res.status(201).json({ ok: true });
});
app.delete('/api/people/:id', (req, res) => {
  const p = db.prepare('SELECT images FROM people WHERE id=?').get(req.params.id);
  if (!p) return fail(res, 404, 'Record not found.');
  JSON.parse(p.images).forEach(removeImage);
  db.prepare('SELECT image FROM attempts WHERE person_id=?').all(req.params.id).forEach(a => removeImage(a.image));
  db.prepare('DELETE FROM attempts WHERE person_id=?').run(req.params.id);
  db.prepare('DELETE FROM people WHERE id=?').run(req.params.id);
  res.json({ ok: true });
});

app.get('/api/calibration', (req, res) => res.json(calibration()));
app.put('/api/threshold', (req, res) => {
  const t = Number(req.body.value);
  if (!(t >= 0.55 && t <= 0.92)) return fail(res, 400, 'Threshold must be between 0.55 and 0.92.');
  db.prepare("INSERT OR REPLACE INTO settings VALUES('threshold',?)").run(String(t));
  res.json(calibration());
});

app.post('/api/recognize', upload.single('image'), (req, res) => {
  let probe; try { probe = JSON.parse(req.body.embedding); } catch {}
  if (!req.file || !valid(probe)) return fail(res, 400, 'A photograph with one detectable face is required.');
  const ranked = people().map(p => ({ p, cos: cosine(probe, p.vector) })).sort((a, b) => b.cos - a.cos);
  if (!ranked.length) return fail(res, 409, 'No registered faces yet. Register a face first.');
  const [best, second] = ranked, t = calibration().inForce;
  const clear = !second || best.cos - second.cos >= MARGIN;
  const status = best.cos >= t && clear ? 'match' : best.cos >= t - BAND ? 'verify' : 'unknown';
  const image = saveImage(req.file), known = status !== 'unknown';
  const row = { ref: 'REC-' + (Date.now().toString(36) + randomBytes(3).toString('hex')).toUpperCase().slice(0, 12),
    created: Date.now(), person_id: known ? best.p.id : null, name: known ? best.p.name : null, uid: known ? best.p.uid : null,
    status, cos: best.cos, l2: Math.sqrt(Math.max(0, 2 - 2 * best.cos)), threshold: t, image };
  db.prepare(`INSERT INTO attempts(${Object.keys(row)}) VALUES(${Object.keys(row).map(() => '?')})`).run(...Object.values(row));
  res.json({ ...row, matchImage: known ? best.p.images[0] : null });
});
app.get('/api/attempts', (req, res) => res.json(db.prepare('SELECT * FROM attempts ORDER BY created DESC').all()));
app.use('/api', (req, res) => fail(res, 404, 'Not found'));

const dist = path.join(root, 'dist');
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.use((req, res) => res.sendFile(path.join(dist, 'index.html')));
}
app.use((err, req, res, next) => {
  if (err.code?.startsWith('LIMIT_')) return fail(res, 400, 'Maximum 4 photographs, 8 MB each.');
  if (!err.status) console.error(err);
  fail(res, err.status || 500, err.status ? err.message : 'Something went wrong on the server.');
});
const port = process.env.PORT || 3000;
app.listen(port, process.env.HOST || '127.0.0.1', () => console.log(`VectorFace on http://localhost:${port}`));
