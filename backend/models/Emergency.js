const { DataTypes } = require('sequelize')
const { sequelize } = require('../config/db')

const Emergency = sequelize.define('Emergency', {
  id: {
    type:          DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey:    true,
  },
  user_id: {
    type:      DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
  },
  type: {
    type:         DataTypes.ENUM('sos', 'medical', 'police', 'fire', 'accident', 'lost'),
    defaultValue: 'sos',
  },
  latitude:  { type: DataTypes.DECIMAL(10, 7), allowNull: false },
  longitude: { type: DataTypes.DECIMAL(10, 7), allowNull: false },
  address:   { type: DataTypes.STRING(255), defaultValue: null },
  message:   { type: DataTypes.TEXT, defaultValue: 'Emergency SOS triggered' },
  status: {
    type:         DataTypes.ENUM('pending', 'dispatched', 'in_progress', 'resolved', 'cancelled'),
    defaultValue: 'pending',
  },
  assigned_team:   { type: DataTypes.STRING(100), defaultValue: null },
  nearby_services: { type: DataTypes.JSON, defaultValue: [] },
  responder_note:  { type: DataTypes.TEXT, defaultValue: null },
  resolved_at:     { type: DataTypes.DATE, defaultValue: null },
}, {
  tableName: 'emergencies',
  indexes: [
    { fields: ['user_id'] },
    { fields: ['status'] },
    { fields: ['latitude', 'longitude'] },
  ],
})

module.exports = Emergency
