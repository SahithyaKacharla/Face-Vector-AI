import { useEffect, useState } from 'react';
import { Users, ScanLine, CircleCheck, UserX } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Tooltip } from 'recharts';
import { api } from './lib';
import { Header } from './ui';

export default function Dashboard() {
  const [d, setD] = useState(), [error, setError] = useState('');
  useEffect(() => { Promise.all([api('/api/people'), api('/api/attempts')]).then(([people, attempts]) => setD({ people, attempts })).catch(e => setError(e.message)); }, []);
  const a = d?.attempts ?? [], count = s => a.filter(x => x.status === s).length;
  const stats = [['REGISTERED PEOPLE', d?.people.length, 'Vectors stored in the space', Users, '#a78bfa'], ['RECOGNITION ATTEMPTS', a.length, 'Probe comparisons logged', ScanLine, '#38bdf8'], ['SUCCESSFUL MATCHES', count('match'), 'cos θ ≥ threshold', CircleCheck, '#34d399'], ['UNKNOWN FACES', count('unknown'), 'No vector crossed the threshold', UserX, '#fb7185']];
  const pie = [['Successful matches', count('match'), '#25d080'], ['Verification required', count('verify'), '#f4c434'], ['Unknown faces', count('unknown'), '#e75555']];
  const days = [...Array(7)].map((_, i) => {
    const day = new Date(); day.setDate(day.getDate() - 6 + i);
    const list = a.filter(x => new Date(x.created).toDateString() === day.toDateString());
    return { day: day.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), attempts: list.length, matches: list.filter(x => x.status === 'match').length };
  });
  return <>
    <Header eyebrow="ANALYTICS" title="Dashboard">Every figure below is aggregated from stored records — registrations, attempts and outcomes in the vector space.</Header>
    {error && <div className="error">{error}</div>}
    {!d ? !error && <div className="spinner" /> : <>
      <div className="stats">{stats.map(([label, value, sub, Icon, color]) => <div className="card stat" key={label}>
        <small className="mono">{label}</small><span style={{ color, background: color + '22' }}><Icon size={17} /></span><b>{value}</b><p>{sub}</p></div>)}</div>
      <div className="charts">
        <div className="card chart"><small className="mono">RECOGNITION OUTCOMES</small>
          {a.length ? <ResponsiveContainer height={215}><PieChart><Pie data={pie.map(([name, value]) => ({ name, value }))} dataKey="value" innerRadius={58} outerRadius={86} paddingAngle={3} stroke="none">{pie.map(p => <Cell key={p[0]} fill={p[2]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer> : <div className="empty">No recognition attempts yet.</div>}
          <div className="legend">{pie.map(([n, v, c]) => <span key={n}><i style={{ background: c }} />{n} · {v}</span>)}</div></div>
        <div className="card chart"><small className="mono">ATTEMPTS · LAST 7 DAYS</small>
          <ResponsiveContainer height={235}><BarChart data={days} margin={{ left: -28, top: 16 }}><CartesianGrid stroke="#ffffff10" vertical={false} /><XAxis dataKey="day" tickLine={false} axisLine={false} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} /><Tooltip cursor={{ fill: '#ffffff08' }} contentStyle={{ background: '#111525', border: '1px solid #ffffff20' }} /><Bar dataKey="attempts" fill="#8d51f6" radius={[6, 6, 0, 0]} maxBarSize={26} /><Bar dataKey="matches" fill="#31b8f6" radius={[6, 6, 0, 0]} maxBarSize={26} /></BarChart></ResponsiveContainer>
          <div className="legend"><span><i style={{ background: '#8d51f6' }} />attempts</span><span><i style={{ background: '#31b8f6' }} />matches</span></div></div>
      </div></>}
  </>;
}
