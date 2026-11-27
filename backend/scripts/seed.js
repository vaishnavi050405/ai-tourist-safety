/**
 * scripts/seed.js
 * Seeds TouristSafety_db with sample safety zones and an admin user.
 * Run: `npm run db:seed`
 */
require('dotenv').config()
const { sequelize, User, SafetyZone } = require('../models')

const safetyZones = [
  { name: 'Connaught Place, Delhi',     latitude: 28.6315, longitude: 77.2167, risk_level: 'moderate', risk_score: 52, hazard_types: ['theft', 'scam'],         description: 'Busy commercial hub with pickpocket risk' },
  { name: 'Marina Beach, Chennai',      latitude: 13.0475, longitude: 80.2824, risk_level: 'low',      risk_score: 25, hazard_types: ['drowning'],              description: 'Popular beach; strong currents near rocks' },
  { name: 'Brigade Road, Bangalore',    latitude: 12.9716, longitude: 77.6037, risk_level: 'low',      risk_score: 18, hazard_types: ['traffic'],               description: 'Busy shopping street; safe overall' },
  { name: 'Dharavi, Mumbai',            latitude: 19.0400, longitude: 72.8540, risk_level: 'high',     risk_score: 74, hazard_types: ['theft', 'harassment'],   description: 'Dense area; travel with a guide' },
  { name: 'Amber Fort Road, Jaipur',    latitude: 26.9855, longitude: 75.8513, risk_level: 'moderate', risk_score: 45, hazard_types: ['scam', 'traffic'],       description: 'Tourist route; watch for tuk-tuk scams' },
  { name: 'Goa Beach Strip, Calangute', latitude: 15.5435, longitude: 73.7517, risk_level: 'low',      risk_score: 20, hazard_types: ['theft'],                 description: 'Popular beach strip; secure valuables' },
  { name: 'Paharganj, Delhi',           latitude: 28.6448, longitude: 77.2099, risk_level: 'high',     risk_score: 70, hazard_types: ['theft', 'scam', 'drugs'], description: 'Budget traveller hub; stay alert at night' },
  { name: 'Hampi Ruins, Karnataka',     latitude: 15.3350, longitude: 76.4600, risk_level: 'low',      risk_score: 12, hazard_types: ['terrain'],               description: 'UNESCO site; rocky terrain, minimal crime' },
]

;(async () => {
  try {
    await sequelize.authenticate()
    console.log('✅  Connected — seeding TouristSafety_db...')

    await sequelize.sync({ alter: true })

    // Seed safety zones (skip if already present)
    for (const zone of safetyZones) {
      await SafetyZone.findOrCreate({ where: { name: zone.name }, defaults: zone })
    }
    console.log(`✅  ${safetyZones.length} safety zones seeded`)

    // Seed admin user
    const [admin, created] = await User.findOrCreate({
      where:    { email: 'admin@touristsafety.com' },
      defaults: {
        name:     'Admin',
        email:    'admin@touristsafety.com',
        password: 'Admin@12345',
        role:     'admin',
      },
    })
    console.log(created ? '✅  Admin user created' : 'ℹ️   Admin user already exists')
    console.log('   Email:    admin@touristsafety.com')
    console.log('   Password: Admin@12345')

    process.exit(0)
  } catch (err) {
    console.error('❌  Seed failed:', err)
    process.exit(1)
  }
})()
