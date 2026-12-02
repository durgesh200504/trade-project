import { useEffect, useState } from 'react'
import './DashboardPage.css'

function getStockRows(payload) {
  const rows = Array.isArray(payload)
    ? payload
    : payload && typeof payload === 'object'
      ? payload.trades ?? payload.data ?? payload.stocks ?? payload.quotes
      : []

  if (!Array.isArray(rows)) return getStockRows(rows)

  const latestBySymbol = new Map()
  rows.forEach((row) => {
    const price = Number(row?.basePrice ?? row?.price)
    if (typeof row?.symbol !== 'string' || !row.symbol.trim() || !Number.isFinite(price)) return

    const timestamp = Date.parse(row.timestamp || '') || 0
    const existing = latestBySymbol.get(row.symbol)
    if (!existing || timestamp >= existing.timestamp) {
      latestBySymbol.set(row.symbol, { symbol: row.symbol, basePrice: price, timestamp })
    }
  })

  return [...latestBySymbol.values()]
}

async function consumeDashboardStream(response, onEvent) {
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  const dispatch = (frame) => {
    let event = 'message'
    const data = []

    frame.split(/\r?\n/).forEach((line) => {
      if (line.startsWith('event:')) event = line.slice(6).trim()
      if (line.startsWith('data:')) data.push(line.slice(5).trim())
    })

    if (data.length > 0) onEvent(event, JSON.parse(data.join('\n')))
  }

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const frames = buffer.split(/\r?\n\r?\n/)
      buffer = frames.pop() || ''
      frames.forEach(dispatch)
    }

    if (buffer.trim()) dispatch(buffer)
  } finally {
    reader.releaseLock()
  }
}

function DashboardPage({ onBack }) {
  const [dashboard, setDashboard] = useState(null)
  const [stocks, setStocks] = useState([])
  const [pulling, setPulling] = useState(false)
  const [updatedAt, setUpdatedAt] = useState('')
  const [error, setError] = useState(() => (
    localStorage.getItem('stockwatch_token')
      ? ''
      : 'Authentication required. Create an account or log in first.'
  ))
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('stockwatch_token')))

  useEffect(() => {
    const token = localStorage.getItem('stockwatch_token')
    if (!token) return

    const controller = new AbortController()
    let active = true

    const connectDashboard = async () => {
      try {
        const response = await fetch('/api/dashboard/stream', {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        })
        if (!response.ok) {
          const responseText = await response.text()
          let message = responseText
          try {
            message = JSON.parse(responseText).error || responseText
          } catch {
            // Keep the response text when the server does not return JSON.
          }
          throw new Error(message || 'Unable to connect to the dashboard')
        }

        if (!response.body) throw new Error('The dashboard event stream is unavailable')

        await consumeDashboardStream(response, (event, payload) => {
          if (!active) return

          if (event === 'snapshot') {
            setDashboard(payload)
            setStocks(getStockRows(payload.data))
            setError('')
            setLoading(false)
          } else if (event === 'pull-started') {
            setPulling(true)
            setError('')
          } else if (event === 'trades') {
            setStocks(getStockRows(payload.data))
            setPulling(false)
            setUpdatedAt(new Date().toLocaleTimeString())
          } else if (event === 'pull-error') {
            setPulling(false)
            setError(payload.error || 'The BSE data pull failed')
          }
        })

        if (active && !controller.signal.aborted) {
          setLoading(false)
          setPulling(false)
          setError('The live updates connection was closed')
        }
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(requestError.message)
          setLoading(false)
          setPulling(false)
        }
      }
    }

    connectDashboard()
    return () => {
      active = false
      controller.abort()
    }
  }, [])

  return (
    <main className="dashboard-page">
      <aside className="dashboard-sidebar">
        <button className="dashboard-brand" type="button" onClick={onBack}>
          <span className="brand-mark">SW</span>
          <span>StockWatch</span>
        </button>
        <nav className="dashboard-nav" aria-label="Dashboard navigation">
          <button className="selected" type="button"><span>⌂</span> Overview</button>
          <button type="button"><span>◫</span> Markets</button>
          <button type="button"><span>⌁</span> Portfolio</button>
          <button type="button"><span>◷</span> Activity</button>
        </nav>
      </aside>

      <section className="dashboard-content">
        <header className="dashboard-header">
          <div>
            <small>Dashboard</small>
            <h1>Welcome back{dashboard?.name ? `, ${dashboard.name.split(' ')[0]}` : ''}</h1>
          </div>
          <div className="dashboard-user">
            <span className="status-dot"></span>
            <span>{dashboard?.email || 'StockWatch account'}</span>
          </div>
        </header>

        {loading ? (
          <div className="dashboard-state">Connecting to live market updates...</div>
        ) : error && !dashboard ? (
          <div className="dashboard-state dashboard-error" role="alert">
            <h2>Dashboard unavailable</h2>
            <p>{error}</p>
            <button type="button" onClick={onBack}>Return to signup</button>
          </div>
        ) : (
          <section className="stocks-section" aria-labelledby="stocks-heading">
            <header className="stocks-heading">
              <div>
                <small>Market watch</small>
                <h2 id="stocks-heading">BSE stocks</h2>
              </div>
              <span className="stock-count">{stocks.length} symbols</span>
            </header>
            {pulling && <p className="dashboard-notice">BSE pull in progress. New trades will appear here automatically.</p>}
            {updatedAt && <p className="dashboard-updated">Updated at {updatedAt}</p>}
            {error && <p className="dashboard-alert" role="alert">{error}</p>}
            <div className="stocks-grid">
              {stocks.length === 0 && (
                <p className="dashboard-empty">No trades have been pulled yet. Waiting for the first batch.</p>
              )}
              {stocks.map((stock, index) => (
                <article className="stock-card" key={`${stock.symbol}-${index}`}>
                  <div className={`stock-symbol symbol-tone-${index % 6}`}>
                    {stock.symbol.slice(0, 2)}
                  </div>
                  <div className="stock-details">
                    <h3>{stock.symbol}</h3>
                    <span>PRICE</span>
                  </div>
                  <strong className="stock-price">
                    ₹{stock.basePrice.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                  </strong>
                </article>
              ))}
            </div>
          </section>
        )}
      </section>
    </main>
  )
}

export default DashboardPage
