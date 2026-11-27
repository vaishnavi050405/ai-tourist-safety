const test = require('node:test')
const assert = require('node:assert/strict')
const { haversineKm } = require('./tripPlannerService')

test('calculates a realistic distance between coordinates', () => {
  const distance = haversineKm({ lat: 28.6139, lng: 77.2090 }, { lat: 19.0760, lng: 72.8777 })
  assert.ok(distance > 1100 && distance < 1200)
})