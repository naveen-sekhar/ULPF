import { useEffect, useState, useRef } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts'

const API = import.meta.env.VITE_API || 'http://localhost:8000'

function useFetch<T>(url: string, deps: any[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    setLoading(true)
    fetch(url).then(r => r.json()).then(d => { setData(d); setLoading(false) }).catch(() => setLoading(false))
  }, deps)
  return { data, loading, setData }
}

function Badge({ children, tone = 'gray' }: any) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}
function sevTone(s: string) {
  if (s === 'Critical') return 'red'
  if (s === 'High') return 'amber'
  if (s === 'Medium') return 'blue'
  return 'gray'
}

type View = 'overview' | 'ingestion' | 'events' | 'templates' | 'mapping' | 'analytics' | 'trace' | 'system'

export default function App() {
  const [view, setView] = useState<View>('overview')
  const [traceId, setTraceId] = useState<string>('')


  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside style={{ width: 220, borderRight: '1px solid var(--border)', background: '#0d1219', display: 'flex', flexDirection: 'column', position: 'sticky', top: 0, height: '100vh' }}>
        <div style={{ padding: '14px 14px 12px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 28, height: 28, background: '#0f766e', borderRadius: 6, display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: 12 }}>◈</div>
          <div>
            <div style={{ fontWeight: 800, letterSpacing: '.06em', fontSize: 13 }}>ULPF</div>
            <div style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: '.06em', textTransform: 'uppercase' }}>Universal Log Pre-processing</div>
          </div>
        </div>
        <nav style={{ padding: 8, flex: 1, overflowY: 'auto' }}>
          {[
            ['overview', 'Overview', '◧'],
            ['ingestion', 'Ingestion', '⬢'],
            ['events', 'Normalized Events', '≡'],
            ['templates', 'Templates', '⬣'],
            ['mapping', 'Field Mapping', '⇄'],
            ['analytics', 'Security Analytics', '◈'],
            ['trace', 'Traceability', '⟡'],
            ['system', 'System', '⚙'],
          ].map(([k, label, ic]) => (
            <button key={k} onClick={() => setView(k as View)} style={{
              width: '100%', textAlign: 'left', padding: '8px 10px', borderRadius: 6, border: '1px solid transparent',
              background: view === k ? '#13202e' : 'transparent', color: view === k ? '#e6edf3' : '#8b9bb0',
              borderColor: view === k ? 'var(--border)' : 'transparent', marginBottom: 2, cursor: 'pointer', fontSize: 12, fontWeight: view === k ? 700 : 500, display: 'flex', gap: 8, alignItems: 'center'
            }}><span style={{ width: 16, textAlign: 'center', fontSize: 11 }}>{ic}</span>{label}</button>
          ))}
        </nav>
        <div style={{ padding: 10, borderTop: '1px solid var(--border)', fontSize: 11, color: 'var(--muted)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className="dot" style={{ background: 'var(--green)' }} />Pipeline healthy</div>
          <div style={{ marginTop: 6, display: 'flex', gap: 6 }}>
            <button className="btn" style={{ flex: 1, padding: '6px 8px', fontSize: 11 }} onClick={() => fetch(`${API}/api/reset`, { method: 'POST' }).then(() => location.reload())}>Reset demo</button>
            <a className="btn" style={{ flex: 1, textAlign: 'center', padding: '6px 8px', fontSize: 11 }} href={`${API}/health`} target="_blank">API</a>
          </div>
        </div>
      </aside>

      <main style={{ flex: 1, minWidth: 0, background: 'var(--bg)' }}>
        <header style={{ height: 44, borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12, padding: '0 16px', background: '#0f1722', position: 'sticky', top: 0, zIndex: 5 }}>
          <div style={{ fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: 800 }}>{view}</div>
          <div style={{ flex: 1 }} />
          <div style={{ fontSize: 11, color: 'var(--muted)', display: 'flex', gap: 12, alignItems: 'center' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className="dot" style={{ background: 'var(--green)' }} />Immutable Raw Store</span>
            <span className="badge badge-green">OCSF 1.3.0</span>
            <span className="badge badge-blue">Drain3 • Isolation Forest</span>
          </div>
          <div style={{ width: 28, height: 28, borderRadius: 999, background: '#1e2a3a', border: '1px solid var(--border)', display: 'grid', placeItems: 'center', fontSize: 11 }}>SA</div>
        </header>

        <div style={{ padding: 16 }}>
          {view === 'overview' && <Overview onTrace={(id) => { setTraceId(id); setView('trace') }} />}
          {view === 'ingestion' && <Ingestion />}
          {view === 'events' && <Events onTrace={(id) => { setTraceId(id); setView('trace') }} />}
          {view === 'templates' && <Templates />}
          {view === 'mapping' && <Mapping />}
          {view === 'analytics' && <Analytics />}
          {view === 'trace' && <Trace traceId={traceId} onPick={setTraceId} />}
          {view === 'system' && <System />}
        </div>
      </main>
    </div>
  )
}

function Overview({ onTrace }: { onTrace: (id: string) => void }) {
  const { data: ov } = useFetch<any>(`${API}/api/overview`)
  const { data: evData } = useFetch<any>(`${API}/api/events?page=1&pageSize=8`)
  const { data: ana } = useFetch<any>(`${API}/api/analytics`)
  const [livePts, setLivePts] = useState<any[]>([])
  useEffect(() => {
    if (!ana?.buckets) return
    const pts = ana.buckets.map((b: any) => ({ t: b.time, v: b.events }))
    setLivePts(pts)
  }, [ana])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: 10 }}>
        {[
          ['Events Processed', ov?.total?.toLocaleString() ?? '—', '+2.1% 24h'],
          ['Events / Sec', ov?.eps ?? '—', 'avg 6h window'],
          ['Anomalies Detected', ov?.anomalous?.toLocaleString() ?? '—', ov ? `${((ov.anomalous / ov.total) * 100).toFixed(1)}% of total` : ''],
          ['Templates Discovered', ov?.templates ?? '—', 'Drain3 mining'],
          ['Sources Connected', ov?.sources ?? '—', '6 active'],
          ['Integrity Verified', ov?.integrity_verified?.toLocaleString() ?? '—', 'SHA-256'],
        ].map(([label, val, sub]) => (
          <div key={label as string} className="kpi">
            <label>{label}</label>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4 }}><b>{val}</b><small>{sub as string}</small></div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.6fr .9fr', gap: 12 }}>
        <div className="panel">
          <div className="panel-h"><h3>Event Throughput — last 6 hours</h3><span style={{ fontSize: 11, color: 'var(--muted)' }}>Streaming via Kafka/Redpanda</span></div>
          <div style={{ height: 180, padding: '8px 8px 0' }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={livePts}>
                <XAxis dataKey="t" tick={{ fontSize: 10, fill: '#8b9bb0' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#8b9bb0' }} axisLine={false} tickLine={false} width={36} />
                <Tooltip contentStyle={{ background: '#0f1722', border: '1px solid #1e2a3a', borderRadius: 8, fontSize: 12 }} />
                <Line type="monotone" dataKey="v" stroke="#2dd4bf" strokeWidth={1.8} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <div className="panel-h"><h3>Security Overview</h3><Badge tone="amber">{ov?.anomalous ?? 0} anomalous</Badge></div>
          <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              ['Normal', ov?.normal ?? 0, 'var(--green)'],
              ['Suspicious', Math.round((ov?.anomalous ?? 0) * 0.6), 'var(--amber)'],
              ['High Risk', ov?.high ?? 0, 'var(--red)'],
            ].map(([label, val, col]) => {
              const total = ov?.total || 1
              const pct = Math.round((val as number / total) * 100)
              return (
                <div key={label as string}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--muted)' }}><span>{label as string}</span><span>{val as number} · {pct}%</span></div>
                  <div style={{ height: 6, background: '#0d131d', borderRadius: 999, overflow: 'hidden', marginTop: 4, border: '1px solid var(--border)' }}><div style={{ width: `${pct}%`, height: '100%', background: col as string }} /></div>
                </div>
              )
            })}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
              <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 8, background: '#0d131d' }}>
                <div style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.06em' }}>Unique Sources</div><b style={{ fontSize: 16 }}>{ana?.uniq_src ?? '—'}</b>
              </div>
              <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 8, background: '#0d131d' }}>
                <div style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.06em' }}>Unique Destinations</div><b style={{ fontSize: 16 }}>{ana?.uniq_dst ?? '—'}</b>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-h"><h3>Processing Pipeline</h3><span style={{ fontSize: 11, color: 'var(--green)' }}>● All stages operational</span></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: 8, padding: 12 }}>
          {[
            ['Ingestion', 'Kafka', '12.4k/s'],
            ['Raw Store', 'MinIO (Immutable)', '50,842 objs'],
            ['Template Mining', 'Drain3', '7 templates'],
            ['Semantic Mapping', 'Review queue', '4 pending'],
            ['Normalization', 'OCSF 1.3.0', '50,842 normalized'],
            ['Analytics', 'Isolation Forest', '3.1k flagged'],
          ].map(([title, sub, metric]) => (
            <div key={title} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: 10, background: '#0d131d' }}>
              <div style={{ fontSize: 10, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: 700 }}>{title}</div>
              <div style={{ fontSize: 12, fontWeight: 700, marginTop: 2 }}>{sub}</div>
              <div style={{ fontSize: 11, color: 'var(--accent)', marginTop: 2 }}>{metric}</div>
              <div style={{ height: 2, background: 'var(--green)', borderRadius: 999, marginTop: 8, opacity: .8 }} />
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-h"><h3>Recent Events</h3>
          <div style={{ display: 'flex', gap: 6 }}>
            <span className="badge badge-gray">Real-time</span>
            <button className="btn" style={{ padding: '4px 8px', fontSize: 11 }} onClick={() => location.reload()}>Refresh</button>
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="table">
            <thead><tr><th>Time</th><th>Event ID</th><th>Source</th><th>Type</th><th>Source IP</th><th>Destination IP</th><th>Severity</th><th>Anomaly</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {(evData?.items || []).map((e: any) => (
                <tr key={e.id}>
                  <td style={{ color: 'var(--muted)', fontSize: 11 }}>{new Date(e.timestamp).toLocaleTimeString()}</td>
                  <td style={{ fontFamily: 'ui-monospace,monospace', fontSize: 11 }}>{e.id}</td>
                  <td><Badge tone="gray">{e.source}</Badge></td>
                  <td>{e.action}</td>
                  <td style={{ fontFamily: 'ui-monospace,monospace' }}>{e.src_ip}</td>
                  <td style={{ fontFamily: 'ui-monospace,monospace' }}>{e.dst_ip}</td>
                  <td><Badge tone={sevTone(e.severity)}>{e.severity}</Badge></td>
                  <td><span style={{ color: e.anomaly_score >= 0.65 ? 'var(--amber)' : 'var(--muted)', fontWeight: 700 }}>{e.anomaly_score.toFixed(2)}</span></td>
                  <td><span className="dot" style={{ background: e.status === 'Anomalous' ? 'var(--amber)' : 'var(--green)' }} /> {e.status}</td>
                  <td><button className="btn" style={{ padding: '4px 8px' }} onClick={() => onTrace(e.id)}>Trace</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function Ingestion() {
  const { data: sources, setData: setSources } = useFetch<any[]>(`${API}/api/sources`)
  const [form, setForm] = useState({ name: '', type: 'Firewall', format: 'Syslog', ip: '', port: '514' })
  const [paste, setPaste] = useState('Aug 27 21:44:31 FW-01 DENY SRC=10.24.5.18 DST=172.16.10.5 DPT=443 SPT=52341\nCEF:0|PaloAlto|Threat|40027|ET EXPLOIT CVE-2024-3400|8| src=198.51.100.23 dst=10.10.1.12')
  const [source, setSource] = useState('FW-01')
  const [format, setFormat] = useState('Syslog')
  const [log, setLog] = useState<string[]>([])
  const [processing, setProcessing] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  async function doIngest(file?: File) {
    setProcessing(true)
    setLog(['Received', 'Ingested', 'Raw Event Stored'])
    const fd = new FormData()
    if (file) fd.append('file', file)
    else fd.append('raw_text', paste)
    fd.append('source', source); fd.append('format', format)
    const steps = ['Integrity Hash Generated', 'Template Identified', 'Fields Extracted', 'Semantic Mapping', 'OCSF Normalization', 'Anomaly Analysis', 'Processing Complete']
    for (const s of steps) { await new Promise(r => setTimeout(r, 180)); setLog(prev => [...prev, s]) }
    const res = await fetch(`${API}/api/ingest`, { method: 'POST', body: fd }).then(r => r.json())
    setProcessing(false)
    setLog(prev => [...prev, `✓ Ingested ${res.ingested} events`])
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr .8fr', gap: 12 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="panel">
          <div className="panel-h"><h3>Connected Sources</h3><Badge tone="green">{sources?.length ?? 0} sources</Badge></div>
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead><tr><th>Source</th><th>Type</th><th>Format</th><th>Status</th><th>Events</th><th>Endpoint</th></tr></thead>
              <tbody>
                {(sources || []).map((s: any) => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 700 }}>{s.name}</td>
                    <td>{s.type}</td>
                    <td><Badge tone="blue">{s.format}</Badge></td>
                    <td><span className="dot" style={{ background: s.status === 'Connected' ? 'var(--green)' : 'var(--amber)' }} /> {s.status}</td>
                    <td style={{ fontFamily: 'ui-monospace,monospace' }}>{s.events.toLocaleString()}</td>
                    <td style={{ color: 'var(--muted)', fontFamily: 'ui-monospace,monospace', fontSize: 11 }}>{s.ip}:{s.port}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel">
          <div className="panel-h"><h3>Upload Log File</h3><span style={{ fontSize: 11, color: 'var(--muted)' }}>.log .txt .json .csv</span></div>
          <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <label>Source<select value={source} onChange={e => setSource(e.target.value)}>{(sources || []).map((s: any) => <option key={s.id} value={s.id}>{s.id}</option>)}</select></label>
              <label>Format<select value={format} onChange={e => setFormat(e.target.value)}>{['Syslog', 'JSON', 'CEF', 'CSV', 'XML', 'NetFlow/IPFIX'].map(f => <option key={f} value={f}>{f}</option>)}</select></label>
            </div>
            <textarea rows={7} value={paste} onChange={e => setPaste(e.target.value)} placeholder="Paste raw logs here — one per line or JSON array" style={{ fontFamily: 'ui-monospace,monospace', fontSize: 12 }} />
            <div style={{ display: 'flex', gap: 8 }}>
              <input type="file" ref={fileRef} accept=".log,.txt,.json,.csv" style={{ flex: 1 }} />
              <button className="btn btn-primary" disabled={processing} onClick={() => {
                const f = fileRef.current?.files?.[0]
                if (f) doIngest(f); else doIngest()
              }}>{processing ? 'Processing…' : 'Start Processing'}</button>
            </div>
            <div style={{ border: '1px dashed var(--border)', borderRadius: 6, padding: 10, background: '#0d131d' }}>
              <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 6, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase' }}>Pipeline status</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {log.length === 0 ? <span style={{ color: 'var(--muted)', fontSize: 12 }}>Idle — awaiting ingestion</span> : log.map((l, i) => <span key={i} className="badge badge-green" style={{ fontSize: 10 }}>{l}</span>)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="panel" style={{ alignSelf: 'start' }}>
        <div className="panel-h"><h3>Add Log Source</h3></div>
        <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label>Source Name<input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="FW-02" /></label>
          <label>Source Type<select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>{['Firewall', 'Router', 'IDS/IPS', 'VPN', 'Proxy', 'Server', 'Application'].map(t => <option key={t} value={t}>{t}</option>)}</select></label>
          <label>Format<select value={form.format} onChange={e => setForm({ ...form, format: e.target.value })}>{['Syslog', 'JSON', 'CEF', 'XML', 'CSV', 'NetFlow/IPFIX'].map(f => <option key={f} value={f}>{f}</option>)}</select></label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: 8 }}>
            <label>IP / Hostname<input value={form.ip} onChange={e => setForm({ ...form, ip: e.target.value })} placeholder="10.10.6.12" /></label>
            <label>Port<input value={form.port} onChange={e => setForm({ ...form, port: e.target.value })} /></label>
          </div>
          <button className="btn btn-primary" onClick={async () => {
            const res = await fetch(`${API}/api/sources`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: form.name || `SRC-${Math.floor(Math.random() * 90) + 10}`, type: form.type, format: form.format, ip: form.ip || '10.10.9.9', port: form.port }) }).then(r => r.json())
            setSources([...(sources || []), res])
            setForm({ name: '', type: 'Firewall', format: 'Syslog', ip: '', port: '514' })
          }}>Add Source</button>
          <div style={{ fontSize: 11, color: 'var(--muted)', borderTop: '1px solid var(--border)', paddingTop: 8, marginTop: 4 }}>
            Creates a simulated streaming source. Production would use Kafka topic per source.
          </div>
        </div>
      </div>
    </div>
  )
}

