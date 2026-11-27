const { DataTypes } = require('sequelize')
const { sequelize } = require('../config/db')

const Trip = sequelize.define('Trip', {
  id: {
    type:          DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey:    true,
  },
  user_id: {
    type:      DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
  },
  title:       { type: DataTypes.STRING(150), allowNull: false },
  destination: { type: DataTypes.STRING(150), allowNull: false },
  origin:      { type: DataTypes.STRING(150), defaultValue: null },
  start_date:  { type: DataTypes.DATEONLY,    allowNull: false },
  end_date:    { type: DataTypes.DATEONLY,    allowNull: false },
  travelers:   { type: DataTypes.TINYINT.UNSIGNED, defaultValue: 1 },
  budget:      { type: DataTypes.DECIMAL(12, 2), defaultValue: null },
  currency:    { type: DataTypes.STRING(5), defaultValue: 'USD' },
  transport_mode: { type: DataTypes.STRING(50), defaultValue: 'Bus' },
  best_route:     { type: DataTypes.TEXT, defaultValue: null },
  ticket_info:    { type: DataTypes.TEXT, defaultValue: null },
  travel_time:    { type: DataTypes.STRING(50), defaultValue: 'Morning' },
  suggested_places: { type: DataTypes.JSON, defaultValue: [] },
  status: {
    type:         DataTypes.ENUM('planned', 'ongoing', 'completed', 'cancelled'),
    defaultValue: 'planned',
  },
  safety_score: {
    type:      DataTypes.TINYINT.UNSIGNED,
    defaultValue: null,
    validate:  { min: 0, max: 100 },
  },
  risk_level: {
    type:      DataTypes.ENUM('low', 'moderate', 'high', 'critical'),
    defaultValue: null,
  },
  ai_recommendations: { type: DataTypes.JSON, defaultValue: [] },
  itinerary:          { type: DataTypes.JSON, defaultValue: [] },
  logistics:          { type: DataTypes.JSON, defaultValue: {} },
  preferences:        { type: DataTypes.JSON, defaultValue: {} },
  budget_breakdown:   { type: DataTypes.JSON, defaultValue: {} },
  generation_metadata:{ type: DataTypes.JSON, defaultValue: {} },
  alerts:             { type: DataTypes.JSON, defaultValue: [] },

  // Preference fields from the trip planner form
  travel_style:         { type: DataTypes.STRING(50),  defaultValue: 'balanced' },
  interests:            { type: DataTypes.STRING(255), defaultValue: null },
  food_preferences:     { type: DataTypes.STRING(255), defaultValue: null },
  accommodation:        { type: DataTypes.STRING(50),  defaultValue: 'mid-range' },
  activity_preferences: { type: DataTypes.STRING(255), defaultValue: null },
  pace:                 { type: DataTypes.STRING(50),  defaultValue: 'comfortable' },
}, {
  tableName: 'trips',
  indexes: [
    { fields: ['user_id'] },
    { fields: ['status'] },
  ],
})

module.exports = Trip
