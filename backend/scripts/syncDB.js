/**
 * scripts/syncDB.js
 *
 * Usage:
 *   npm run db:sync          → safe alter (add new columns, keep data)
 *   npm run db:sync -- --force → DROP all tables and recreate fresh (⚠️ wipes data)
 */
require('dotenv').config()
const { sequelize, User, SafetyZone, Emergency, Trip } = require('../models')

const force = process.argv.includes('--force')

  ; (async () => {
    try {
      await sequelize.authenticate()
      console.log('✅  Connected to MySQL —', process.env.DB_NAME)

      if (force) {
        console.log('⚠️   --force: disabling FK checks & dropping all tables...')
        await sequelize.query('SET FOREIGN_KEY_CHECKS = 0')
        // Drop every table in the DB regardless of FK dependencies
        const [tables] = await sequelize.query(
          `SELECT table_name FROM information_schema.tables
         WHERE table_schema = '${process.env.DB_NAME}'`
        )
        for (const row of tables) {
          const t = row.table_name || row.TABLE_NAME
          await sequelize.query(`DROP TABLE IF EXISTS \`${t}\``)
          console.log(`   dropped: ${t}`)
        }
        await sequelize.query('SET FOREIGN_KEY_CHECKS = 1')
        console.log('✅  All tables dropped')
      }

      await sequelize.sync({ force: false, alter: !force })
      console.log('✅  All tables synced successfully')
      process.exit(0)
    } catch (err) {
      console.error('❌  Sync failed:', err.message)
      process.exit(1)
    }
  })()
