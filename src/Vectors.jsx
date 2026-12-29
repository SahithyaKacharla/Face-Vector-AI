import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { api } from './lib';
import { Header } from './ui';

const CONCEPTS = [['Scalar', 'α ∈ ℝ', 'A single real number. Every component of a face embedding is a scalar, and the similarity score is itself a scalar in [−1, 1].'], ['Vector', 'v = (v₁, …, vₙ)', 'An ordered list of scalars. One face becomes one vector; the order of components is what makes the representation meaningful.'], ['Vector space', 'V = ℝⁿ', 'The set of all n-tuples of real numbers, closed under addition and scalar multiplication. Every face in the database is a point in this same space, which is why two faces can be compared at all.'], ['Linear combination', 'Σ αᵢvᵢ', 'A weighted sum of vectors. The embedding of a face can be read as a linear combination of the latent basis directions learned by the network.'], ['Linear independence', 'Σ αᵢvᵢ = 0 ⟹ αᵢ = 0', 'A set of vectors is independent when none is a combination of the others. Distinct identities must map to independent directions, or the space collapses and two different people become indistinguishable.'], ['Basis', 'B = {e₁, …, eₙ}', "A maximal linearly independent spanning set. The 1024 coordinate axes of the embedding space form a basis; the model's filters define it, and every face has exactly one coordinate representation in it."], ['Dimension', 'dim(ℝⁿ) = n', 'The number of vectors in any basis. Here n = 1024, so each face is described by 1024 independent numbers — far more than the 2 or 3 dimensions of geometric intuition.'], ['Vector operations', 'u + v, αv, u · v, ‖v‖', 'Addition, scaling, the inner product and the norm are the only operations recognition needs. Cosine similarity is built from the dot product and two norms; Euclidean distance from subtraction and a norm.']];
const TITLE = ({ k, children }) => <h2 className="vh"><i className="mono">{k}</i>{children}</h2>;
const Formula = ({ label, children }) => <div className="formula mono"><small>{label}</small>{children}</div>;
const go = id => document.getElementById(id).scrollIntoView({ behavior: 'smooth' });

