import { useState } from 'react'
import './App.css'

const API_URL = 'https://wsezli4j43.execute-api.ap-southeast-2.amazonaws.com'

function App() {
  const [certificateId, setCertificateId] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  const [form, setForm] = useState({
    student_name: '',
    issuer: '',
    certificate_type: '',
    issue_date: ''
  })

  const [registerResult, setRegisterResult] = useState(null)
  const [registerLoading, setRegisterLoading] = useState(false)

  const verifyCertificate = async () => {
    if (!certificateId.trim()) {
      setResult({ message: 'Please enter a certificate ID.' })
      return
    }

    setLoading(true)
    setResult(null)

    try {
      const response = await fetch(
        `${API_URL}/certificates/${encodeURIComponent(certificateId.trim())}`
      )

      const data = await response.json()

      if (response.ok) {
        setResult(data)
      } else if (response.status === 404) {
        setResult({ message: 'Certificate not found.' })
      } else {
        setResult({ message: 'Verification failed. Please try again.' })
      }
    } catch {
      setResult({ message: 'Unable to connect to the server.' })
    } finally {
      setLoading(false)
    }
  }

  const registerCertificate = async (e) => {
    e.preventDefault()
    setRegisterLoading(true)
    setRegisterResult(null)

    try {
      const response = await fetch(`${API_URL}/certificates`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(form)
      })

      const data = await response.json()

      if (response.ok) {
        setRegisterResult({
          success: true,
          data: data
        })

        setForm({
          student_name: '',
          issuer: '',
          certificate_type: '',
          issue_date: ''
        })
      } else {
        setRegisterResult({
          success: false,
          message: data.detail || data.message || 'Registration failed.'
        })
      }
    } catch {
      setRegisterResult({
        success: false,
        message: 'Unable to connect to the server.'
      })
    } finally {
      setRegisterLoading(false)
    }
  }

  const certificate = result?.certificate_details

  return (
    <div className="app">
      <nav className="navbar">
        <h2>Real<span>Paper</span></h2>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#how-it-works">How it Works</a>
          <a href="#verify">Verify Certificate</a>
          <a href="#register">Register</a>
        </div>

        <button className="nav-button">Issuer Login</button>
      </nav>

      <section className="hero" id="home">
        <p className="tagline">TRUSTED DIGITAL CERTIFICATE VERIFICATION</p>

        <h1>
          Every Certificate.<br />
          <span>One Trusted Source.</span>
        </h1>

        <p className="hero-text">
          Verify certificates instantly. Build trust through
          secure, transparent and reliable digital verification.
        </p>

        <div className="hero-buttons">
          <a href="#verify" className="primary-button">
            Verify Certificate
          </a>

          <a href="#register" className="secondary-button">
            Register Certificate
          </a>
        </div>
      </section>

      <section className="verify-section" id="verify">
        <h2>Verify a Certificate</h2>
        <p>Enter your unique certificate ID to check its authenticity.</p>

        <div className="verify-box">
          <input
            type="text"
            placeholder="Enter Certificate ID"
            value={certificateId}
            onChange={(e) => setCertificateId(e.target.value)}
          />

          <button onClick={verifyCertificate} disabled={loading}>
            {loading ? 'Checking...' : 'Verify Now'}
          </button>
        </div>

        {result && (
          <div className="result-box">
            {certificate ? (
              <>
                <h3>Certificate Verification Result</h3>
                <p><strong>Certificate ID:</strong> {result.certificate_id}</p>
                <p><strong>Student:</strong> {certificate.student_name}</p>
                <p><strong>Issuer:</strong> {certificate.issuer}</p>
                <p><strong>Certificate Type:</strong> {certificate.certificate_type}</p>
                <p><strong>Issue Date:</strong> {certificate.issue_date}</p>
                <p><strong>Status:</strong> {result.status}</p>
              </>
            ) : (
              <p>{result.message || 'Unable to retrieve certificate details.'}</p>
            )}
          </div>
        )}
      </section>

      <section className="verify-section" id="register">
        <h2>Register a Certificate</h2>
        <p>For authorized issuers to register a new certificate.</p>

        <form onSubmit={registerCertificate}>
          <div className="verify-box">
            <input
              type="text"
              placeholder="Student Name"
              value={form.student_name}
              onChange={(e) => setForm({ ...form, student_name: e.target.value })}
              required
            />

            <input
              type="text"
              placeholder="Issuer Name"
              value={form.issuer}
              onChange={(e) => setForm({ ...form, issuer: e.target.value })}
              required
            />

            <input
              type="text"
              placeholder="Certificate Type"
              value={form.certificate_type}
              onChange={(e) => setForm({ ...form, certificate_type: e.target.value })}
              required
            />

            <input
              type="date"
              value={form.issue_date}
              onChange={(e) => setForm({ ...form, issue_date: e.target.value })}
              required
            />

            <button type="submit" disabled={registerLoading}>
              {registerLoading ? 'Registering...' : 'Register Certificate'}
            </button>
          </div>
        </form>

        {registerResult && (
          <div className="result-box">
            {registerResult.success ? (
              <>
                <h3>Certificate Registered Successfully!</h3>
                <p><strong>Certificate ID:</strong> {registerResult.data.certificate_id}</p>
                <p>Save this ID to verify the certificate later.</p>
                {registerResult.data.qr_code_url && (
                  <p>
                    <a
                      href={registerResult.data.qr_code_url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View QR Code
                    </a>
                  </p>
                )}
              </>
            ) : (
              <p>{registerResult.message}</p>
            )}
          </div>
        )}
      </section>

      <section className="steps" id="how-it-works">
        <h2>How Real Paper Works</h2>

        <div className="steps-grid">
          <div className="step-card">
            <h3>01. Register</h3>
            <p>Authorized issuers register certificates securely.</p>
          </div>

          <div className="step-card">
            <h3>02. Generate</h3>
            <p>A unique certificate ID and QR code are generated.</p>
          </div>

          <div className="step-card">
            <h3>03. Verify</h3>
            <p>Anyone with access can check certificate status.</p>
          </div>
        </div>
      </section>

      <footer>
        <h2>Real<span>Paper</span></h2>
        <p>Making digital credentials trustworthy.</p>
        <p>© 2026 Real Paper. All rights reserved.</p>
      </footer>
    </div>
  )
}

export default App