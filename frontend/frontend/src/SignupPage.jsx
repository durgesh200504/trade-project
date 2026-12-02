import { useState } from 'react'
import './SignupPage.css'

function SignupPage({ initialValue, onBack, onDashboard }) {
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    const form = new FormData(event.currentTarget)
    try {
      const response = await fetch('/api/auth/Signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.get('contact'),
          name: form.get('name'),
          password: form.get('password'),
        }),
      })
      const responseText = await response.text()
      let data = {}

      if (responseText) {
        try {
          data = JSON.parse(responseText)
        } catch {
          throw new Error(`Signup server returned an invalid response (HTTP ${response.status})`)
        }
      }

      if (!responseText && response.ok) {
        throw new Error('Signup server returned an empty response')
      }
      if (!response.ok) throw new Error(data.error || 'Unable to create account')
      if (!data.token) throw new Error('Signup response did not include an authentication token')
      localStorage.setItem('stockwatch_token', data.token)
      setSubmitted(true)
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

      <section className="signup-card" aria-labelledby="signup-title">
        <div className="signup-copy">
          <span className="eyebrow">Start investing</span>
          <h1 id="signup-title">Create your<br />StockWatch account</h1>
          <p>Track the market, follow your favorite stocks, and build a smarter portfolio.</p>
        </div>

        {submitted ? (
          <div className="signup-success" role="status">
            <span className="success-icon">✓</span>
            <h2>You're on the list</h2>
            <p>Your StockWatch account signup is ready for the next step.</p>
            <button type="button" onClick={onDashboard}>Open dashboard</button>
          </div>
        ) : (
          <form className="signup-page-form" onSubmit={handleSubmit}>
            <label>
              Name
              <input name="name" type="text" placeholder="Alex Morgan" autoComplete="name" required />
            </label>

            <label>
              Email or phone number
              <input
                name="contact"
                type="text"
                placeholder="you@example.com"
                defaultValue={initialValue}
                required
              />
            </label>

            <label>
              Password
              <input name="password" type="password" placeholder="At least 8 characters" minLength="8" required />
            </label>

            <label className="terms-row">
              <input name="terms" type="checkbox" required />
              <span>I agree to the Terms of Service and Privacy Policy</span>
            </label>

            {error && <p className="signup-error" role="alert">{error}</p>}
            <button className="create-account" type="submit" disabled={loading}>{loading ? 'Creating...' : 'Create account'}</button>

            <p className="login-link">Already have an account? <a href="#login">Log in</a></p>
          </form>
        )}
      </section>
    </main>
  )
}

export default SignupPage
