import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { api, when } from './lib';
import { Header } from './ui';
import { VERDICT } from './Recognize';

const who = a => a.status === 'match' ? a.name : a.status === 'verify' ? 'Candidate: ' + a.name : 'Unknown person';
export default function HistoryPage() {
  const [list, setList] = useState(), [error, setError] = useState(''), [q, setQ] = useState(''), [status, setStatus] = useState('all'), [sort, setSort] = useState('new'), [open, setOpen] = useState();
  useEffect(() => { api('/api/attempts').then(setList).catch(e => setError(e.message)); }, []);
  const rows = (list ?? []).filter(a => (status === 'all' || a.status === status) && `${a.name} ${a.uid} ${a.ref}`.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => sort === 'new' ? b.created - a.created : sort === 'old' ? a.created - b.created : b.cos - a.cos);
  return <>
    <Header eyebrow="AUDIT TRAIL" title="Recognition history">Each attempt is stored with the metrics that produced its verdict, so any decision can be re-examined mathematically.</Header>
    <div className="filters">
      <label><Search size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by name, ID or attempt reference" /></label>
      <select value={status} onChange={e => setStatus(e.target.value)} aria-label="Outcome"><option value="all">All outcomes</option><option value="match">Matches</option><option value="verify">Verify</option><option value="unknown">Unknown</option></select>
      <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort"><option value="new">Newest first</option><option value="old">Oldest first</option><option value="cos">Highest cos θ</option></select>
    </div>
    {error && <div className="error">{error}</div>}
    <div className="card table">
      <div className="tr th mono"><span>DATE & TIME</span><span>RECOGNISED PERSON</span><span>STATUS</span><span>COS Θ</span><span>‖A − B‖₂</span><span /></div>
      {!list ? !error && <div className="spinner" /> : !rows.length ? <div className="empty">{list.length ? 'No attempts match these filters.' : 'No recognition attempts yet.'}</div> : rows.map(a => <div className="tr" key={a.id}>
        <span className="mono dim">{when(a.created)}</span><span className="person"><img src={'/images/' + a.image} alt="" /><span>{who(a)}<small className="mono">{a.ref}</small></span></span>
        <span><em className={'badge ' + a.status}>{VERDICT[a.status]}</em></span><span className="mono">{a.cos.toFixed(4)}</span><span className="mono dim">{a.l2.toFixed(4)}</span>
        <button className="link" onClick={() => setOpen(a)}>Details</button></div>)}
    </div>
    {open && <div className="modal" onClick={() => setOpen()}><div className="card" onClick={e => e.stopPropagation()}>
      <button className="icon-btn" aria-label="Close" onClick={() => setOpen()}><X size={16} /></button>
      <img src={'/images/' + open.image} alt="Probe" /><h2>{who(open)}</h2>
      <dl>{[['Reference', open.ref], ['Date & time', when(open.created)], ['ID', open.uid ?? '—'], ['Status', VERDICT[open.status]], ['cos θ', open.cos.toFixed(4)], ['‖A − B‖₂', open.l2.toFixed(4)], ['Angle θ', (Math.acos(open.cos) * 180 / Math.PI).toFixed(2) + '°'], ['Threshold', open.threshold.toFixed(2)]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd className="mono">{v}</dd></div>)}</dl>
    </div></div>}
  </>;
}
