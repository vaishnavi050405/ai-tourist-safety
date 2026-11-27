require('dotenv').config()
const { sequelize } = require('../config/db')

async function updateSchema() {
  try {
    await sequelize.authenticate()
    console.log('Connected to MySQL...')

    await sequelize.query(
      "ALTER TABLE emergencies MODIFY COLUMN status ENUM('pending','dispatched','in_progress','resolved','cancelled') DEFAULT 'pending';"
    )
    console.log('✅ Altered status ENUM successfully')

    try {
      await sequelize.query(
        "ALTER TABLE emergencies ADD COLUMN assigned_team VARCHAR(100) NULL DEFAULT NULL AFTER status;"
      )
      console.log('✅ Added assigned_team column')
    } catch (e) {
      if (e.message.includes('Duplicate column')) {
        console.log('ℹ️ assigned_team column already exists')
      } else {
        console.log('Note on assigned_team:', e.message)
      }
    }

    console.log('Schema migration complete.')
    process.exit(0)
  } catch (err) {
    console.error('Migration failed:', err)
    process.exit(1)
  }
}

updateSchema()
