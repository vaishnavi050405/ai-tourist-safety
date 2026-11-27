const { DataTypes } = require('sequelize')
const { sequelize } = require('../config/db')

const SafetyZone = sequelize.define('SafetyZone', {
  id: {
    type:          DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey:    true,
  },
  name: {
    type:      DataTypes.STRING(120),
    allowNull: false,
  },
  latitude:  { type: DataTypes.DECIMAL(10, 7), allowNull: false },
  longitude: { type: DataTypes.DECIMAL(10, 7), allowNull: false },
  risk_level: {
    type:         DataTypes.ENUM('low', 'moderate', 'high', 'critical'),
    defaultValue: 'low',
  },
  risk_score: {
    type:         DataTypes.TINYINT.UNSIGNED,
    defaultValue: 0,
    validate:     { min: 0, max: 100 },
  },
  hazard_types:  { type: DataTypes.JSON, defaultValue: [] },
  description:   { type: DataTypes.TEXT, defaultValue: null },
  report_count:  { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0 },
  is_active:     { type: DataTypes.BOOLEAN, defaultValue: true },
  last_updated:  { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
}, {
  tableName: 'safety_zones',
  indexes: [
    { fields: ['risk_level'] },
    { fields: ['latitude', 'longitude'] },
  ],
})

module.exports = SafetyZone
