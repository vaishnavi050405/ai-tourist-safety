const { Sequelize } = require('sequelize')

const DB_RETRY_DELAY_MS = 5000
const RETRYABLE_CONNECTION_ERRORS = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'PROTOCOL_CONNECTION_LOST',
])

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 3306,
    dialect: 'mysql',
    logging: false, // Disabled to prevent terminal spam
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
    define: {
      underscored: true,   // snake_case column names
      freezeTableName: false,
      timestamps: true,
    },
  }
)

const connectDB = async () => {
  const host = process.env.DB_HOST || 'localhost'
  const port = Number.parseInt(process.env.DB_PORT, 10) || 3306

  while (true) {
    try {
      await sequelize.authenticate()
      console.log(`MySQL connected → ${host}:${port} | DB: ${process.env.DB_NAME}`)
      return
    } catch (err) {
      const cause = err.original || err.parent || err
      if (!RETRYABLE_CONNECTION_ERRORS.has(cause.code)) {
        throw err
      }

      console.error(
        `MySQL is unavailable at ${host}:${port} (${cause.code}). ` +
        `Retrying in ${DB_RETRY_DELAY_MS / 1000}s. Check that MySQL is running.`
      )
      await new Promise(resolve => setTimeout(resolve, DB_RETRY_DELAY_MS))
    }
  }
}

module.exports = { sequelize, connectDB }
