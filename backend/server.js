// server.js
require('dotenv').config()
const express      = require('express')
const cors         = require('cors')
const helmet       = require('helmet')
const morgan       = require('morgan')
const rateLimit    = require('express-rate-limit')
const path         = require('path')

const { connectDB } = require('./config/db')
const errorHandler  = require('./middleware/errorHandler')

// ── Route imports ────────────────────────────────────
const authRoutes      = require('./routes/authRoutes')
const userRoutes      = require('./routes/userRoutes')
const safetyRoutes    = require('./routes/safetyRoutes')
const emergencyRoutes = require('./routes/emergencyRoutes')
const travelRoutes    = require('./routes/travelRoutes')

const aiRoutes        = require('./routes/aiRoutes')
const adminRoutes     = require('./routes/adminRoutes')
const supportRoutes   = require('./routes/supportRoutes')
const adminSupportRoutes = require('./routes/adminSupportRoutes')

const app  = express()
const PORT = process.env.PORT || 5001

// ── Security & Logging ───────────────────────────────
app.use(helmet())
app.use(morgan(process.env.NODE_ENV === 'development' ? 'dev' : 'combined'))

// ── CORS ─────────────────────────────────────────────
const allowedOrigins = [
  process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3000',
]
app.use(cors({
  origin: (origin, callback) => {
    // allow requests with no origin (mobile apps, curl, Postman)
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true)
    callback(new Error(`CORS blocked: ${origin}`))
  },
  credentials: true,
  methods:     ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
}))

// ── Rate limiting ────────────────────────────────────
app.use('/api/auth', rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 min
  max:      30,
  message:  { success: false, message: 'Too many requests — try again in 15 minutes' },
}))

app.use('/api', rateLimit({
  windowMs: 10 * 60 * 1000,
  max:      300,
  skip:     (req) => req.path === '/health' || req.path.startsWith('/admin'),
}))

// ── Body parsers ─────────────────────────────────────
app.use(express.json({ limit: '5mb' }))
app.use(express.urlencoded({ extended: true }))

// ── Static uploads ───────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

// ── Health check ─────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    service: 'TouristSafety API',
    db:      'MySQL — TouristSafety_db',
    version: '1.0.0',
    uptime:  `${Math.floor(process.uptime())}s`,
    time:    new Date().toISOString(),
  })
})

// ── API Routes ───────────────────────────────────────
app.use('/api/auth',      authRoutes)
app.use('/api/user',      userRoutes)
app.use('/api/safety',    safetyRoutes)
app.use('/api/emergency', emergencyRoutes)
app.use('/api/travel',    travelRoutes)
app.use('/api/admin',     adminRoutes)
app.use('/api/admin/support', adminSupportRoutes)
app.use('/api/support',   supportRoutes)

app.use('/api/ai',        aiRoutes)

// ── 404 fallback ─────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` })
})

// ── Global error handler ─────────────────────────────
app.use(errorHandler)

// ── Start ────────────────────────────────────────────
const start = async () => {
  await connectDB()
  require('./models')        // register all models + associations
  const server = app.listen(PORT, () => {
    console.log(`🚀  Server running → http://localhost:${PORT}`)
    console.log(`📋  Health check  → http://localhost:${PORT}/api/health`)
    console.log(`ℹ️   To sync schema: cd backend && npm run db:sync`)
  })

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Stop the existing backend before starting another one.`)
      process.exit(1)
    }
    console.error('Backend server error:', err)
  })
}

start().catch((err) => {
  console.error('Backend startup failed:', err.message)
  process.exitCode = 1
})
