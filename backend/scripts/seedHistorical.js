require('dotenv').config();
const { connectDB } = require('../config/db');
const { Report } = require('../models');

const historicalData = [
  // Sangli Area (User's Current Location)
  {
    title: 'Historical Road Accident Spot',
    description: 'Multiple accidents reported at this intersection over the last 2 years.',
    category: 'accident',
    severity: 'high',
    latitude: 16.8524,
    longitude: 74.5815,
    address: 'Sangli-Miraj Road',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 365) // 1 year ago
  },
  {
    title: 'Reported Pickpocketing Zone',
    description: 'Frequent reports of petty theft in this market area during festive seasons.',
    category: 'theft',
    severity: 'medium',
    latitude: 16.8643,
    longitude: 74.6378,
    address: 'Ganpati Peth Market, Sangli',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 180) // 6 months ago
  },
  {
    title: 'Low Light Area - Harassment Risk',
    description: 'Historical reports of harassment during late evening hours.',
    category: 'harassment',
    severity: 'high',
    latitude: 16.8721,
    longitude: 74.6200,
    address: 'Vishrambag Area',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 90) // 3 months ago
  },
  // Mumbai
  {
    title: 'Cyber Scam Hub',
    description: 'Historical concentration of ATM skimming reports.',
    category: 'scam',
    severity: 'medium',
    latitude: 19.0760,
    longitude: 72.8777,
    address: 'Andheri East, Mumbai',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 400)
  },
  // Delhi
  {
    title: 'High Crime Density Zone',
    description: 'Police records indicate high frequency of snatching incidents.',
    category: 'theft',
    severity: 'critical',
    latitude: 28.6139,
    longitude: 77.2090,
    address: 'Connaught Place, Delhi',
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 200)
  }
];

const seedHistorical = async () => {
  try {
    await connectDB();
    console.log('🌱 Seeding historical safety data...');
    
    for (const data of historicalData) {
      await Report.create(data);
    }
    
    console.log('✅ Successfully seeded historical records.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  }
};

seedHistorical();
