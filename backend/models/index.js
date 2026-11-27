// Central model registry — defines all Sequelize associations
const { sequelize } = require('../config/db')

const User       = require('./User')
const SafetyZone = require('./SafetyZone')
const Emergency  = require('./Emergency')
const Trip       = require('./Trip')
const SupportMessage = require('./SupportMessage')
const AdminAlert = require('./AdminAlert')
const UserSession = require('./UserSession')

// ── Associations ────────────────────────────────────
User.hasMany(Emergency, { foreignKey: 'user_id', as: 'emergencies', onDelete: 'CASCADE' })
Emergency.belongsTo(User, { foreignKey: 'user_id', as: 'user' })

User.hasMany(Trip, { foreignKey: 'user_id', as: 'trips', onDelete: 'CASCADE' })
Trip.belongsTo(User, { foreignKey: 'user_id', as: 'user' })

User.hasMany(SupportMessage, { foreignKey: 'user_id', as: 'supportMessages', onDelete: 'CASCADE' })
SupportMessage.belongsTo(User, { foreignKey: 'user_id', as: 'customer' })
SupportMessage.belongsTo(User, { foreignKey: 'sender_id', as: 'sender' })

User.hasMany(AdminAlert, { foreignKey: 'created_by', as: 'adminAlerts', onDelete: 'SET NULL' })
AdminAlert.belongsTo(User, { foreignKey: 'created_by', as: 'creator' })

User.hasMany(UserSession, { foreignKey: 'user_id', as: 'sessions', onDelete: 'CASCADE' })
UserSession.belongsTo(User, { foreignKey: 'user_id', as: 'user' })

module.exports = { sequelize, User, SafetyZone, Emergency, Trip, SupportMessage, AdminAlert, UserSession }
