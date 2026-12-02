import { useState } from 'react'
import './SignupPage.css'

function LoginPage({ onBack, onSignup, onDashboard }) {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    const form = new FormData(event.currentTarget)
    try {
      const response = await fetch('/api/auth/Login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.get('email'),
          password: form.get('password'),
        }),
      })
      const responseText = await response.text()
      let data = {}

      if (responseText) {
        try {
          data = JSON.parse(responseText)
        } catch {
          throw new Error(`Login server returned an invalid response (HTTP ${response.status})`)
        }
      }

      if (!response.ok) throw new Error(data.error || 'Unable to log in')
      if (!data.token) throw new Error('Login response did not include an authentication token')

      localStorage.setItem('stockwatch_token', data.token)
      onDashboard()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="signup-page">
      <header className="signup-header">
        <button className="signup-brand" type="button" onClick={onBack} aria-label="Back to StockWatch home">
          <span className="brand-mark">SW</span>
          <span>StockWatch</span>
        </button>
        <button className="back-button" type="button" onClick={onBack}>← Back</button>
      </header>

      <section className="signup-card" aria-labelledby="login-title">
        <div className="signup-copy">
          <span className="eyebrow">Welcome back</span>
          <h1 id="login-title">Log in to<br />StockWatch</h1>
          <p>Sign in to follow your watchlist and see the latest market data.</p>
        </div>

        <form className="signup-page-form" onSubmit={handleSubmit}>
          <label>
            Email address
            <input name="email" type="email" placeholder="you@example.com" autoComplete="email" required />
          </label>

          <label>
            Password
            <input name="password" type="password" placeholder="Enter your password" autoComplete="current-password" required />
          </label>

          {error && <p className="signup-error" role="alert">{error}</p>}
          <button className="create-account" type="submit" disabled={loading}>
            {loading ? 'Logging in...' : 'Log in'}
          </button>

          <p className="login-link">New to StockWatch? <a href="#signup" onClick={(event) => { event.preventDefault(); onSignup() }}>Create an account</a></p>
        </form>
      </section>
    </main>
  )
}

export default LoginPage