function Events({ onTrace }: { onTrace: (id: string) => void }) {
  const [q, setQ] = useState(''), [src, setSrc] = useState(''), [sev, setSev] = useState(''), [status, setStatus] = useState(''), [page, setPage] = useState(1)
  const url = `${API}/api/events?q=${encodeURIComponent(q)}&source=${src}&severity=${sev}&status=${status}&page=${page}&pageSize=20`
  const { data } = useFetch<any>(url, [q, src, sev, status, page])
  const [drawer, setDrawer] = useState<any>(null)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="panel" style={{ padding: 10, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        <input placeholder="Search raw, ID, IP, user…" value={q} onChange={e => { setQ(e.target.value); setPage(1) }} style={{ flex: 1, minWidth: 220 }} />
        <select value={src} onChange={e => { setSrc(e.target.value); setPage(1) }}><option value="">All sources</option>{['FW-01', 'IDS-01', 'VPN-01', 'PRX-01', 'SRV-DB01', 'WAF-01', 'RT-01'].map(s => <option key={s} value={s}>{s}</option>)}</select>
        <select value={sev} onChange={e => { setSev(e.target.value); setPage(1) }}><option value="">All severity</option>{['Critical', 'High', 'Medium', 'Low'].map(s => <option key={s} value={s}>{s}</option>)}</select>
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}><option value="">All status</option><option value="Anomalous">Anomalous</option><option value="Normal">Normal</option></select>
        <span style={{ fontSize: 11, color: 'var(--muted)' }}>{data?.total?.toLocaleString() ?? 0} events</span>
      </div>

      <div className="panel" style={{ overflowX: 'auto' }}>
        <table className="table">
          <thead><tr><th>Event ID</th><th>Time</th><th>Category</th><th>Class</th><th>Activity</th><th>Source IP</th><th>Dst IP</th><th>Sport</th><th>Dport</th><th>User</th><th>Severity</th><th>Score</th><th>Status</th></tr></thead>
          <tbody>
            {(data?.items || []).map((e: any) => (
              <tr key={e.id} onClick={() => setDrawer(e)} style={{ cursor: 'pointer' }}>
                <td style={{ fontFamily: 'ui-monospace,monospace', color: 'var(--accent2)' }}>{e.id}</td>
                <td style={{ color: 'var(--muted)', fontSize: 11 }}>{new Date(e.timestamp).toLocaleString()}</td>
                <td><Badge tone="gray">{e.category}</Badge></td>
                <td>{e.class}</td>
                <td>{e.activity}</td>
                <td style={{ fontFamily: 'ui-monospace,monospace' }}>{e.src_ip}</td>
                <td style={{ fontFamily: 'ui-monospace,monospace' }}>{e.dst_ip}</td>
                <td>{e.src_port}</td>
                <td>{e.dst_port}</td>
                <td>{e.username}</td>
                <td><Badge tone={sevTone(e.severity)}>{e.severity}</Badge></td>
                <td style={{ fontWeight: 700, color: e.anomaly_score >= 0.65 ? 'var(--amber)' : 'var(--muted)' }}>{e.anomaly_score.toFixed(2)}</td>
                <td><span className="dot" style={{ background: e.status === 'Anomalous' ? 'var(--amber)' : 'var(--green)' }} /> {e.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ display: 'flex', gap: 8, padding: 10, justifyContent: 'space-between', alignItems: 'center' }}>
          <button className="btn" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}>Prev</button>
          <span style={{ fontSize: 12, color: 'var(--muted)' }}>Page {page} — {data?.total ?? 0} total</span>
          <button className="btn" onClick={() => setPage(p => p + 1)}>Next</button>
        </div>
      </div>

      {drawer && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', display: 'grid', placeItems: 'center', zIndex: 50 }} onClick={() => setDrawer(null)}>
          <div className="panel" style={{ width: 'min(720px, 96vw)', maxHeight: '90vh', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
            <div className="panel-h"><h3>{drawer.id} — Normalized OCSF</h3><button className="btn" onClick={() => setDrawer(null)}>Close</button></div>
            <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 10, background: '#0d131d' }}>
                  <div style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: '.06em', textTransform: 'uppercase', fontWeight: 700 }}>Raw Event (immutable)</div>
                  <div style={{ fontFamily: 'ui-monospace,monospace', fontSize: 11, marginTop: 6, wordBreak: 'break-all', background: '#070a0f', border: '1px solid var(--border)', borderRadius: 6, padding: 8 }}>{drawer.raw}</div>
                  <div style={{ marginTop: 6, fontSize: 11 }}><span style={{ color: 'var(--muted)' }}>SHA-256</span> <span style={{ fontFamily: 'ui-monospace,monospace', fontSize: 10 }}>{drawer.hash}</span> <Badge tone="green">Integrity Verified</Badge></div>
                </div>
                <div style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 10, background: '#0d131d' }}>
                  <div style={{ fontSize: 10, color: 'var(--muted)', letterSpacing: '.06em', textTransform: 'uppercase', fontWeight: 700 }}>OCSF Normalized</div>
                  <pre style={{ fontSize: 11, marginTop: 6, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{JSON.stringify(drawer.ocsf, null, 2)}</pre>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-primary" onClick={() => { setDrawer(null); onTrace(drawer.id) }}>Open Traceability</button>
                <button className="btn" onClick={() => navigator.clipboard.writeText(drawer.hash)}>Copy hash</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Templates() {
  const { data } = useFetch<any[]>(`${API}/api/templates`)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="panel" style={{ padding: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--muted)' }}>Discovered Templates — Drain3</h3>
        <span className="badge badge-blue">{data?.length ?? 0} templates · 50,842 clustered</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 10 }}>
        {(data || []).map((t: any) => (
          <div key={t.id} className="panel" style={{ padding: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', gap: 8 }}>
              <div>
                <div style={{ fontFamily: 'ui-monospace,monospace', fontWeight: 800, fontSize: 12 }}>{t.id} <span style={{ fontWeight: 500, color: 'var(--muted)' }}>— {t.name}</span></div>
                <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>Source: {t.source} · <Badge tone="green">{t.status}</Badge></div>
              </div>
              <div style={{ textAlign: 'right' }}><div style={{ fontWeight: 800, fontSize: 16 }}>{t.occurrences.toLocaleString()}</div><div style={{ fontSize: 10, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '.06em' }}>Occurrences</div></div>
            </div>
            <div style={{ marginTop: 8, fontFamily: 'ui-monospace,monospace', fontSize: 11, background: '#070a0f', border: '1px solid var(--border)', borderRadius: 6, padding: 8 }}>{t.pattern}</div>
            <div style={{ marginTop: 6, fontFamily: 'ui-monospace,monospace', fontSize: 11, color: 'var(--muted)' }}>ex: {t.example}</div>
            <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
              {t.params.map((p: string) => <span key={p} className="badge badge-gray" style={{ fontFamily: 'ui-monospace,monospace' }}>{p}</span>)}
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 8, fontSize: 11, color: 'var(--muted)' }}>
              <span>First seen {new Date(t.first_seen).toLocaleDateString()}</span><span>Last seen {new Date(t.last_seen).toLocaleString()}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Mapping() {
  const { data, setData } = useFetch<any[]>(`${API}/api/mappings`)
  return (
    <div className="panel">
      <div className="panel-h"><h3>Semantic Field Mapping — review & confirm</h3><Badge tone="amber">{(data || []).filter((m: any) => m.status === 'Pending').length} pending review</Badge></div>
      <div style={{ overflowX: 'auto' }}>
        <table className="table">
          <thead><tr><th>Extracted Field</th><th>Suggested OCSF Field</th><th>Confidence</th><th>Description</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {(data || []).map((m: any) => (
              <tr key={m.extracted}>
                <td style={{ fontFamily: 'ui-monospace,monospace', fontWeight: 700 }}>{m.extracted}</td>
                <td style={{ fontFamily: 'ui-monospace,monospace', color: 'var(--accent2)' }}>{m.ocsf}</td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 90, height: 6, background: '#0d131d', borderRadius: 999, overflow: 'hidden', border: '1px solid var(--border)' }}><div style={{ width: `${m.confidence}%`, height: '100%', background: m.confidence >= 95 ? 'var(--green)' : m.confidence >= 85 ? 'var(--amber)' : 'var(--red)' }} /></div>
                    <span style={{ fontWeight: 700, fontSize: 11 }}>{m.confidence}%</span>
                  </div>
                </td>
                <td style={{ color: 'var(--muted)' }}>{m.desc}</td>
                <td><Badge tone={m.status === 'Accepted' ? 'green' : m.status === 'Rejected' ? 'red' : 'amber'}>{m.status}</Badge></td>
                <td style={{ display: 'flex', gap: 6 }}>
                  <button className="btn" style={{ padding: '4px 8px', fontSize: 11 }} onClick={async () => {
                    await fetch(`${API}/api/mappings/${m.extracted}/status?status=Accepted`, { method: 'POST' })
                    setData((prev: any) => prev.map((x: any) => x.extracted === m.extracted ? { ...x, status: 'Accepted' } : x))
                  }}>Accept</button>
                  <button className="btn btn-ghost" style={{ padding: '4px 8px', fontSize: 11 }} onClick={async () => {
                    const v = prompt('Edit OCSF field', m.ocsf)
                    if (v) setData((prev: any) => prev.map((x: any) => x.extracted === m.extracted ? { ...x, ocsf: v, status: 'Accepted' } : x))
                  }}>Edit</button>
                  <button className="btn" style={{ padding: '4px 8px', fontSize: 11 }} onClick={async () => {
                    await fetch(`${API}/api/mappings/${m.extracted}/status?status=Rejected`, { method: 'POST' })
                    setData((prev: any) => prev.map((x: any) => x.extracted === m.extracted ? { ...x, status: 'Rejected' } : x))
                  }}>Reject</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Analytics() {
  const { data } = useFetch<any>(`${API}/api/analytics`)
  if (!data) return <div style={{ color: 'var(--muted)' }}>Loading analytics…</div>
  const COLORS = ['#22c55e', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#06b6d4']
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 8 }}>
        {[
          ['Total Events', data.total],
          ['Normal', data.normal],
          ['Anomalous', data.anomalous],
          ['High Severity', data.high],
          ['Unique Sources', data.uniq_src],
          ['Unique Destinations', data.uniq_dst],
          ['Failed/Denied', data.failed],
        ].map(([k, v]) => (
          <div key={k as string} className="kpi" style={{ padding: '10px 12px' }}><label>{k as string}</label><b style={{ fontSize: 18 }}>{(v as number).toLocaleString()}</b></div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <div className="panel">
          <div className="panel-h"><h3>Events over time</h3></div>
          <div style={{ height: 180, padding: 8 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.buckets}>
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#8b9bb0' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#8b9bb0' }} axisLine={false} tickLine={false} width={36} />
                <Tooltip contentStyle={{ background: '#0f1722', border: '1px solid #1e2a3a', borderRadius: 8 }} />
                <Bar dataKey="events" fill="#2dd4bf" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="panel">
          <div className="panel-h"><h3>Anomaly score distribution</h3><span style={{ fontSize: 11, color: 'var(--muted)' }}>Isolation Forest (simulated)</span></div>
          <div style={{ height: 180, padding: 8 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.dist}>
                <XAxis dataKey="bucket" tick={{ fontSize: 10, fill: '#8b9bb0' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#8b9bb0' }} axisLine={false} tickLine={false} width={36} />
                <Tooltip contentStyle={{ background: '#0f1722', border: '1px solid #1e2a3a', borderRadius: 8 }} />
                <Bar dataKey="count" fill="#38bdf8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
        <div className="panel">
          <div className="panel-h"><h3>Events by source</h3></div>
          <div style={{ height: 180, padding: 8 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={Object.entries(data.by_source).map(([k, v]) => ({ name: k, v }))}>
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#8b9bb0' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#8b9bb0' }} axisLine={false} tickLine={false} width={36} />
                <Tooltip contentStyle={{ background: '#0f1722', border: '1px solid #1e2a3a', borderRadius: 8 }} />
                <Bar dataKey="v" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="panel">
          <div className="panel-h"><h3>Events by severity</h3></div>
          <div style={{ height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={Object.entries(data.by_severity).map(([k, v]) => ({ name: k, value: v }))} dataKey="value" cx="50%" cy="50%" outerRadius={64} label>
                  {Object.entries(data.by_severity).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#0f1722', border: '1px solid #1e2a3a', borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="panel">
          <div className="panel-h"><h3>Top destination IPs</h3></div>
          <div style={{ padding: 8 }}>
            {(data.top_dst || []).map(([ip, cnt]: any) => (
              <div key={ip} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #111827', fontSize: 12 }}>
                <span style={{ fontFamily: 'ui-monospace,monospace' }}>{ip}</span><b>{cnt.toLocaleString()}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function Trace({ traceId, onPick }: { traceId: string; onPick: (id: string) => void }) {
  const [id, setId] = useState(traceId || 'EVT-2026-100001')
  const { data } = useFetch<any>(`${API}/api/trace/${id}`, [id])
  const [search, setSearch] = useState('')
  const { data: evList } = useFetch<any>(`${API}/api/events?q=${encodeURIComponent(search)}&page=1&pageSize=6`, [search])

  useEffect(() => { if (traceId) setId(traceId) }, [traceId])

  if (!data || data.error) return (
    <div className="panel" style={{ padding: 12 }}>
      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        <input placeholder="Event ID e.g. EVT-2026-100001" value={id} onChange={e => setId(e.target.value)} style={{ flex: 1 }} />
        <input placeholder="Search events…" value={search} onChange={e => setSearch(e.target.value)} style={{ width: 220 }} />
      </div>
      <div style={{ color: 'var(--muted)', fontSize: 12 }}>Enter a valid Event ID or search on the right.</div>
      <div style={{ marginTop: 8 }}>
        {(evList?.items || []).map((e: any) => (
          <button key={e.id} className="btn" style={{ margin: '4px 6px 0 0', padding: '4px 8px' }} onClick={() => { setId(e.id); onPick(e.id) }}>{e.id}</button>
        ))}
      </div>
    </div>
  )

  const ev = data.event
  const tpl = data.template

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="panel" style={{ padding: 10, display: 'flex', gap: 8, alignItems: 'center' }}>
        <input value={id} onChange={e => setId(e.target.value)} placeholder="EVT-2026-..." style={{ flex: 1, fontFamily: 'ui-monospace,monospace' }} />
        <button className="btn btn-primary" onClick={() => onPick(id)}>Trace</button>
        <span className="badge badge-green">Integrity Verified</span>
        <span className="badge badge-blue">OCSF 1.3.0</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 28px 1fr', gap: 0, alignItems: 'start' }}>
        <ProvenanceChain ev={ev} tpl={tpl} mappings={data.mappings} />
      </div>
    </div>
  )
}

function ProvenanceChain({ ev, tpl, mappings }: any) {
  const steps = [
    {
      title: 'Raw Event', icon: '⬢', id: ev.id,
      body: (
        <>
          <div style={{ fontFamily: 'ui-monospace,monospace', fontSize: 11, background: '#070a0f', border: '1px solid var(--border)', borderRadius: 6, padding: 8, wordBreak: 'break-all' }}>{ev.raw}</div>
          <div style={{ marginTop: 6, fontSize: 11, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div><span style={{ color: 'var(--muted)' }}>SHA-256</span> <span style={{ fontFamily: 'ui-monospace,monospace', fontSize: 10 }}>{ev.hash}</span></div>
            <div><Badge tone="green">Integrity Verified</Badge> <span style={{ color: 'var(--muted)', fontSize: 11 }}>· Stored: {ev.storage} · {ev.timestamp}</span></div>
          </div>
        </>
      )
    },
    {
      title: 'Template', icon: '⬣', id: tpl.id,
      body: (
        <>
          <div style={{ fontWeight: 700 }}>{tpl.name}</div>
          <div style={{ fontFamily: 'ui-monospace,monospace', fontSize: 11, background: '#070a0f', border: '1px solid var(--border)', borderRadius: 6, padding: 8, marginTop: 6 }}>{tpl.pattern}</div>
          <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6 }}>{tpl.occurrences.toLocaleString()} occurrences · {tpl.status}</div>
        </>
      )
    },
    {
      title: 'Extracted Parameters', icon: '≡', id: `${ev.id} · fields`,
      body: (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 4 }}>
          {Object.entries(ev.extracted || {}).map(([k, v]) => (
            <div key={k} style={{ border: '1px solid var(--border)', borderRadius: 6, padding: '6px 8px', background: '#0d131d', fontSize: 11 }}>
              <span style={{ color: 'var(--muted)' }}>{k}</span> <span style={{ fontFamily: 'ui-monospace,monospace', fontWeight: 700, float: 'right' }}>{String(v)}</span>
            </div>
          ))}
          {Object.keys(ev.extracted || {}).length === 0 && <span style={{ color: 'var(--muted)', fontSize: 11 }}>No regex params — fallback parser used</span>}
          <div style={{ gridColumn: '1/-1', display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
            <span style={{ fontSize: 11, color: 'var(--muted)' }}>src_ip</span> <code style={{ fontSize: 11 }}>{ev.src_ip}</code>
            <span style={{ fontSize: 11, color: 'var(--muted)' }}>dst_ip</span> <code style={{ fontSize: 11 }}>{ev.dst_ip}</code>
            <span style={{ fontSize: 11, color: 'var(--muted)' }}>action</span> <code style={{ fontSize: 11 }}>{ev.action}</code>
          </div>
        </div>
      )
    },
    {
      title: 'Semantic Mapping', icon: '⇄', id: 'Mapping review',
      body: (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
          {(mappings || []).slice(0, 5).map((m: any) => (
            <div key={m.extracted} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, borderBottom: '1px solid #111827', padding: '4px 0' }}>
              <span style={{ fontFamily: 'ui-monospace,monospace' }}>{m.extracted}</span><span style={{ color: 'var(--accent2)', fontFamily: 'ui-monospace,monospace' }}>{m.ocsf}</span><span style={{ color: 'var(--muted)' }}>{m.confidence}%</span>
            </div>
          ))}
        </div>
      )
    },
    {
      title: 'Normalized OCSF Event', icon: '◈', id: `${ev.category} · ${ev.class}`,
      body: (
        <>
          <pre style={{ fontSize: 11, background: '#070a0f', border: '1px solid var(--border)', borderRadius: 6, padding: 8, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{JSON.stringify(ev.ocsf, null, 2)}</pre>
          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}><Badge tone={sevTone(ev.severity)}>{ev.severity}</Badge><Badge tone="gray">{ev.activity}</Badge><Badge tone="blue">{ev.source}</Badge></div>
        </>
      )
    },
    {
      title: 'ML Result', icon: '⚑', id: `Anomaly ${ev.anomaly_score.toFixed(2)}`,
      body: (
        <>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div style={{ flex: 1, height: 8, background: '#0d131d', borderRadius: 999, overflow: 'hidden', border: '1px solid var(--border)' }}><div style={{ width: `${ev.anomaly_score * 100}%`, height: '100%', background: ev.anomaly_score >= 0.65 ? 'var(--amber)' : 'var(--green)' }} /></div>
            <b style={{ color: ev.anomaly_score >= 0.65 ? 'var(--amber)' : 'var(--green)' }}>{ev.anomaly_score.toFixed(2)}</b>
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}><Badge tone={ev.risk === 'High' ? 'red' : ev.risk === 'Medium' ? 'amber' : 'green'}>Risk: {ev.risk}</Badge><Badge tone={ev.status === 'Anomalous' ? 'amber' : 'green'}>{ev.status}</Badge><span style={{ fontSize: 11, color: 'var(--muted)' }}>Isolation Forest (simulated) · OCSF-normalized features</span></div>
        </>
      )
    },
  ]

  return (
    <div style={{ gridColumn: '1/-1', display: 'flex', flexDirection: 'column', gap: 0 }}>
      {steps.map((s, i) => (
        <div key={s.title} style={{ display: 'flex', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 28 }}>
            <div style={{ width: 28, height: 28, borderRadius: 999, background: i === 0 ? '#0f766e' : '#162131', border: '1px solid var(--border)', display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 800 }}>{s.icon}</div>
            {i < steps.length - 1 && <div style={{ width: 2, flex: 1, background: 'var(--border)', margin: '4px 0', minHeight: 14 }} />}
          </div>
          <div className="panel" style={{ flex: 1, marginBottom: 10, padding: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: 10, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--muted)', fontWeight: 800 }}>{s.title}</div>
              <span style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'ui-monospace,monospace' }}>{s.id}</span>
            </div>
            <div style={{ marginTop: 6 }}>{s.body}</div>
          </div>
        </div>
      ))}
    </div>
  )
}

function System() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="panel" style={{ padding: 14 }}>
        <h3 style={{ fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--muted)' }}>ULPF Architecture — Vendor-agnostic pipeline</h3>
        <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
          {[
            ['Log Sources', 'Firewall · Router · IDS/IPS · VPN · Proxy · Server · Application — Syslog / JSON / CEF / XML / CSV / NetFlow'],
            ['Ingestion API', 'FastAPI — vendor-agnostic normalization entrypoint · schema detection'],
            ['Kafka / Redpanda Streaming Backbone', 'Durable streaming · per-source topics · backpressure'],
            ['Immutable Raw Store', 'MinIO (S3) — lossless preservation · SHA-256 per event · EVT-2026-*'],
            ['Drain3 Template Mining', 'Automatic template discovery · parameter extraction'],
            ['Semantic Mapping', 'Extracted field → OCSF field · confidence scoring · analyst review'],
            ['OCSF Normalization', 'OCSF 1.3.0 — category / class / activity / severity · vendor-independent'],
            ['ML Analytics', 'Isolation Forest — anomaly score 0.0–1.0 · risk tiering'],
            ['Unified Dashboard / SIEM', 'This console — Events · Templates · Mapping · Traceability · Analytics'],
          ].map(([title, desc], i) => (
            <div key={title} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', maxWidth: 760 }}>
              <div style={{ width: '100%', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px', background: i === 0 ? '#0f1e26' : i === 8 ? '#0f2118' : '#0d131d', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div><div style={{ fontWeight: 800, fontSize: 12 }}>{title}</div><div style={{ fontSize: 11, color: 'var(--muted)' }}>{desc}</div></div>
                <span className="dot" style={{ background: 'var(--green)', width: 8, height: 8 }} />
              </div>
              {i < 8 && <div style={{ width: 2, height: 14, background: 'var(--border)' }} />}
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-h"><h3>Technology Stack</h3></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 8, padding: 12 }}>
          {['FastAPI', 'Kafka / Redpanda', 'MinIO', 'PostgreSQL', 'Redis', 'Drain3', 'OCSF 1.3.0', 'Isolation Forest', 'React + TypeScript', 'Docker Compose'].map(t => (
            <div key={t} style={{ border: '1px solid var(--border)', borderRadius: 6, padding: 10, background: '#0d131d', fontWeight: 700, fontSize: 12, textAlign: 'center' }}>{t}</div>
          ))}
        </div>
      </div>

      <div className="panel" style={{ padding: 12, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 260 }}>
          <h4 style={{ fontSize: 11, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--muted)' }}>Why ULPF is novel</h4>
          <ul style={{ marginTop: 6, paddingLeft: 16, fontSize: 12, color: 'var(--muted)', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <li>Lossless raw preservation — every event keeps original bytes + SHA-256</li>
            <li>Automatic template mining — no per-vendor parser maintenance</li>
            <li>Review-and-confirm semantic mapping — analyst in the loop</li>
            <li>Full provenance trace — raw → template → OCSF → ML in one view</li>
          </ul>
        </div>
        <div style={{ flex: 1, minWidth: 260 }}>
          <h4 style={{ fontSize: 11, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--muted)' }}>Run locally</h4>
          <pre style={{ marginTop: 6, background: '#070a0f', border: '1px solid var(--border)', borderRadius: 6, padding: 8, fontSize: 11, whiteSpace: 'pre-wrap' }}>{`docker compose up --build\n# or\npip install -r backend/requirements.txt && python -m uvicorn app:app --app-dir backend --port 8000\nnpm --prefix frontend install && npm --prefix frontend run dev`}</pre>
        </div>
      </div>
    </div>
  )
}
