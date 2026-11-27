const { DataTypes } = require('sequelize')
const { sequelize } = require('../config/db')
const bcrypt = require('bcryptjs')

const User = sequelize.define('User', {
  id: {
    type:          DataTypes.INTEGER.UNSIGNED,
    autoIncrement: true,
    primaryKey:    true,
  },
  name: {
    type:      DataTypes.STRING(80),
    allowNull: false,
    validate:  { notEmpty: true },
  },
  email: {
    type:      DataTypes.STRING(120),
    allowNull: false,
    unique:    true,
    validate:  { isEmail: true },
  },
  email_verified: {
    type:         DataTypes.BOOLEAN,
    allowNull:    false,
    defaultValue: true,
  },
  verification_token: {
    type:         DataTypes.STRING(64),
    defaultValue: null,
  },
  verification_token_expires: {
    type:         DataTypes.DATE,
    defaultValue: null,
  },
  password: {
    type:      DataTypes.STRING(255),
    allowNull: false,
  },
  phone:       { type: DataTypes.STRING(20),  defaultValue: null },
  nationality: { type: DataTypes.STRING(60),  defaultValue: null },
  avatar:      { type: DataTypes.STRING(255), defaultValue: '' },
  role: {
    type:         DataTypes.ENUM('tourist', 'admin'),
    defaultValue: 'tourist',
  },
  // JSON columns (MySQL 5.7.8+)
  emergency_contacts: {
    type:         DataTypes.JSON,
    defaultValue: [],
    comment:      '[{ name, phone, relation }]',
  },
  saved_destinations: {
    type:         DataTypes.JSON,
    defaultValue: [],
  },
  preferences: {
    type:         DataTypes.JSON,
    defaultValue: { notifications: true, language: 'en', theme: 'dark' },
  },
  reset_token: {
    type:         DataTypes.STRING(64),
    defaultValue: null,
  },
  reset_token_expires: {
    type:         DataTypes.DATE,
    defaultValue: null,
  },
  last_seen: {
    type:         DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
  support_status: {
    type:         DataTypes.ENUM('open', 'closed'),
    allowNull:    false,
    defaultValue: 'open',
  },
  support_closed_at: {
    type:         DataTypes.DATE,
    defaultValue: null,
  },
}, {
  tableName: 'users',
  hooks: {
    beforeSave: async (user) => {
      if (user.changed('password')) {
        const salt   = await bcrypt.genSalt(12)
        user.password = await bcrypt.hash(user.password, salt)
      }
    },
  },
})

// Instance method
User.prototype.matchPassword = async function (entered) {
  return bcrypt.compare(entered, this.password)
}

module.exports = User
