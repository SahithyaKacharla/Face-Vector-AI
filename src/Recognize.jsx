import { useEffect, useState } from 'react';
import { ScanFace, SlidersHorizontal } from 'lucide-react';
import { api, prepare } from './lib';
import { Header, Picker } from './ui';

const PIPE = ['Image uploaded or captured', 'Face detected by the CNN', 'Facial features extracted', 'Embedded as a numerical vector', 'Compared with registered vectors', 'cos θ and L2 computed', 'Threshold applied', 'Result displayed'];
export const VERDICT = { match: 'MATCH', verify: 'VERIFY', unknown: 'UNKNOWN' };
export default function Recognize() {
  const [file, setFile] = useState(), [preview, setPreview] = useState(), [step, setStep] = useState(0), [busy, setBusy] = useState(false);
  const [result, setResult] = useState(), [error, setError] = useState(''), [cal, setCal] = useState(), [slider, setSlider] = useState(0.64);
  const apply = c => { setCal(c); setSlider(c.setting); };
  useEffect(() => { api('/api/calibration').then(apply).catch(e => setError(e.message)); }, []);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const pick = ([f]) => { if (!f) return; setFile(f); setPreview(URL.createObjectURL(f)); setResult(); setError(''); setStep(1); };
  const run = async () => {
    setBusy(true); setError(''); setResult(); setStep(2);
    try {
      const face = await prepare(file); setStep(4);
      const form = new FormData(); form.append('embedding', JSON.stringify(face.embedding)); form.append('image', face.blob, 'probe.jpg');
      const r = await api('/api/recognize', { method: 'POST', body: form });
      setResult({ ...r, face }); setStep(8);
    } catch (e) { setError(e.message); setStep(1); }
    setBusy(false);
  };
  const f = v => v == null ? 'n/a' : v.toFixed(3);
  const box = result?.face.box, size = result?.face.size;
  return <>
    <Header eyebrow="IDENTIFICATION" title="Face recognition">A probe photograph becomes a vector, and that vector is measured against every registered vector. An identity is returned only when the closest vector clears the calibrated threshold and clearly beats every other registered person.</Header>
    <div className="cols recognize">
      <div className="stack">
        <div className="card probe"><div className="eyebrow">STEP 1 · PROBE IMAGE</div>
          {preview && <div className="preview"><img src={preview} alt="Probe" /></div>}
          <Picker className={preview ? 'small' : ''} onFiles={pick} title={preview ? 'Choose a different photograph' : 'Click to upload a face photograph'} hint="JPG, PNG or WebP · max 8 MB · exactly one face" />
          <button className="btn primary wide tall" disabled={!file || busy} onClick={run}><ScanFace size={16} />{busy ? 'Analysing…' : 'Start recognition'}</button>
        </div>
        <div className="card probe"><div className="eyebrow blue">PIPELINE</div><ol className="pipe">{PIPE.map((p, i) => <li key={p} className={i < step ? 'done' : busy && i === step ? 'now' : ''}><i>{i + 1}</i>{p}</li>)}</ol></div>
      </div>
      <div className="stack">
        <div className={'result ' + (result?.status ?? '')}>
          {error ? <div className="error">{error}</div> : busy ? <div className="spinner" /> : !result ? <><ScanFace size={32} /><p>The result panel shows the detected face, the matched registered photograph, cos θ and the Euclidean distance for the winning vector.</p></>
          : <>
            <span className={'badge ' + result.status}>{VERDICT[result.status]}</span>
            <h2>{result.status === 'match' ? result.name : result.status === 'verify' ? 'Candidate: ' + result.name : 'Unknown person'}</h2>
            <small className="mono">{result.uid ? result.uid + ' · ' : ''}{result.ref}</small>
            <div className="faces"><figure><div className="framed"><img src={result.face.url} alt="Detected face" /><span style={{ left: box[0] / size[0] * 100 + '%', top: box[1] / size[1] * 100 + '%', width: box[2] / size[0] * 100 + '%', height: box[3] / size[1] * 100 + '%' }} /></div><figcaption>Detected face</figcaption></figure>
              {result.matchImage && <figure><img src={'/images/' + result.matchImage} alt="Registered" /><figcaption>Registered photograph</figcaption></figure>}</div>
            <div className="two"><div className="metric green"><small>COS θ</small><b>{result.cos.toFixed(4)}</b></div><div className="metric blue"><small>‖A − B‖₂</small><b>{result.l2.toFixed(4)}</b></div></div>
            <p>Threshold in force {result.threshold.toFixed(2)}{result.status === 'verify' ? ' — too close to call. Verify this identity manually.' : ''}</p>
          </>}
        </div>
        <div className="card threshold">
          <div className="between"><span className="eyebrow"><SlidersHorizontal size={14} />ACCEPT THRESHOLD</span><b className="mono">{slider.toFixed(2)}</b></div>
          <input type="range" min="0.55" max="0.92" step="0.01" value={slider} onChange={e => setSlider(+e.target.value)} style={{ '--p': (slider - 0.55) / 0.37 * 100 + '%' }} aria-label="Accept threshold" />
          <div className="between mono tiny"><span>0.55 calibrated floor</span><span>0.92 strict</span></div>
          <div className="two">{[['IN FORCE', cal?.inForce.toFixed(2) ?? '—', '#b9a9f5'], ['CALIBRATED', f(cal?.calibrated), '#7dd3fc'], ['GENUINE MIN', f(cal?.genuine), '#6ee7b7'], ['IMPOSTOR MAX', f(cal?.impostor), '#f4c94f']].map(([k, v, c]) => <div className="metric" key={k}><small>{k}</small><b className="mono" style={{ color: c }}>{v}</b></div>)}</div>
          <p>{cal?.calibrated != null ? 'The calibrated threshold is measured from your registered photographs and is in force.' : `No measured calibration yet — it needs at least two registered people with two or more photographs each. Until then the model floor of ${cal?.floor ?? '—'} applies, and your setting governs when it is stricter.`}</p>
          <p>The slider can only make recognition stricter. Once measured data exists, the calibrated threshold governs and can never fall below the model floor.</p>
          <button className="btn wide" disabled={!cal || slider === cal.setting} onClick={() => api('/api/threshold', { method: 'PUT', json: { value: slider } }).then(apply).catch(e => setError(e.message))}>{cal && slider !== cal.setting ? 'Apply threshold' : 'Threshold applied'}</button>
        </div>
      </div>
    </div>
  </>;
}
