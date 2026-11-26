import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { isConfigured, supabase } from '../lib/supabase'
import { initials, nf } from '../lib/format'
import '../welcome.css'

interface Landing {
  total_sessions: number
  total_spent: number
  total_coffees: number
  freeloaders: { name: string; net: number }[]
  last_payers: { name: string; streak: number }[]
}

export default function Welcome() {
  const [data, setData] = useState<Landing | null>(null)

  useEffect(() => {
    document.title = 'Cagatori — Chi non paga, si ricorda.'
    if (!isConfigured) return
    supabase.rpc('landing_stats').then(({ data: d }) => d && setData(d as Landing))
  }, [])

  const totalSessions = data?.total_sessions ?? 0
  const totalSpent = Number(data?.total_spent ?? 0)
  const totalCoffees = data?.total_coffees ?? 0
  const freeloaders = data?.freeloaders ?? []
  const maxNet = freeloaders[0]?.net ?? 1
  const lastPayers = (data?.last_payers ?? []).map((p) => ({ ...p, initials: initials(p.name).toUpperCase(), chances: 1 + p.streak }))

  return (
    <div className="welcome">
      <header>
        <div className="wrap">
          <span className="logo-mark">☕ Caga<span>tori</span></span>
          <Link to="/login" className="btn-nav">Login →</Link>
        </div>
      </header>

      <section className="hero">
        <div className="wrap">
          <p className="hero-eyebrow">office coffee tracker</p>
          <h1>Caga<span style={{ color: 'var(--caramel)' }}>tori</span></h1>
          <p className="tagline">Chi non paga, si ricorda.</p>
          <p className="hero-sub">
            The <strong>only app</strong> built to settle the most burning question in the office: <strong>who's been paying more than everyone else?</strong>
            <br />
            <br />
            Named after us. You know who you are.
          </p>

          <div className="stats-strip">
            <div className="stat-cell">
              <div className="stat-num">{totalSessions || '—'}</div>
              <div className="stat-label">coffee runs</div>
            </div>
            <div className="stat-cell">
              <div className="stat-num">€{totalSpent ? nf(totalSpent, 0) : '—'}</div>
              <div className="stat-label">total spent</div>
            </div>
            <div className="stat-cell">
              <div className="stat-num">{totalCoffees || '—'}</div>
              <div className="stat-label">cups consumed</div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <p className="section-label">// last round</p>
          {lastPayers.length > 0 ? (
            <div className="last-payers-board">
              <div className="last-payers-header">
                <span className="header-short">paid last time</span>
                <span className="header-long">paid last time — gets extra chances next game</span>
                <span>chances</span>
              </div>
              {lastPayers.map((p) => (
                <div className="last-payer-row" key={p.name}>
                  <div className="shame-avatar">{p.initials}</div>
                  <div className="last-payer-info">
                    <span className="last-payer-name">{p.name}</span>
                    {p.streak > 1 ? <span className="last-payer-sub">{p.streak} times in a row</span> : null}
                  </div>
                  <span className={`chances-badge ${p.chances > 2 ? 'chances-more' : 'chances-2'}`}>×{p.chances} chances</span>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: 20, textAlign: 'center', color: 'var(--muted)', fontSize: 12, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10 }}>
              No sessions recorded yet.
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <p className="section-label">// hall of freeloaders</p>
          <div className="shame-board">
            <div className="shame-header">
              <span>currently getting away with it</span>
              <span>net gain</span>
            </div>
            {freeloaders.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--muted)', fontSize: 12 }}>Everyone has been paying. Suspicious.</div>
            ) : (
              freeloaders.map((f, i) => (
                <div className="shame-row" key={f.name}>
                  <div className="shame-avatar">{i === 0 ? '💩' : initials(f.name).toUpperCase()}</div>
                  <span className="shame-name-text">{f.name}</span>
                  <div className="shame-bar-wrap">
                    <div className="shame-bar" style={{ width: `${Math.round((f.net / maxNet) * 100)}%` }}></div>
                  </div>
                  <span className="shame-amount">+€{nf(f.net)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <p className="section-label">// what it does</p>
          <div className="features">
            <div className="feature">
              <span className="feature-num">01</span>
              <div className="feature-body">
                <div className="feature-title">The Free Ride Counter™</div>
                <div className="feature-desc">Track exactly how many coffees someone has enjoyed without ever reaching for their wallet. The number is always higher than you think.</div>
              </div>
              <span className="feature-tag">priceless</span>
            </div>
            <div className="feature">
              <span className="feature-num">02</span>
              <div className="feature-body">
                <div className="feature-title">Net Coffee Balance</div>
                <div className="feature-desc">A cold ledger of who's up and who's down. Green means freeloader. Red means you're the saint no one appreciated.</div>
              </div>
              <span className="feature-tag">±€0.00</span>
            </div>
            <div className="feature">
              <span className="feature-num">03</span>
              <div className="feature-body">
                <div className="feature-title">Hall of Martyrs</div>
                <div className="feature-desc">A trophy for whoever spent the most. Because at some point suffering deserves recognition.</div>
              </div>
              <span className="feature-tag">🏆 glory</span>
            </div>
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="wrap">
          <p className="cta-eyebrow">enough stalling</p>
          <p className="cta-headline">
            Find out if <em>you're</em> the cagatore
            <br />
            nobody talks about at lunch.
          </p>
          <Link to="/login" className="btn-login">
            Login &amp; face the truth <span className="blink">_</span>
          </Link>
        </div>
      </section>

      <footer>
        <div className="wrap">
          <span>☕ Cagatori — 2025</span>
          <span>∼ chi non paga, si ricorda ∼</span>
        </div>
      </footer>
    </div>
  )
}
