/**
 * scripts/addTripPreferenceColumns.js
 *
 * Safe migration: adds ALL columns missing from the `trips` table.
 * Covers:
 *   - JSON columns: preferences, budget_breakdown, generation_metadata
 *   - Preference/form fields: travel_style, interests, food_preferences,
 *     accommodation, activity_preferences, pace, travel_time
 *
 * Usage:  node scripts/addTripPreferenceColumns.js
 * Safe to run multiple times – skips columns that already exist.
 */
require('dotenv').config()
const { sequelize } = require('../config/db')

const DB = process.env.DB_NAME

async function addColumnIfMissing(column, definition) {
  const [[row]] = await sequelize.query(
    `SELECT COUNT(*) AS cnt FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'trips' AND COLUMN_NAME = ?`,
    { replacements: [DB, column] }
  )
  if (Number(row.cnt) > 0) {
    console.log(`  skip  : ${column} (already exists)`)
    return
  }
  await sequelize.query(`ALTER TABLE \`trips\` ADD COLUMN \`${column}\` ${definition}`)
  console.log(`  added : ${column}`)
}

;(async () => {
  try {
    await sequelize.authenticate()
    console.log('Connected to MySQL – ' + DB + '\nAdding missing columns to `trips`...\n')

    // ── JSON columns (were missing from initial table creation) ──────────────
    await addColumnIfMissing('preferences',          "JSON DEFAULT (JSON_OBJECT()) AFTER `logistics`")
    await addColumnIfMissing('budget_breakdown',     "JSON DEFAULT (JSON_OBJECT()) AFTER `preferences`")
    await addColumnIfMissing('generation_metadata',  "JSON DEFAULT (JSON_OBJECT()) AFTER `budget_breakdown`")

    // ── Preference / form fields ──────────────────────────────────────────────
    await addColumnIfMissing('travel_style',         "VARCHAR(50)  DEFAULT 'balanced'    AFTER `alerts`")
    await addColumnIfMissing('interests',            "VARCHAR(255) DEFAULT NULL          AFTER `travel_style`")
    await addColumnIfMissing('food_preferences',     "VARCHAR(255) DEFAULT NULL          AFTER `interests`")
    await addColumnIfMissing('accommodation',        "VARCHAR(50)  DEFAULT 'mid-range'   AFTER `food_preferences`")
    await addColumnIfMissing('activity_preferences', "VARCHAR(255) DEFAULT NULL          AFTER `accommodation`")
    await addColumnIfMissing('pace',                 "VARCHAR(50)  DEFAULT 'comfortable' AFTER `activity_preferences`")
    await addColumnIfMissing('travel_time',          "VARCHAR(50)  DEFAULT 'Morning'     AFTER `pace`")

    console.log('\nMigration complete - all columns present.')
    process.exit(0)
  } catch (err) {
    console.error('Migration failed:', err.message)
    process.exit(1)
  }
})()
