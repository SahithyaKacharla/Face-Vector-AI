import { useEffect, useState } from 'react';
import { Fingerprint, Users, Trash2, X } from 'lucide-react';
import { api, prepare } from './lib';
import { Header, Picker } from './ui';

const STEPS = ['The photograph is validated and normalised to a fixed resolution.', 'A pretrained CNN locates the single face and rejects images with zero or multiple faces.', 'The recognition network produces a 1024-dimensional embedding vector.', 'The vector is stored alongside the name, unique ID and consent status.'];
export default function Register() {
  const [name, setName] = useState(''), [uid, setUid] = useState(''), [photos, setPhotos] = useState([]), [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(''), [msg, setMsg] = useState(), [people, setPeople] = useState();
  const load = () => api('/api/people').then(setPeople).catch(e => setMsg({ error: e.message }));
  useEffect(() => { load(); }, []);
  const add = async files => {
    setMsg(); setBusy('Detecting face…');
    const found = [], errors = [];
    for (const f of files.slice(0, 4 - photos.length)) try { found.push(await prepare(f)); } catch (e) { errors.push(`${f.name}: ${e.message}`); }
    if (files.length > 4 - photos.length) errors.push('Only 4 photographs can be added.');
    setPhotos(p => [...p, ...found].slice(0, 4)); setBusy('');
    if (errors.length) setMsg({ error: errors.join(' ') });
  };
  const submit = async e => {
    e.preventDefault(); setMsg(); setBusy('Registering…');
    const form = new FormData();
    Object.entries({ name, uid, consent, embeddings: JSON.stringify(photos.map(p => p.embedding)) }).forEach(([k, v]) => form.append(k, v));
    photos.forEach((p, i) => form.append('images', p.blob, i + '.jpg'));
    try {
      await api('/api/people', { method: 'POST', body: form });
      setMsg({ ok: `${name.trim()} registered in ℝ¹⁰²⁴.` }); setName(''); setUid(''); setPhotos([]); setConsent(false); load();
    } catch (x) { setMsg({ error: x.message }); }
    setBusy('');
  };
  const remove = async p => {
    if (!confirm(`Delete ${p.name} and their recognition history?`)) return;
    try { await api('/api/people/' + p.id, { method: 'DELETE' }); load(); } catch (x) { setMsg({ error: x.message }); }
  };
  return <>
    <Header eyebrow="ENROLMENT" title="Register a face">Each registration converts one or more photographs into a single centroid vector. That vector becomes a point in the searchable vector space used by recognition.</Header>
    <div className="cols register">
      <form className="card form" onSubmit={submit}>
        <h2 className="section"><Fingerprint size={16} />NEW REGISTRATION</h2>
        <div className="two"><label>Full name<input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Ananya Sharma" required /></label>
          <label>Unique identification number<input className="mono" value={uid} onChange={e => setUid(e.target.value)} placeholder="e.g. BT22CS1043" required /></label></div>
        <div className="label">Face photographs <span>(2–4 recommended: front, slight turn, different light)</span></div>
        <Picker multiple onFiles={add} title="Click to upload face photographs" hint={`JPG, PNG or WebP · max 8 MB each · ${photos.length}/4 added · front-facing, different lighting and angles`} />
        {!!photos.length && <div className="thumbs">{photos.map((p, i) => <div key={p.url}><img src={p.url} alt={`Photograph ${i + 1}`} /><button type="button" aria-label="Remove photograph" onClick={() => setPhotos(photos.filter((_, j) => j !== i))}><X size={12} /></button></div>)}</div>}
        <label className="consent"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />I confirm that this person has consented to their facial photographs being processed into numerical embeddings and stored for the purpose of this academic demonstration, and that the record can be deleted at any time.</label>
        {msg?.error && <div className="error">{msg.error}</div>}{msg?.ok && <div className="success">{msg.ok}</div>}
        <button className="btn primary wide tall" disabled={!!busy || !photos.length || !consent || !name.trim() || !uid.trim()}>{busy || 'Register face'}</button>
      </form>
      <div className="stack">
        <div className="card side"><div className="eyebrow">WHAT HAPPENS ON SUBMIT</div><ol className="steps">{STEPS.map((s, i) => <li key={i}><i>{i + 1}</i>{s}</li>)}</ol></div>
        <div className="card side"><div className="eyebrow blue">MODEL</div><h3>Human v3 · FaceRes (TensorFlow.js)</h3><p>Inference runs locally in your browser. The photograph never leaves the device for feature extraction — only the resulting vector and the stored image reference are written to the database.</p></div>
        <div className="card side warn"><div className="eyebrow">CONSENT & PRIVACY</div><p>Facial data is biometric. Only register people who have given consent, use sample photographs for demonstrations, and delete records once they are no longer needed. Every record can be removed from this page, together with its recognition history.</p></div>
      </div>
    </div>
    <div className="card records">
      <div className="between"><h2 className="section"><Users size={16} />REGISTERED FACES</h2><span className="count mono">{people?.length ?? 0} records</span></div>
      {!people ? <div className="spinner" /> : !people.length ? <div className="empty">No faces registered yet. Add the first one above.</div> : people.map(p => <div className="record" key={p.id}>
        <img src={'/images/' + p.images[0]} alt={p.name} /><div><b>{p.name}</b><small className="mono">{p.uid} · ℝ^1024 · {p.images.length} photo{p.images.length > 1 ? 's' : ''}</small></div>
        <button className="icon-btn" aria-label={'Delete ' + p.name} onClick={() => remove(p)}><Trash2 size={16} /></button></div>)}
    </div>
  </>;
}