function Compare() {
  const [people, setPeople] = useState(), [a, setA] = useState(''), [b, setB] = useState('');
  useEffect(() => { api('/api/people').then(setPeople).catch(() => setPeople([])); }, []);
  if (!people) return <div className="spinner" />;
  if (people.length < 2) return <div className="empty">At least two registered faces are needed for a pairwise comparison. Register more faces to use this module.</div>;
  const A = people.find(p => p.id == a), B = people.find(p => p.id == b);
  let out;
  if (A && B) {
    const x = A.vector, y = B.vector, sum = f => x.reduce((s, v, i) => s + f(v, y[i]), 0);
    const dot = sum((p, q) => p * q), na = Math.sqrt(sum(p => p * p)), nb = Math.sqrt(sum((p, q) => q * q)), cos = Math.min(1, dot / (na * nb)), l2 = Math.sqrt(sum((p, q) => (p - q) ** 2));
    out = <>
      <div className="five">{[['A · B', dot], ['‖A‖', na], ['‖B‖', nb], ['COS θ', cos], ['‖A − B‖₂', l2]].map(([k, v]) => <div className="metric" key={k}><small>{k}</small><b className="mono">{v.toFixed(4)}</b></div>)}</div>
      <p className="muted">θ = {(Math.acos(cos) * 180 / Math.PI).toFixed(2)}°. Component differences Aᵢ − Bᵢ for the first 64 of 1024 dimensions:</p>
      <ResponsiveContainer height={180}><BarChart data={x.slice(0, 64).map((v, i) => ({ i: i + 1, diff: +(v - y[i]).toFixed(4) }))}><XAxis dataKey="i" /><YAxis /><Tooltip contentStyle={{ background: '#111525' }} /><Bar dataKey="diff" fill="#8d51f6" /></BarChart></ResponsiveContainer>
      <table className="mono"><thead><tr><th>i</th><th>Aᵢ</th><th>Bᵢ</th><th>Aᵢ − Bᵢ</th><th>(Aᵢ − Bᵢ)²</th></tr></thead><tbody>{x.slice(0, 10).map((v, i) => <tr key={i}><td>{i + 1}</td><td>{v.toFixed(4)}</td><td>{y[i].toFixed(4)}</td><td>{(v - y[i]).toFixed(4)}</td><td>{((v - y[i]) ** 2).toFixed(6)}</td></tr>)}</tbody></table>
    </>;
  }
  return <><div className="two">{[['Person A', a, setA], ['Person B', b, setB]].map(([l, v, set]) => <label key={l}>{l}<select value={v} onChange={e => set(e.target.value)}><option value="">Select a registered person</option>{people.map(p => <option key={p.id} value={p.id}>{p.name} · {p.uid}</option>)}</select></label>)}</div>{out}</>;
}
export default function Vectors() {
  const A = [0.25, 0.45, 0.67, 0.81, 0.32], B = [0.27, 0.43, 0.69, 0.79, 0.35];
  return <>
    <Header eyebrow="ENGINEERING MATHEMATICS" title="Vector space analysis">The recognition pipeline is a nearest-neighbour search in a 1024-dimensional real vector space. This page makes every step of that computation explicit and verifiable.</Header>
    <div className="tabs">{['A · REPRESENTATION', 'B · EUCLIDEAN', 'C · COSINE', 'D · COMPARE', 'E · CONCEPTS'].map(t => <button className="mono" key={t} onClick={() => go('s' + t[0])}>{t}</button>)}</div>
    <section className="card vs" id="sA"><TITLE k="A">Vector representation</TITLE><div className="repr">
      <div><p>A face image is a grid of pixel intensities, but pixels are a poor identity signal: they change with lighting, pose and expression. A convolutional network instead maps the face to a point in a high-dimensional real vector space, where distance carries meaning.</p>
        <p>Formally, the encoder is a function <code>f : ℝ^(H×W×3) → ℝ^n</code> that returns a vector of <code>n = 1024</code> real components. Each component is a coordinate along one latent direction learned during training. Two photographs of the same person land close together; different people land far apart.</p>
        <Formula label="EMBEDDING">f(face) = v = (v₁, v₂, …, vₙ) ∈ ℝⁿ, n = 1024</Formula></div>
      <div className="stack small"><div className="person-v mono"><small>PERSON A</small>[ {A.join(', ')} ]</div><div className="person-v b mono"><small>PERSON B</small>[ {B.join(', ')} ]</div>
        <div className="note">These five-component vectors are simplified illustrative values used to make the arithmetic readable. They are not model embeddings. The real vectors used by this application are 1024-dimensional and are read directly from the database.</div></div></div></section>
    <div className="pair">
      <section className="card vs" id="sB"><TITLE k="B">Euclidean distance</TITLE><p className="muted">The straight-line separation between two points in the embedding space.</p>
        <Formula label="L2 NORM OF THE DIFFERENCE">d(A,B) = √( Σᵢ (Aᵢ − Bᵢ)² )</Formula>
        <table className="mono"><thead><tr><th>i</th><th>Aᵢ</th><th>Bᵢ</th><th>Aᵢ − Bᵢ</th><th>(Aᵢ − Bᵢ)²</th></tr></thead><tbody>{A.map((v, i) => <tr key={i}><td>{i + 1}</td><td>{v}</td><td>{B[i]}</td><td>{(v - B[i]).toFixed(2)}</td><td>{((v - B[i]) ** 2).toFixed(4)}</td></tr>)}</tbody></table>
        <div className="mono calc"><p>Σ (Aᵢ − Bᵢ)² = 0.0025</p><p><b>d(A,B) = √0.0025 = <span className="cblue">0.0500</span></b></p></div>
        <p className="muted">Because the difference vector is short, the two embeddings sit close together: the L2 distance is small. A distance near zero means the two vectors are almost identical in every component.</p></section>
      <section className="card vs" id="sC"><TITLE k="C">Cosine similarity</TITLE><p className="muted">The cosine of the angle between two vectors — magnitude-independent.</p>
        <Formula label="NORMALISED DOT PRODUCT">cos(A,B) = (A · B) / (‖A‖ · ‖B‖)</Formula>
        <div className="mono calc"><p>A · B = Σ AᵢBᵢ = 0.0675 + 0.1935 + 0.4623 + 0.6399 + 0.1120 = <span>1.4752</span></p><p>‖A‖ = √(Σ Aᵢ²) = <span>1.2134</span></p><p>‖B‖ = √(Σ Bᵢ²) = <span>1.2168</span></p><p><b>cos(A,B) = 1.4752 / (1.2134 × 1.2168) = <span className="cgreen">0.9992</span></b></p><p>θ = cos⁻¹(0.9992) = <span className="cblue">2.35°</span></p></div>
        <div className="gradbar" />
        <div className="three">{[['cos ≈ 1', 'same direction', 'cgreen'], ['cos ≈ 0', 'orthogonal', 'cblue'], ['cos ≈ −1', 'opposite', 'cred']].map(([a, b, c]) => <div className="metric" key={a}><b className={'mono ' + c}>{a}</b><small>{b}</small></div>)}</div>
        <p className="muted">An angle of 2.4° means the vectors point in almost the same direction: the two faces share nearly identical feature proportions, even if their magnitudes differ slightly.</p></section>
    </div>
    <section className="card vs" id="sD"><TITLE k="D">Interactive vector comparison</TITLE><p className="muted">Select two registered people and the application reads their stored 1024-dimensional vectors and evaluates the metrics on the real numbers — nothing here is simulated.</p><Compare /></section>
    <section className="card vs" id="sE"><TITLE k="E">Linear algebra concepts</TITLE><p className="muted">Face recognition is a linear-algebraic construction. Each concept below is not decoration — it is the reason the comparison is valid.</p>
      <div className="concepts">{CONCEPTS.map(([t, f, d]) => <div key={t}><div className="between"><h3>{t}</h3><span className="mono">{f}</span></div><p>{d}</p></div>)}</div></section>
  </>;
}
