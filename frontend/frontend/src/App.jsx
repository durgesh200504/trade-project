import { useEffect, useState } from 'react'
import './App.css'
import SignupPage from './SignupPage'
import LoginPage from './LoginPage'
import DashboardPage from './DashboardPage'

function App() {
  const [page, setPage] = useState(() => {
    if(window.location.hash === '#signup') return 'signup'
    if(window.location.hash === '#login') return 'login'
    if(window.location.hash === '#dashboard') return 'dashboard'
    return 'home'
  })
  const [signupValue, setSignupValue] = useState('')

  useEffect(() => {
    const handleHashChange = () => {
      if(window.location.hash === '#signup') setPage('signup')
      else if(window.location.hash === '#login') setPage('login')
      else if(window.location.hash === '#dashboard') setPage('dashboard')
      else setPage('home')
    }

    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  const openSignup = (value = '') => {
    setSignupValue(value)
    window.location.hash = 'signup'
  }

  const openLogin = () => {
    window.location.hash = 'login'
  }

  const openHome = () => {
    window.location.hash = ''
  }

  const openDashboard = () => {
    window.location.hash = 'dashboard'
  }

  if (page === 'signup') {
    return <SignupPage initialValue={signupValue} onBack={openHome} onDashboard={openDashboard} />
  }

  if (page === 'login') {
    return <LoginPage onBack={openHome} onSignup={() => openSignup()} onDashboard={openDashboard} />
  }

  if (page === 'dashboard') {
    return <DashboardPage onBack={openHome} />
  }

  return (
    <main className="landing">
      <header className="app-header">
        <a className="brand" href="#" aria-label="StockWatch home" onClick={(event) => { event.preventDefault(); openHome() }}>
          <span className="brand-mark">SW</span>
          <span>StockWatch</span>
        </a>

        <nav className="nav-links" aria-label="Main navigation">
          <a className="active" href="#">Explore</a>
          <a href="#">Prices</a>
          <a href="#">Why StockWatch</a>
          <a href="#">Earn</a>
          <a href="#">Support</a>
        </nav>

        <div className="header-actions">
          <a className="login" href="#login" onClick={(event) => { event.preventDefault(); openLogin() }}>Login</a>
          <a className="signup" href="#signup" onClick={(event) => { event.preventDefault(); openSignup() }}>Sign up</a>
        </div>
      </header>

      <section className="hero">
        <h1>Your Gateway to the<br />BSE Market</h1>
        <p>
          Follow the Indian stock market with clear, timely price data.<br />
          Explore BSE stocks and keep the latest prices close at hand.
        </p>

        <form className="signup-form" onSubmit={(event) => {
          event.preventDefault()
          openSignup(event.currentTarget.elements.contact.value)
        }}>
          <input name="contact" type="text" aria-label="Email or phone number" placeholder="Email/Phone Number" />
          <button type="submit">Sign up</button>
        </form>

        <section className="features" aria-label="StockWatch features">
          <article className="feature-card">
            <span className="feature-icon feature-icon-green" aria-hidden="true">↗</span>
            <h2>BSE market data</h2>
            <p>Explore stock prices and trade data from the BSE in one place.</p>
          </article>
          <article className="feature-card">
            <span className="feature-icon feature-icon-blue" aria-hidden="true">◷</span>
            <h2>Clear price view</h2>
            <p>Scan symbols and their latest prices in a clean, easy-to-read layout.</p>
          </article>
          <article className="feature-card">
            <span className="feature-icon feature-icon-purple" aria-hidden="true">◈</span>
            <h2>Your market dashboard</h2>
            <p>Sign in to bring market data together in your personal dashboard.</p>
          </article>
        </section>
      </section>
    </main>
  )
}

export default App
