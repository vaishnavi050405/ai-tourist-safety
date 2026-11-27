const { DataTypes } = require('sequelize')
const { sequelize } = require('../config/db')

const SupportMessage = sequelize.define('SupportMessage', {
  id: {
    type: DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey: true,
  },
  user_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: false,
  },
  sender_id: {
    type: DataTypes.INTEGER.UNSIGNED,
    allowNull: true,
  },
  sender_role: {
    type: DataTypes.ENUM('tourist', 'admin'),
    allowNull: false,
  },
  read_by_admin: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  message: {
    type: DataTypes.TEXT,
    allowNull: false,
    validate: { notEmpty: true },
  },
}, {
  tableName: 'support_messages',
})

module.exports = SupportMessage