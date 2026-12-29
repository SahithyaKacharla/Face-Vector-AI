import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, Sigma } from 'lucide-react';

const STEPS = [['Capture', 'A face photograph is uploaded or captured from the camera and normalised to a fixed resolution.'], ['Detect', 'A pretrained CNN detector localises the face region and returns its bounding box and confidence.'], ['Extract', 'The aligned face passes through a recognition network that activates on identity-specific features.'], ['Embed', "The final fully-connected layer yields a 1024-dimensional vector — the face's coordinates in ℝ¹⁰²⁴."], ['Compare', 'Cosine similarity and Euclidean distance measure the angle and the separation between two vectors.'], ['Decide', 'The nearest registered vector above the calibrated threshold is returned as the identity.']];
const FEATURES = [['Face Registration', 'Store a name, unique ID and the extracted embedding after consent — with duplicate-ID protection.'], ['Live Recognition', 'Upload or capture a probe image and match it against every registered vector in the database.'], ['Cosine Similarity', 'The angle between two vectors, invariant to magnitude — the standard metric for embeddings.'], ['Euclidean Distance', 'The L₂ norm of the difference vector, showing absolute separation in the embedding space.'], ['Vector Analysis', 'Pick any two registered faces and inspect dot products, norms and component-wise differences.'], ['Recognition History', 'Every attempt is logged with its metrics, searchable and filterable, with full detail on demand.']];
const MATHS = [['Vector space ℝⁿ', 'Each face is a point in a 1024-dimensional real vector space.'], ['Basis & dimension', "The network's latent directions form the basis; the embedding's length is the dimension."], ['Dot product', 'a · b = Σ aᵢbᵢ projects one vector onto another.'], ['Cosine similarity', 'cos θ = (a · b) / (‖a‖‖b‖) ∈ [−1, 1].'], ['Euclidean norm', '‖a − b‖₂ = √Σ(aᵢ − bᵢ)² measures geometric separation.'], ['Linear independence', 'Distinct identities must map to independent directions, or they collapse.']];
const STACK = ['React · interface', 'SQLite · database & API', 'TF.js · pretrained model', 'Human v3 · face detection', 'FaceRes · 1024-D embeddings', 'Recharts · visualisation'];

function Mesh() {
  const rows = [[[260, 90]], [[211, 104], [309, 104]], [[190, 139], [260, 139], [330, 139]], [[218, 153], [302, 153]], [[239, 160], [281, 160]], [[204, 181], [316, 181]], [[232, 195], [260, 202], [288, 195]], [[190, 209], [218, 216], [302, 216], [330, 209]], [[239, 230], [281, 230]], [[260, 244]], [[260, 272]], [[232, 293], [288, 293]]];
  const lines = 'M211 104L260 90L309 104L330 139L302 153L260 139L218 153L190 139L211 104M260 139L239 160L204 181L232 195L260 202L288 195L316 181L281 160L260 139M190 209L218 216L239 230L260 244L281 230L302 216L330 209M239 230L260 202L281 230M232 293L260 272L288 293';
  return <svg viewBox="0 0 520 350" className="mesh">
    <path className="grid" d={[...Array(9)].map((_, i) => `M${85 + i * 44} 0V350`).join('') + [...Array(8)].map((_, i) => `M85 ${43 + i * 44}H435`).join('')} />
    <ellipse cx="260" cy="175" rx="95" ry="122" className="oval" />
    <rect x="169" y="63" width="182" height="224" rx="20" className="box" />
    <path d={lines} className="wire" />
    {rows.flat().map(([x, y], i) => <circle key={i} cx={x} cy={y} r={x === 260 && y === 139 ? 5 : 3.2} className={x === 260 && y === 139 ? 'hot' : 'pt'} />)}
  </svg>;
}
export default function Home() {
  return <div className="home">
    <section className="hero card">
      <div>
        <span className="pill"><Sparkles size={13} />ENGINEERING MATHEMATICS · PROJECT EXHIBITION</span>
        <h1>FACE<br />RECOGNITION<br /><em>USING VECTOR<br />SPACES</em></h1>
        <p>Transforming human facial features into mathematical vectors using linear algebra and artificial intelligence.</p>
        <div className="row"><Link to="/recognize" className="btn primary big">Start Recognition <ArrowRight size={15} /></Link><Link to="/vectors" className="btn big"><Sigma size={15} />Explore Vector Analysis</Link></div>
        <div className="facts">{[['EMBEDDING', '1024-D'], ['METRIC', 'cos θ'], ['DISTANCE', 'L₂']].map(([k, v]) => <div key={k}><small>{k}</small><b>{v}</b></div>)}</div>
      </div>
      <div className="demo">
        <span className="tag">det → basis</span>
        <div className="between mono"><span>FACE_EMBEDDING</span><span className="live">LIVE</span></div>
        <Mesh />
        <div className="vec mono"><small>V ∈ ℝ¹⁰²⁴</small>[ 0.1842, −0.0715, 0.3390, 0.1128, −0.2264, 0.4081, … ]</div>
        <div className="two"><div className="metric green"><small>COS θ</small><b>0.9412</b></div><div className="metric blue"><small>‖A − B‖</small><b>0.3816</b></div></div>
      </div>
    </section>
    <div className="eyebrow">METHODOLOGY</div><h2>How the system works</h2>
    <p className="muted">Six deterministic stages turn pixels into geometry. Nothing about the result is guessed — every number you see is computed from the stored embedding.</p>
    <div className="grid3">{STEPS.map(([t, d], i) => <div className="card pad" key={t}><span className="num">0{i + 1}</span><h3>{t}</h3><p>{d}</p></div>)}</div>
    <div className="eyebrow">CAPABILITIES</div><h2>Main features</h2>
    <p className="muted">A complete pipeline: enrol a face, probe it, measure it, and audit every decision.</p>
    <div className="grid3">{FEATURES.map(([t, d]) => <div className="card pad" key={t}><h3>{t}</h3><p>{d}</p></div>)}</div>
    <div className="eyebrow">LINEAR ALGEBRA</div><h2>The mathematics used</h2>
    <p className="muted">Face recognition is a nearest-neighbour problem in a high-dimensional vector space.</p>
    <div className="chips">{STACK.map(s => <span className="pill" key={s}>{s}</span>)}</div>
    <p className="muted">Embeddings are computed in the browser by a pretrained convolutional network (TensorFlow.js). Similarity, distance and norms are evaluated numerically on the real stored vectors.</p>
    <div className="grid3">{MATHS.map(([t, d]) => <div className="card pad" key={t}><h3>{t}</h3><p>{d}</p></div>)}</div>
    <div className="card cta"><h2>Every face is a point. Recognition is simply the nearest point.</h2><p>Register a face to create its vector, then probe the space with a new photograph and watch the metrics decide.</p>
      <div className="row"><Link to="/register" className="btn primary big">Register a Face</Link><Link to="/dashboard" className="btn big">View Dashboard</Link></div></div>
  </div>;
}
