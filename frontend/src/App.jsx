import { useMemo, useRef, useState } from 'react'
import './App.css'

const API_URL = (import.meta.env.VITE_API_BASE_URL || 'https://wsezli4j43.execute-api.ap-southeast-2.amazonaws.com').replace(/\/$/, '')
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE !== 'false'
const STORAGE_KEY = 'realpaper-demo-certificates'

const starterRecords = [
  { certificate_id: 'RP-2026-0018', student_name: 'Aarav Sharma', issuer: 'Northstar Institute', certificate_type: 'Course Completion', issue_date: '2026-11-18', status: 'Verified' },
  { certificate_id: 'RP-2026-0017', student_name: 'Meera Iyer', issuer: 'BrightPath Academy', certificate_type: 'Internship', issue_date: '2026-11-12', status: 'Verified' },
  { certificate_id: 'RP-2026-0016', student_name: 'Kabir Das', issuer: 'Northstar Institute', certificate_type: 'Achievement', issue_date: '2026-10-29', status: 'Pending review' },
]

function readRecords() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
    return Array.isArray(saved) ? saved : starterRecords
  } catch {
    return starterRecords
  }
}

function App() {
  const [records, setRecords] = useState(readRecords)
  const [activeTab, setActiveTab] = useState('overview')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All documents')
  const [verifyId, setVerifyId] = useState('')
  const [verifyResult, setVerifyResult] = useState(null)
  const [verifyBusy, setVerifyBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [file, setFile] = useState(null)
  const [uploadBusy, setUploadBusy] = useState(false)
  const [showRegister, setShowRegister] = useState(false)
  const [form, setForm] = useState({ student_name: '', issuer: '', certificate_type: 'Course Completion', issue_date: new Date().toISOString().slice(0, 10) })
  const [registerBusy, setRegisterBusy] = useState(false)
  const fileInput = useRef(null)

  const saveRecords = (next) => {
    setRecords(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  const filteredRecords = useMemo(() => records.filter((item) => {
    const haystack = [item.certificate_id, item.student_name, item.issuer, item.certificate_type].join(' ').toLowerCase()
    const matchesQuery = haystack.includes(query.toLowerCase())
    const matchesFilter = filter === 'All documents' || (filter === 'Verified' ? item.status === 'Verified' : item.status !== 'Verified')
    return matchesQuery && matchesFilter
  }), [records, query, filter])

  const verifyCertificate = async (event) => {
    event?.preventDefault()
    if (!verifyId.trim()) {
      setVerifyResult({ error: 'Enter a certificate ID to continue.' })
      return
    }
    setVerifyBusy(true)
    setVerifyResult(null)
    try {
      if (!DEMO_MODE) {
        const response = await fetch(`${API_URL}/certificates/${encodeURIComponent(verifyId.trim())}`)
        const data = await response.json()
        if (!response.ok) throw new Error(data.detail || data.message || (response.status === 404 ? 'Certificate not found.' : 'Verification failed.'))
        setVerifyResult({ data, source: 'Live API' })
      } else {
        const match = records.find((item) => item.certificate_id.toLowerCase() === verifyId.trim().toLowerCase())
        setVerifyResult(match ? { data: { certificate_id: match.certificate_id, certificate_details: match, status: match.status }, source: 'Local demo' } : { error: 'No matching certificate was found in this demo workspace.' })
      }
    } catch (error) {
      setVerifyResult({ error: error.message || 'Could not connect to the API.' })
    } finally {
      setVerifyBusy(false)
    }
  }

  const registerCertificate = async (event) => {
    event.preventDefault()
    setRegisterBusy(true)
    setNotice('')
    try {
      let created
      if (!DEMO_MODE) {
        const response = await fetch(`${API_URL}/certificates`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        })
        const data = await response.json()
        if (!response.ok) throw new Error(data.detail || data.message || 'Registration failed.')
        created = { ...form, certificate_id: data.certificate_id, status: 'Verified' }
      } else {
        created = { ...form, certificate_id: `RP-DEMO-${Date.now().toString().slice(-6)}`, status: 'Verified' }
      }
      saveRecords([created, ...records])
      setNotice(`Certificate registered. ID: ${created.certificate_id}`)
      setForm({ student_name: '', issuer: '', certificate_type: 'Course Completion', issue_date: new Date().toISOString().slice(0, 10) })
      setShowRegister(false)
      setActiveTab('documents')
    } catch (error) {
      setNotice(error.message || 'Unable to register certificate.')
    } finally {
      setRegisterBusy(false)
    }
  }

  const handleUpload = async (selected) => {
    if (!selected) return
    setFile(selected)
    setUploadBusy(true)
    setNotice('')
    // The repository currently exposes certificate register/verify routes only.
    // This is an explicitly labelled UI workflow preview, not a real OCR request.
    window.setTimeout(() => {
      setUploadBusy(false)
      setNotice(`${selected.name} is ready for the OCR workflow preview. Connect your OCR/upload API route to process the original file.`)
    }, 900)
  }

  const navItems = [
    ['overview', 'Overview', '▦'],
    ['documents', 'My documents', '▤'],
    ['verify', 'Verify a document', '✓'],
  ]

  return (
    <div className="shell">
      <aside className="sidebar">
        <a className="brand" href="#top" onClick={() => setActiveTab('overview')}>
          <span className="brand-mark">R</span><span>real<span className="brand-accent">paper</span><small>DOCUMENT TRUST PLATFORM</small></span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav">
          {navItems.map(([id, label, icon]) => <button key={id} className={activeTab === id ? 'nav-item active' : 'nav-item'} onClick={() => setActiveTab(id)}><span className="nav-icon">{icon}</span>{label}</button>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon">?</div><strong>Need a hand?</strong><p>Learn how RealPaper keeps documents easy to verify.</p><button onClick={() => setNotice('RealPaper demo: upload preview, certificate registration and ID verification.')}>View quick guide <span>→</span></button></div>
          <div className="profile"><div className="avatar">RP</div><div><strong>Demo workspace</strong><small>Issuer account</small></div><span className="profile-dots">•••</span></div>
        </div>
      </aside>

      <main className="main" id="top">
        <header className="topbar"><div className="breadcrumb">Workspace <span>/</span> <strong>{navItems.find((n) => n[0] === activeTab)?.[1] || 'Overview'}</strong></div><div className="top-actions"><span className={DEMO_MODE ? 'mode-pill demo' : 'mode-pill live'}><i />{DEMO_MODE ? 'DEMO MODE' : 'LIVE API'}</span><button className="icon-button" aria-label="Notifications" onClick={() => setNotice('You are all caught up.')}>♧</button><div className="top-avatar">S</div></div></header>

        {notice && <div className="notice"><span>{notice}</span><button onClick={() => setNotice('')} aria-label="Dismiss">×</button></div>}

        {activeTab === 'overview' && <>
          <section className="welcome-row"><div><div className="eyebrow">YOUR DOCUMENTS, IN ONE PLACE</div><h1>Good evening<span className="wave"> ✦</span></h1><p className="muted">A clear view of your credentials and their verification status.</p></div><button className="button primary" onClick={() => setShowRegister(true)}>＋ Register certificate</button></section>
          <section className="stats-grid">
            <Stat label="Total documents" value={records.length.toString().padStart(2, '0')} detail="In this workspace" icon="▤" />
            <Stat label="Verified" value={records.filter((r) => r.status === 'Verified').length.toString().padStart(2, '0')} detail="Ready to share" icon="✓" tone="green" />
            <Stat label="Pending review" value={records.filter((r) => r.status !== 'Verified').length.toString().padStart(2, '0')} detail="Awaiting confirmation" icon="◷" tone="amber" />
          </section>
          <section className="content-grid">
            <div className="panel upload-panel"><div className="panel-heading"><div><h2>Add a document</h2><p>Start with a file to preview the document workflow.</p></div><span className="soft-tag">UPLOAD</span></div>
              <button className="dropzone" onClick={() => fileInput.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); handleUpload(e.dataTransfer.files?.[0]) }}><span className="upload-icon">↑</span><strong>{file ? file.name : 'Drop your document here'}</strong><span>or <u>browse files</u> from your device</span><small>PDF, PNG or JPG · Demo upload preview only</small></button>
              <input ref={fileInput} type="file" accept=".pdf,.png,.jpg,.jpeg" hidden onChange={(e) => handleUpload(e.target.files?.[0])} />
              {uploadBusy && <div className="progress-wrap"><div className="progress-label"><span>Preparing preview</span><span>Working…</span></div><div className="progress"><i /></div></div>}
              <div className="upload-foot"><span>⌑ Files stay in your browser in demo mode.</span><button className="text-button" onClick={() => setActiveTab('documents')}>Browse documents →</button></div>
            </div>
            <div className="panel quick-panel"><div className="panel-heading"><div><h2>Quick actions</h2><p>Get to what you need, faster.</p></div></div><button className="quick-action" onClick={() => setActiveTab('verify')}><span className="quick-icon purple">✓</span><span><strong>Verify a certificate</strong><small>Check a document ID</small></span><b>→</b></button><button className="quick-action" onClick={() => setShowRegister(true)}><span className="quick-icon blue">＋</span><span><strong>Register a certificate</strong><small>Add an issuer record</small></span><b>→</b></button><button className="quick-action" onClick={() => setActiveTab('documents')}><span className="quick-icon gold">▤</span><span><strong>View all documents</strong><small>Search your records</small></span><b>→</b></button></div>
          </section>
          <DocumentsPanel records={records.slice(0, 4)} onView={() => setActiveTab('documents')} />
        </>}

        {activeTab === 'documents' && <><section className="page-heading"><div><div className="eyebrow">YOUR LIBRARY</div><h1>My documents</h1><p className="muted">Manage and find the certificates in your workspace.</p></div><button className="button primary" onClick={() => setShowRegister(true)}>＋ Register certificate</button></section><div className="panel table-panel"><div className="table-tools"><div className="searchbox"><span>⌕</span><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name, issuer or ID…" /></div><select value={filter} onChange={(e) => setFilter(e.target.value)}><option>All documents</option><option>Verified</option><option>Pending review</option></select></div><DocumentsPanel records={filteredRecords} standalone /><div className="table-count">Showing {filteredRecords.length} of {records.length} documents</div></div></>}

        {activeTab === 'verify' && <><section className="page-heading"><div><div className="eyebrow">TRUST, MADE SIMPLE</div><h1>Verify a document</h1><p className="muted">Check whether a RealPaper certificate ID matches a registered record.</p></div></section><div className="verify-layout"><div className="panel verify-card"><div className="verify-symbol">✓</div><h2>Certificate verification</h2><p>Enter the unique ID printed on the certificate or shared by its issuer.</p><form onSubmit={verifyCertificate}><label htmlFor="cert-id">CERTIFICATE ID</label><div className="verify-input"><input id="cert-id" value={verifyId} onChange={(e) => setVerifyId(e.target.value)} placeholder="e.g. RP-2026-0018" /><button className="button primary" disabled={verifyBusy}>{verifyBusy ? 'Checking…' : 'Verify ID'}</button></div></form>{verifyResult && <div className={verifyResult.error ? 'verification-result error' : 'verification-result success'}>{verifyResult.error ? <><strong>Not verified</strong><p>{verifyResult.error}</p></> : <><strong>✓ {verifyResult.data.status || 'Certificate found'}</strong><p><b>Certificate ID:</b> {verifyResult.data.certificate_id}</p><p><b>Student:</b> {verifyResult.data.certificate_details?.student_name || '—'}</p><p><b>Issuer:</b> {verifyResult.data.certificate_details?.issuer || '—'}</p><p><b>Type:</b> {verifyResult.data.certificate_details?.certificate_type || '—'}</p><small>Result source: {verifyResult.source}</small></>}</div>}</div><div className="panel trust-card"><span className="trust-icon">✧</span><h3>What does verification mean?</h3><p>RealPaper checks a certificate ID against a registered record. A match helps recipients confirm that the record exists in the connected workspace.</p><div className="trust-note"><b>Remember</b><span>Always confirm important credentials with the issuing institution when needed.</span></div></div></div></>}
        <footer className="footer"><span>© 2026 RealPaper</span><span>Built for trusted digital credentials <b>·</b> {DEMO_MODE ? 'Local demo environment' : 'Connected API'}</span></footer>
      </main>

      {showRegister && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowRegister(false) }}><form className="modal" onSubmit={registerCertificate}><div className="modal-head"><div><div className="eyebrow">NEW RECORD</div><h2>Register certificate</h2></div><button type="button" className="close-button" onClick={() => setShowRegister(false)}>×</button></div><p className="muted modal-intro">Add certificate details to the RealPaper registry.</p><label>STUDENT / HOLDER NAME<input required value={form.student_name} onChange={(e) => setForm({ ...form, student_name: e.target.value })} placeholder="Full name" /></label><label>ISSUING ORGANISATION<input required value={form.issuer} onChange={(e) => setForm({ ...form, issuer: e.target.value })} placeholder="Institution or organisation" /></label><label>CERTIFICATE TYPE<select value={form.certificate_type} onChange={(e) => setForm({ ...form, certificate_type: e.target.value })}><option>Course Completion</option><option>Internship</option><option>Achievement</option><option>Degree / Diploma</option><option>Participation</option><option>Other</option></select></label><label>ISSUE DATE<input type="date" required value={form.issue_date} onChange={(e) => setForm({ ...form, issue_date: e.target.value })} /></label><div className="modal-actions"><button type="button" className="button secondary" onClick={() => setShowRegister(false)}>Cancel</button><button className="button primary" disabled={registerBusy}>{registerBusy ? 'Saving…' : 'Save certificate'}</button></div><small className="modal-footnote">{DEMO_MODE ? 'Demo mode: this record is saved in this browser only.' : 'This submits to your configured certificates API.'}</small></form></div>}
    </div>
  )
}

function Stat({ label, value, detail, icon, tone = '' }) {
  return <div className="panel stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-detail">{detail}</div></div>
}

function DocumentsPanel({ records, onView, standalone = false }) {
  return <section className={standalone ? 'documents-inner' : 'panel recent-panel'}><div className="panel-heading"><div><h2>{standalone ? 'Document records' : 'Recent documents'}</h2><p>{standalone ? 'Your registered certificate records.' : 'The latest activity in your workspace.'}</p></div>{!standalone && <button className="text-button" onClick={onView}>View all →</button>}</div>{records.length ? <div className="table-scroll"><table><thead><tr><th>DOCUMENT</th><th>ISSUER</th><th>ISSUE DATE</th><th>STATUS</th></tr></thead><tbody>{records.map((r) => <tr key={r.certificate_id}><td><div className="doc-cell"><span className="doc-icon">▧</span><span><strong>{r.certificate_type}</strong><small>{r.student_name} · {r.certificate_id}</small></span></div></td><td>{r.issuer}</td><td>{r.issue_date}</td><td><span className={r.status === 'Verified' ? 'status verified' : 'status pending'}><i />{r.status}</span></td></tr>)}</tbody></table></div> : <div className="empty-state"><span>▤</span><strong>No documents found</strong><p>Try another search or register a certificate.</p></div>}</section>
}

export default App
