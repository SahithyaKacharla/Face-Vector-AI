import { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus } from 'lucide-react';

export const Header = ({ eyebrow, title, children, aside }) => (
  <header className="head"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{children}</p></div>{aside}</header>
);
export function CameraCapture({ onFile, onClose }) {
  const video = useRef(), [error, setError] = useState(''), [ready, setReady] = useState(false);
  useEffect(() => {
    let stream, closed = false;
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'user', width: 1280 } }).then(s => {
      if (closed) return s.getTracks().forEach(t => t.stop());
      stream = s; video.current.srcObject = s;
    }).catch(() => setError('Camera unavailable. Allow camera access or upload a photograph instead.'));
    if (!navigator.mediaDevices) setError('Camera needs localhost or HTTPS.');
    return () => { closed = true; stream?.getTracks().forEach(t => t.stop()); };
  }, []);
  const shoot = () => {
    const v = video.current, c = document.createElement('canvas');
    c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
    c.toBlob(b => { onFile(new File([b], 'camera.jpg', { type: 'image/jpeg' })); onClose(); }, 'image/jpeg', 0.92);
  };
  return <div className="camera">
    {error ? <div className="error">{error}</div> : <video ref={video} autoPlay playsInline muted onLoadedData={() => setReady(true)} />}
    <div className="row"><button type="button" className="btn primary" disabled={!ready} onClick={shoot}>Capture photograph</button>
      <button type="button" className="btn" onClick={onClose}>Close camera</button></div>
  </div>;
}
export function Picker({ title, hint, multiple, onFiles, className = '' }) {
  const [camera, setCamera] = useState(false);
  return <>
    <label className={'drop ' + className} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); onFiles([...e.dataTransfer.files]); }}>
      <input type="file" hidden multiple={multiple} accept="image/jpeg,image/png,image/webp" onChange={e => { onFiles([...e.target.files]); e.target.value = ''; }} />
      <span className="drop-icon"><ImagePlus size={19} /></span><b>{title}</b><small>{hint}</small>
    </label>
    {camera ? <CameraCapture onFile={f => onFiles([f])} onClose={() => setCamera(false)} />
      : <button type="button" className="btn wide" onClick={() => setCamera(true)}><Camera size={16} />Use camera instead</button>}
  </>;
}
