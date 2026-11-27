const { DataTypes } = require('sequelize')
const { sequelize } = require('../config/db')

const AdminAlert = sequelize.define('AdminAlert', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },
  title: {
    type: DataTypes.STRING(160),
    allowNull: false,
    validate: { notEmpty: true },
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  severity: {
    type: DataTypes.ENUM('info', 'warning', 'critical'),
    allowNull: false,
    defaultValue: 'warning',
  },
  target_zone: {
    type: DataTypes.STRING(160),
    allowNull: true,
  },
  visible_to_tourists: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
  created_by: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
    references: { model: 'users', key: 'id' },
    onDelete: 'SET NULL',
  },
}, {
  tableName: 'admin_alerts',
  indexes: [{ fields: ['visible_to_tourists', 'created_at'] }],
})

module.exports = AdminAlert