import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, Maximize } from 'lucide-react';
import { Header } from './ui';

const SLIDES = [
  ['Introduction', 'OVERVIEW', 'Face recognition is the task of deciding whether two facial images show the same person. Classically it is treated as a pattern-matching problem; mathematically it is a problem about points in a vector space.', 'This project converts every face into a numerical vector of 1024 real components using a pretrained convolutional neural network, then identifies people by measuring the angle and the separation between those vectors. Recognition therefore reduces to two linear-algebraic operations: the cosine similarity and the Euclidean distance.'],
  ['Problem statement', 'CONTEXT', 'Raw pixels change with lighting, pose and expression, so comparing images pixel by pixel cannot identify a person reliably.', 'We need a representation in which photographs of one person are close together and photographs of different people are far apart.'],
  ['Objectives', 'GOALS', 'Represent each face as a vector and compare vectors with cosine similarity and Euclidean distance.', 'Register, recognise, reject unknown faces and keep an auditable history.'],
  ['Existing system', 'BACKGROUND', 'Manual identity checks and ID cards depend on human attention and can be shared or lost.', 'Early automated methods compared pixels or hand-designed features and were sensitive to capture conditions.'],
  ['Proposed system', 'DESIGN', 'A pretrained CNN detects the face and produces a 1024-dimensional embedding in the browser.', 'The server compares it with stored centroid vectors and returns match, verify or unknown.'],
  ['Methodology', 'PROCESS', 'Capture, detect, extract and embed the face.', 'Compare with every registered vector, apply the threshold and record the decision.'],
  ['Mathematical concepts', 'THEORY', 'Vector spaces, basis, dimension, linear combination and linear independence.', 'cos θ = (a · b) / (‖a‖‖b‖) and ‖a − b‖₂ = √Σ(aᵢ − bᵢ)².'],
  ['Technologies used', 'STACK', 'React, Recharts, TensorFlow.js and Human v3 with the FaceRes model.', 'Node.js, Express and SQLite for the backend, image storage and authentication.'],
  ['Applications', 'USE CASES', 'Attendance, access control and organising photo collections.', 'Each use needs consent and a way to delete data.'],
  ['Advantages', 'BENEFITS', 'Contactless, fast, and every decision comes with numbers that can be checked.', 'A new person is added without retraining the network.'],
  ['Limitations', 'CONSTRAINTS', 'Accuracy drops with poor light, occlusion, large pose changes and low resolution. Models can perform unequally across demographic groups.', 'There is no liveness check, so a printed photograph may be accepted. Do not use this demonstration for security.'],
  ['Future scope', 'ROADMAP', 'Liveness detection, calibration on a larger dataset and encrypted vector storage.', 'Approximate nearest-neighbour search for large databases.'],
  ['Conclusion', 'SUMMARY', 'Identity can be treated as a geometric property of a point in ℝ¹⁰²⁴.', 'Linear algebra turns recognition into measuring angles and distances.'],
];
export default function About() {
  const [i, setI] = useState(0), card = useRef();
  const move = d => setI(x => Math.max(0, Math.min(SLIDES.length - 1, x + d)));
  const full = () => document.fullscreenElement ? document.exitFullscreen() : card.current.requestFullscreen();
  useEffect(() => {
    const key = e => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); if (e.key === 'f') full(); };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, []);
  const [title, tag, ...paras] = SLIDES[i], n = String(i + 1).padStart(2, '0');
  return <>
    <Header eyebrow="PROJECT DOCUMENTATION" title="About the project" aside={<span className="pill"><GraduationCap size={14} />B.Tech · Engineering Mathematics</span>}>Face Recognition Using Vector Spaces — an engineering mathematics study of identity as a geometric property.</Header>
    <div className="about">
      <div className="card toc"><small className="mono">CONTENTS</small>{SLIDES.map((s, j) => <button key={s[0]} className={j === i ? 'on' : ''} onClick={() => setI(j)}><i className="mono">{String(j + 1).padStart(2, '0')}</i>{s[0]}</button>)}</div>
      <div className="card slide" ref={card}><strong>{n}</strong><div className="eyebrow">{tag}</div><h2>{title}</h2><hr />
        <div className="slide-body" key={i}><div>{paras.map(p => <p key={p}>{p}</p>)}</div>
          <div className="plot"><small className="mono">VECTORS IN ℝⁿ</small><svg viewBox="0 0 380 170"><path d="M90 15V135H365" stroke="#ffffff30" fill="none" /><path d="M90 135L262 70" stroke="#a78bfa" strokeWidth="2" /><path d="M262 70l-12 0 5 9z" fill="#a78bfa" /><path d="M90 135L318 113" stroke="#38bdf8" strokeWidth="2" /><path d="M321 113l-12-4 1 10z" fill="#38bdf8" /><path d="M128 121q5 7 3 11" stroke="#ccc" fill="none" /><g fill="#aab" fontSize="10"><text x="140" y="126">θ</text><text x="266" y="60">A</text><text x="324" y="104">B</text><text x="72" y="20">x₂</text><text x="350" y="152">x₁</text></g></svg></div></div>
        <div className="nav"><button className="btn" disabled={!i} onClick={() => move(-1)}>Previous</button><button className="btn primary" disabled={i === 12} onClick={() => move(1)}>Next</button><span className="mono">←→ navigate&nbsp;&nbsp; F fullscreen</span><button className="icon-btn" aria-label="Fullscreen" onClick={full}><Maximize size={15} /></button><b className="mono">{n} / 13</b></div>
      </div>
    </div>
    <div className="card cta"><h2>See the mathematics run</h2><p>Register a face, probe the space, and read the metrics that decide the identity.</p><div className="row"><Link to="/recognize" className="btn primary big">Start recognition</Link></div></div>
  </>;
}
