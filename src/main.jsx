import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, NavLink, Route, Routes, useLocation, Navigate } from 'react-router-dom';
import { House, LayoutDashboard, UserPlus, ScanFace, Sigma, History, BookOpen, Menu } from 'lucide-react';
import '@fontsource/inter/400.css'; import '@fontsource/inter/500.css'; import '@fontsource/inter/600.css';
import '@fontsource/sora/400.css'; import '@fontsource/sora/600.css'; import '@fontsource/sora/700.css';
import '@fontsource/jetbrains-mono/400.css'; import '@fontsource/jetbrains-mono/600.css';
import './styles.css';
import { api } from './lib';
import Home from './Home'; import Dashboard from './Dashboard'; import Register from './Register';
import Recognize from './Recognize'; import Vectors from './Vectors'; import HistoryPage from './History'; import About from './About';

const NAV = [['/', 'Home', House], ['/dashboard', 'Dashboard', LayoutDashboard], ['/register', 'Register Face', UserPlus], ['/recognize', 'Face Recognition', ScanFace], ['/vectors', 'Vector Analysis', Sigma], ['/history', 'Recognition History', History], ['/about', 'About Project', BookOpen]];
const BARS = [15, 25, 18, 32, 23, 36, 27, 18, 30, 24, 37, 20];
const Logo = () => <NavLink to="/" className="logo"><span><ScanFace size={24} /></span><div><b>VECTORFACE</b><small>LINEAR ALGEBRA LAB</small></div></NavLink>;

function Shell() {
  const [open, setOpen] = useState(false), { pathname } = useLocation();
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);
  return <>
    <div className="topbar"><Logo /><button className="icon-btn" aria-label="Menu" onClick={() => setOpen(!open)}><Menu /></button></div>
    <aside className={open ? 'open' : ''}>
      <Logo /><hr />
      <nav>{NAV.map(([to, label, Icon]) => <NavLink key={to} to={to} end><Icon size={17} />{label}</NavLink>)}</nav>
      <div className="space"><div className="eyebrow">EMBEDDING SPACE</div><p>faces → vectors in ℝ<sup>1024</sup></p>
        <div className="bars">{BARS.map((h, i) => <i key={i} style={{ height: h, animationDelay: i * 0.12 + 's' }} />)}</div></div>
    </aside>
    <main key={pathname}><Routes>
      <Route path="/" element={<Home />} /><Route path="/dashboard" element={<Dashboard />} /><Route path="/register" element={<Register />} />
      <Route path="/recognize" element={<Recognize />} /><Route path="/vectors" element={<Vectors />} /><Route path="/history" element={<HistoryPage />} />
      <Route path="/about" element={<About />} /><Route path="*" element={<Navigate to="/" />} />
    </Routes></main>
  </>;
}
function Auth({ setup, done }) {
  const [error, setError] = useState('');
  const submit = async e => {
    e.preventDefault();
    try { await api('/api/auth/' + (setup ? 'setup' : 'login'), { method: 'POST', json: Object.fromEntries(new FormData(e.target)) }); done(); }
    catch (x) { setError(x.message); }
  };
  return <form className="card auth" onSubmit={submit}>
    <Logo /><h2>{setup ? 'Create the administrator account' : 'Sign in'}</h2>
    <label>Username<input name="username" required autoComplete="username" /></label>
    <label>Password<input name="password" type="password" required minLength={setup ? 8 : 1} autoComplete={setup ? 'new-password' : 'current-password'} /></label>
    {error && <div className="error">{error}</div>}
    <button className="btn primary wide">{setup ? 'Create account' : 'Sign in'}</button>
  </form>;
}
function App() {
  const [me, setMe] = useState(), [error, setError] = useState('');
  const load = () => api('/api/auth/me').then(setMe).catch(e => setError(e.message));
  useEffect(() => {
    if (location.pathname === '/logout') api('/api/auth/logout', { method: 'POST' }).then(() => location.assign('/'));
    else load();
  }, []);
  if (error) return <div className="error auth">{error}</div>;
  if (!me) return <div className="spinner" />;
  return <BrowserRouter>{me.user ? <Shell /> : <Auth setup={me.needsSetup} done={load} />}</BrowserRouter>;
}
createRoot(document.getElementById('root')).render(<App />);
