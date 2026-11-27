import { Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { MdShield, MdLocationOn, MdAnalytics, MdSos, MdFlightTakeoff, MdGroup, MdArrowForward, MdStar } from 'react-icons/md'
import './Landing.css'

const features = [
  {
    icon: <MdShield />,
    color: 'purple',
    title: 'AI Safety Scoring',
    desc: 'Real-time safety scores powered by machine learning — analyzing crime rates, weather, and local alerts.',
  },
  {
    icon: <MdLocationOn />,
    color: 'teal',
    title: 'Live Safety Map',
    desc: 'Interactive Leaflet map with color-coded hazard zones, safe routes, and emergency services.',
  },
  {
    icon: <MdAnalytics />,
    color: 'orange',
    title: 'Risk Analysis',
    desc: 'Deep AI risk prediction for your destinations with actionable safety recommendations.',
  },
  {
    icon: <MdSos />,
    color: 'red',
    title: 'One-Tap SOS',
    desc: 'Instant emergency alerts to local authorities and your saved contacts with GPS coordinates.',
  },
  {
    icon: <MdFlightTakeoff />,
    color: 'blue',
    title: 'Smart Trip Planner',
    desc: 'AI-powered itinerary builder that routes you through the safest paths to your destination.',
  },
  {
    icon: <MdGroup />,
    color: 'green',
    title: 'Community Reports',
    desc: 'Real tourist reports — verified, upvoted, and geotagged for trustworthy local insights.',
  },
]

const stats = [
  { value: '50K+', label: 'Tourists Protected' },
  { value: '120+', label: 'Cities Covered' },
  { value: '99.2%', label: 'SOS Success Rate' },
  { value: '4.9★', label: 'App Rating' },
]

const testimonials = [
  {
    name: 'Priya Sharma',
    country: 'India',
    avatar: 'P',
    text: 'TourSafe AI warned me about a risky area in Rome before I even left my hotel. Incredible technology!',
    stars: 5,
  },
  {
    name: 'James Mitchell',
    country: 'USA',
    avatar: 'J',
    text: 'The SOS feature literally got me help within minutes when I had a medical emergency in Thailand.',
    stars: 5,
  },
  {
    name: 'Aiko Tanaka',
    country: 'Japan',
    avatar: 'A',
    text: 'Community reports gave me real, trusted insights. No more relying on outdated travel blogs!',
    stars: 5,
  },
]

export default function Landing() {
  const [currentLocation, setCurrentLocation] = useState('Detecting Location...')
  const [currentWeather, setCurrentWeather] = useState('Loading...')

  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          try {
            const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`);
            const data = await res.json();
            const locName = data.locality || data.city || data.principalSubdivision || 'Your location';
            setCurrentLocation(`${locName}, ${data.countryName || ''} — Active Monitoring`);
            
            // Fetch Weather
            try {
              const wRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current_weather=true`);
              const wData = await wRes.json();
              if (wData && wData.current_weather) {
                const codes = { 0: 'Clear Sky', 1: 'Mainly Clear', 2: 'Partly Cloudy', 3: 'Overcast' };
                const desc = codes[wData.current_weather.weathercode] || 'Cloudy';
                setCurrentWeather(`${wData.current_weather.temperature}°C, ${desc}`);
              }
            } catch { setCurrentWeather('Unavailable'); }

          } catch (error) {
            setCurrentLocation(`${latitude.toFixed(2)}, ${longitude.toFixed(2)} — Active Monitoring`);
          }
        },
        () => setCurrentLocation("Location access denied")
      );
    } else {
      setCurrentLocation("Location not supported");
    }
  }, [])

  return (
    <div className="landing">
      {/* NAVBAR */}
      <nav className="landing-nav">
        <div className="container">
          <div className="nav-inner">
            <div className="nav-logo">
              <span className="logo-icon-sm"><MdShield /></span>
              TourSafe <span>AI</span>
            </div>
            <div className="nav-links">
              <a href="#features">Features</a>
              <a href="#stats">Stats</a>
              <a href="#testimonials">Reviews</a>
            </div>
            <div className="nav-actions">
              <Link to="/login" className="btn btn-secondary btn-sm">Login</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Get Started</Link>
            </div>
          </div>
        </div>
      </nav>

      {/* HERO */}
      <section className="hero">
        <div className="hero-bg-orbs">
          <div className="orb orb-1" />
          <div className="orb orb-2" />
          <div className="orb orb-3" />
        </div>
        <div className="container">
          <div className="hero-content animate-fadeInUp">
            <div className="hero-badge">
              <span className="badge-dot" />
              AI-Powered Travel Safety Platform
            </div>
            <h1 className="hero-title">
              Travel Smarter.<br />
              Stay <span className="hero-highlight">Safer</span>.<br />
              Explore <span className="hero-highlight-teal">Fearlessly</span>.
            </h1>
            <p className="hero-desc">
              Real-time AI safety analysis, live hazard maps, one-tap SOS, and community-driven
              insights — your complete travel guardian in one powerful app.
            </p>
            <div className="hero-actions">
              <Link to="/register" className="btn btn-primary btn-lg">
                Start for Free <MdArrowForward />
              </Link>
              <Link to="/login" className="btn btn-secondary btn-lg">
                Sign In
              </Link>
            </div>
            <div className="hero-trust">
              <div className="trust-avatars">
                {['A','B','C','D','E'].map(l => (
                  <div key={l} className="trust-avatar">{l}</div>
                ))}
              </div>
              <span>Trusted by <strong>50,000+</strong> travelers worldwide</span>
            </div>
          </div>

          {/* Hero card preview */}
          <div className="hero-card animate-fadeInUp" style={{ animationDelay: '0.2s' }}>
            <div className="hero-preview-card">
              <div className="preview-header">
                <span className="preview-dot red" />
                <span className="preview-dot yellow" />
                <span className="preview-dot green" />
                <span className="preview-title">Safety Dashboard</span>
              </div>
              <div className="preview-body">
                <div className="preview-score-ring">
                  <svg viewBox="0 0 120 120" width="120" height="120">
                    <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(108,99,255,0.1)" strokeWidth="10"/>
                    <circle cx="60" cy="60" r="50" fill="none" stroke="url(#scoreGrad)" strokeWidth="10"
                      strokeDasharray="251" strokeDashoffset="63" strokeLinecap="round"
                      transform="rotate(-90 60 60)"/>
                    <defs>
                      <linearGradient id="scoreGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#6c63ff"/>
                        <stop offset="100%" stopColor="#00d4aa"/>
                      </linearGradient>
                    </defs>
                    <text x="60" y="55" textAnchor="middle" fill="#f0f2ff" fontSize="22" fontWeight="700">75</text>
                    <text x="60" y="72" textAnchor="middle" fill="#a0a8c0" fontSize="10">Safe</text>
                  </svg>
                </div>
                <div className="preview-stats">
                  <div className="preview-stat">
                    <span className="ps-dot" style={{background:'#2ed573'}}/>
                    <span>Low Crime Zone</span>
                  </div>
                  <div className="preview-stat">
                    <span className="ps-dot" style={{background:'#ffc107'}}/>
                    <span>Moderate Traffic</span>
                  </div>
                  <div className="preview-stat">
                    <span className="ps-dot" style={{background:'#6c63ff'}}/>
                    <span>Weather: {currentWeather}</span>
                  </div>
                </div>
                <div className="preview-location">
                  <MdLocationOn style={{color:'var(--primary)'}}/>
                  <span>{currentLocation}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="stats-section" id="stats">
        <div className="container">
          <div className="stats-row">
            {stats.map((s, i) => (
              <div key={i} className="stat-pill animate-fadeInUp" style={{ animationDelay: `${i * 0.1}s` }}>
                <span className="stat-pill-value">{s.value}</span>
                <span className="stat-pill-label">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="features-section" id="features">
        <div className="container">
          <div className="features-header text-center">
            <p className="eyebrow">Core Features</p>
            <h2 className="section-title-lg">Everything You Need to Travel Safe</h2>
            <p className="section-desc">Powered by advanced ML models trained on millions of travel data points</p>
          </div>
          <div className="features-grid">
            {features.map((f, i) => (
              <div key={i} className={`feature-card feature-${f.color} animate-fadeInUp`}
                style={{ animationDelay: `${i * 0.1}s` }}>
                <div className={`feature-icon feature-icon-${f.color}`}>{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="testimonials-section" id="testimonials">
        <div className="container">
          <div className="text-center" style={{marginBottom: '48px'}}>
            <p className="eyebrow">Testimonials</p>
            <h2 className="section-title-lg">Loved by Travelers Worldwide</h2>
          </div>
          <div className="testimonials-grid">
            {testimonials.map((t, i) => (
              <div key={i} className="testimonial-card animate-fadeInUp" style={{ animationDelay: `${i * 0.15}s` }}>
                <div className="t-stars">
                  {Array(t.stars).fill(0).map((_, j) => <MdStar key={j} style={{color:'#ffc107'}}/>)}
                </div>
                <p className="t-text">"{t.text}"</p>
                <div className="t-author">
                  <div className="t-avatar">{t.avatar}</div>
                  <div>
                    <p className="t-name">{t.name}</p>
                    <p className="t-country">{t.country}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <div className="container">
          <div className="cta-card">
            <div className="cta-orb" />
            <h2>Ready to Travel with Confidence?</h2>
            <p>Join 50,000+ travelers who rely on TourSafe AI every day.</p>
            <Link to="/register" className="btn btn-primary btn-lg">
              Get Started Free <MdArrowForward />
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="landing-footer">
        <div className="container">
          <div className="footer-inner">
            <div className="nav-logo" style={{fontSize:'1.1rem'}}>
              <span className="logo-icon-sm"><MdShield /></span>
              TourSafe <span>AI</span>
            </div>
            <p>© 2025 TourSafe AI. Built as B.Tech Final Year Project.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
