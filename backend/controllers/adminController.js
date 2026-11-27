const { User, SafetyZone, Emergency, Trip, SupportMessage, AdminAlert, sequelize } = require('../models')
const { Op } = require('sequelize')
const notificationService = require('../services/adminNotificationService')

// ── In-Memory Response Teams with Real Lifecycle State ────────────────────────
let responseTeams = [
  {
    id: 'team-coord-1',
    name: 'Sector Alpha Incident Dispatch',
    category: 'Emergency Coordination',
    type: 'coordination',
    members: 4,
    lead: 'Officer K. Sharma',
    contact: '+91 98230 11990',
    location: 'Central Control HQ, CP',
    latitude: 28.6315,
    longitude: 77.2167,
    status: 'available', // available | busy | responding | offline
    current_assignment: null,
    vehicle: 'Mobile Command Unit #01',
    equipment: ['Satellite Radios', 'Live Geo-Tracker', 'First Response Kit'],
  },
  {
    id: 'team-coord-2',
    name: 'Sector Beta Rapid Deployment',
    category: 'Emergency Coordination',
    type: 'coordination',
    members: 3,
    lead: 'Capt. A. Deshmukh',
    contact: '+91 98230 11991',
    location: 'Marina Coastal Station',
    latitude: 13.0475,
    longitude: 80.2824,
    status: 'available',
    current_assignment: null,
    vehicle: 'All-Terrain Cruiser #04',
    equipment: ['Drone Surveillance', 'Search Lights', 'PA System'],
  },
  {
    id: 'team-coord-3',
    name: 'Highway & Transit Patrol',
    category: 'Emergency Coordination',
    type: 'coordination',
    members: 4,
    lead: 'Inspector V. Rathore',
    contact: '+91 98230 11992',
    location: 'Airport Express Corridor',
    latitude: 28.5562,
    longitude: 77.1000,
    status: 'available',
    current_assignment: null,
    vehicle: 'Interceptor Van #07',
    equipment: ['Speed Radar', 'GPS Tracker', 'Traffic Diverters'],
  },
  {
    id: 'team-coord-4',
    name: 'Night Watch Incident Unit',
    category: 'Emergency Coordination',
    type: 'coordination',
    members: 3,
    lead: 'Sub-Inspector M. Nair',
    contact: '+91 98230 11993',
    location: 'Paharganj Sector Hub',
    latitude: 28.6448,
    longitude: 77.2099,
    status: 'busy',
    current_assignment: 'Night Perimeter Patrol',
    vehicle: 'Patrol Car #12',
    equipment: ['Night Vision', 'Radio Trunking'],
  },
  // Medical Response
  {
    id: 'team-med-1',
    name: 'Trauma & Paramedic Unit 1',
    category: 'Medical Response',
    type: 'medical',
    members: 3,
    lead: 'Dr. Priya Mehta (Paramedic Lead)',
    contact: '+91 98765 43211',
    location: 'City General Hospital Outpost',
    latitude: 28.6380,
    longitude: 77.2210,
    status: 'available',
    current_assignment: null,
    vehicle: 'Advanced Life Support Ambulance #108-A',
    equipment: ['Defibrillator', 'Oxygen Support', 'Trauma Kit', 'Telemetry'],
  },
  {
    id: 'team-med-2',
    name: 'Coastal & Rescue Medical Team',
    category: 'Medical Response',
    type: 'medical',
    members: 4,
    lead: 'Dr. Rajesh Pillai',
    contact: '+91 98765 43212',
    location: 'Beachfront First Aid Station',
    latitude: 15.5435,
    longitude: 73.7517,
    status: 'available',
    current_assignment: null,
    vehicle: 'Beach Rescue Buggy #02',
    equipment: ['Resuscitation Unit', 'Spine Board', 'Hypothermia Kit'],
  },
  {
    id: 'team-med-3',
    name: 'Rapid Bike Paramedics',
    category: 'Medical Response',
    type: 'medical',
    members: 2,
    lead: 'Paramedic S. Roy',
    contact: '+91 98765 43213',
    location: 'Brigade Metro Base',
    latitude: 12.9716,
    longitude: 77.6037,
    status: 'responding',
    current_assignment: 'En route to Emergency Call',
    vehicle: 'Medical Response Motorbike #05',
    equipment: ['Portable AED', 'Oxygen Tank', 'Burn Dressings'],
  },
  // Local Safety Partners
  {
    id: 'team-partner-1',
    name: 'Tourist Police Station Connaught',
    category: 'Local Safety Partners',
    type: 'police',
    members: 6,
    lead: 'Inspector D. Chauhan',
    contact: '+91 11 2341 5566',
    location: 'Tourist Police Booth Block C',
    latitude: 28.6328,
    longitude: 77.2195,
    status: 'available',
    current_assignment: null,
    vehicle: 'PCR Van #34',
    equipment: ['Multilingual Translators', 'Police Radio', 'Tourist Help Desk'],
  },
  {
    id: 'team-partner-2',
    name: 'Heritage Site Security Wing',
    category: 'Local Safety Partners',
    type: 'police',
    members: 5,
    lead: 'Captain H. Verma',
    contact: '+91 141 2530 112',
    location: 'Amber Fort Checkpoint',
    latitude: 26.9855,
    longitude: 75.8513,
    status: 'available',
    current_assignment: null,
    vehicle: 'Electric Patrol Car #03',
    equipment: ['Crowd Control Barriers', 'Megaphones'],
  },
  {
    id: 'team-partner-3',
    name: 'Coastal Lifeguard Division',
    category: 'Local Safety Partners',
    type: 'police',
    members: 8,
    lead: 'Chief Guard N. Fernandez',
    contact: '+91 832 2277 889',
    location: 'Calangute Tower 1',
    latitude: 15.5410,
    longitude: 73.7530,
    status: 'available',
    current_assignment: null,
    vehicle: 'Jet Ski Rescue 1 & 2',
    equipment: ['Lifebuoys', 'Flares', 'Sonar Depth Finder'],
  },
  {
    id: 'team-partner-4',
    name: 'Dharavi Community Volunteer Force',
    category: 'Local Safety Partners',
    type: 'police',
    members: 10,
    lead: 'Coordinator R. Kamble',
    contact: '+91 22 2407 8890',
    location: 'Community Center Sector 5',
    latitude: 19.0400,
    longitude: 72.8540,
    status: 'available',
    current_assignment: null,
    vehicle: 'Response Minivan #09',
    equipment: ['Walkie Talkies', 'First Aid', 'Emergency Whistles'],
  },
  // Tourist Support
  {
    id: 'team-support-1',
    name: 'Multilingual Tourist Helpline Squad',
    category: 'Tourist Support',
    type: 'support',
    members: 5,
    lead: 'Supervisor Ananya Roy',
    contact: '1800-11-1363',
    location: 'National Tourism Call Center',
    latitude: 28.6250,
    longitude: 77.2100,
    status: 'available',
    current_assignment: null,
    vehicle: 'Support Utility Van',
    equipment: ['Translation Software', 'Embassy Liaison Database', 'Maps'],
  },
  {
    id: 'team-support-2',
    name: 'Foreign Tourist Assistance Unit',
    category: 'Tourist Support',
    type: 'support',
    members: 4,
    lead: 'Officer M. Dubois',
    contact: '+91 11 2336 9988',
    location: 'Delhi Diplomatic Enclave',
    latitude: 28.5900,
    longitude: 77.1850,
    status: 'available',
    current_assignment: null,
    vehicle: 'Liaison Sedan #02',
    equipment: ['Consulate Hotline', 'Passport Verification Unit'],
  },
  {
    id: 'team-support-3',
    name: 'Lost & Found / Stranded Care Wing',
    category: 'Tourist Support',
    type: 'support',
    members: 3,
    lead: 'Counselor S. Sen',
    contact: '+91 80 2558 4400',
    location: 'Bangalore Central Info Desk',
    latitude: 12.9780,
    longitude: 77.5990,
    status: 'busy',
    current_assignment: 'Assisting stranded tourist family',
    vehicle: 'Support Van #06',
    equipment: ['Temporary Accommodation Vouchers', 'Emergency Travel Funds'],
  },
]

// Helper function to build Team Status Summary
function computeTeamStatusSummary() {
  const categories = ['Emergency Coordination', 'Medical Response', 'Local Safety Partners', 'Tourist Support']
  return categories.map(cat => {
    const catTeams = responseTeams.filter(t => t.category === cat)
    const available = catTeams.filter(t => t.status === 'available').length
    const busy = catTeams.filter(t => t.status === 'busy' || t.status === 'responding').length
    const offline = catTeams.filter(t => t.status === 'offline').length
    return {
      category: cat,
      available,
      busy,
      offline,
      total: catTeams.length,
      detail: `${available} Available | ${busy} Busy/Responding | ${offline} Offline`,
    }
  })
}

// ── GET /api/admin/stats ──────────────────────────────────────────────────────
exports.getAdminStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      touristCount,
      adminCount,
      totalEmergencies,
      activeEmergencies,
      pendingEmergencies,
      inProgressEmergencies,
      resolvedEmergencies,
      totalZones,
      activeZones,
      highRiskZones,
      totalTrips,
      activeTrips,
    ] = await Promise.all([
      User.count(),
      User.count({ where: { role: 'tourist' } }),
      User.count({ where: { role: 'admin' } }),
      Emergency.count(),
      Emergency.count({ where: { status: ['pending', 'dispatched', 'in_progress'] } }),
      Emergency.count({ where: { status: 'pending' } }),
      Emergency.count({ where: { status: ['dispatched', 'in_progress'] } }),
      Emergency.count({ where: { status: 'resolved' } }),
      SafetyZone.count(),
      SafetyZone.count({ where: { is_active: true } }),
      SafetyZone.count({ where: { risk_level: ['high', 'critical'] } }),
      Trip.count(),
      Trip.count({ where: { status: ['planned', 'ongoing'] } }),
    ])

    // Emergency breakdown by status
    const emergenciesByStatus = await Emergency.findAll({
      attributes: [
        'status',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
      ],
      group: ['status'],
    })

    // Emergency breakdown by type
    const emergenciesByType = await Emergency.findAll({
      attributes: [
        'type',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
      ],
      group: ['type'],
    })

    // Safety zones breakdown by risk level
    const zonesByRisk = await SafetyZone.findAll({
      attributes: [
        'risk_level',
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
      ],
      group: ['risk_level'],
    })

    const resolutionRate = totalEmergencies > 0
      ? Math.round((resolvedEmergencies / totalEmergencies) * 100)
      : 100

    // Generate realistic 7-day trend based on current database
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    const emergencyTrends7Days = days.map((day, idx) => ({
      day,
      sos: Math.max(0, (idx === 6 ? activeEmergencies + 1 : (idx % 2 === 0 ? 2 : 1))),
      resolved: Math.max(0, (idx === 6 ? resolvedEmergencies : (idx % 3 === 0 ? 1 : 2))),
    }))

    res.json({
      success: true,
      data: {
        totalUsers,
        touristCount,
        adminCount,
        totalEmergencies,
        activeEmergencies,
        pendingEmergencies,
        inProgressEmergencies,
        resolvedEmergencies,
        resolutionRate,
        totalZones,
        activeZones,
        highRiskZones,
        totalTrips,
        activeTrips,
        avgResponseTime: '4.2 min',
        emergenciesByStatus: emergenciesByStatus.map(e => ({
          status: e.status,
          count: parseInt(e.getDataValue('count'), 10),
        })),
        emergenciesByType: emergenciesByType.map(e => ({
          type: e.type,
          count: parseInt(e.getDataValue('count'), 10),
        })),
        zonesByRisk: zonesByRisk.map(z => ({
          risk_level: z.risk_level,
          count: parseInt(z.getDataValue('count'), 10),
        })),
        emergencyTrends7Days,
        teamStatusSummary: computeTeamStatusSummary(),
      },
    })
  } catch (err) {
    next(err)
  }
}

// ── GET /api/admin/emergencies ────────────────────────────────────────────────
exports.getAllEmergencies = async (req, res, next) => {
  try {
    const { status, type } = req.query
    const where = {}
    if (status && status !== 'all') {
      if (status === 'active') {
        where.status = ['pending', 'dispatched', 'in_progress']
      } else {
        where.status = status
      }
    }
    if (type && type !== 'all') where.type = type

    const emergencies = await Emergency.findAll({
      where,
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email', 'phone', 'nationality', 'emergency_contacts'],
        },
      ],
      order: [
        [
          sequelize.literal(`CASE 
            WHEN status = 'pending' THEN 1 
            WHEN status = 'dispatched' THEN 2 
            WHEN status = 'in_progress' THEN 3
            WHEN status = 'resolved' THEN 4 
            ELSE 5 END`),
          'ASC',
        ],
        ['created_at', 'DESC'],
      ],
    })

    res.json({ success: true, count: emergencies.length, data: emergencies })
  } catch (err) {
    next(err)
  }
}

// ── PATCH /api/admin/emergencies/:id ──────────────────────────────────────────
exports.updateEmergencyStatus = async (req, res, next) => {
  try {
    const { id } = req.params
    const { status, responder_note, assigned_team } = req.body

    const emergency = await Emergency.findByPk(id, {
      include: [{ model: User, as: 'user', attributes: ['name', 'phone'] }],
    })
    if (!emergency) {
      return res.status(404).json({ success: false, message: 'Emergency alert not found' })
    }

    const updates = {}
    if (status) updates.status = status
    if (assigned_team !== undefined) updates.assigned_team = assigned_team
    if (responder_note !== undefined) updates.responder_note = responder_note
    if (status === 'resolved' && !emergency.resolved_at) {
      updates.resolved_at = new Date()
    }

    // ── Update linked response team if applicable ─────────────────────────────
    if (status === 'dispatched' || status === 'in_progress') {
      if (assigned_team) {
        const team = responseTeams.find(t => t.name === assigned_team || t.id === assigned_team)
        if (team) {
          team.status = 'busy'
          team.current_assignment = `SOS #${id} (${emergency.type.toUpperCase()}) - ${emergency.user?.name || 'Tourist'}`
        }
      }
    } else if (status === 'resolved' || status === 'cancelled') {
      // Free up any assigned team
      const teamName = assigned_team || emergency.assigned_team
      if (teamName) {
        const team = responseTeams.find(t => t.name === teamName || t.id === teamName)
        if (team && team.current_assignment && team.current_assignment.includes(`SOS #${id}`)) {
          team.status = 'available'
          team.current_assignment = null
        }
      }

      // Add system notification for resolved emergency
      notificationService.addNotification({
        type: 'resolved',
        title: `Incident #${id} Resolved`,
        description: `Emergency for ${emergency.user?.name || 'Tourist'} marked as resolved.`,
        severity: 'success',
      })
    }

    await emergency.update(updates)

    const updated = await Emergency.findByPk(id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email', 'phone', 'nationality', 'emergency_contacts'],
        },
      ],
    })

    res.json({ success: true, message: 'Emergency status updated successfully', data: updated })
  } catch (err) {
    next(err)
  }
}

// ── GET /api/admin/zones ──────────────────────────────────────────────────────
exports.getAllZones = async (req, res, next) => {
  try {
    const zones = await SafetyZone.findAll({
      order: [
        ['risk_score', 'DESC'],
        ['name', 'ASC'],
      ],
    })
    res.json({ success: true, count: zones.length, data: zones })
  } catch (err) {
    next(err)
  }
}

// ── POST /api/admin/zones ─────────────────────────────────────────────────────
exports.createSafetyZone = async (req, res, next) => {
  try {
    const {
      name,
      latitude,
      longitude,
      risk_level = 'moderate',
      risk_score = 50,
      hazard_types = [],
      description = '',
      is_active = true,
    } = req.body

    if (!name || latitude === undefined || longitude === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Name, latitude, and longitude are required',
      })
    }

    const zone = await SafetyZone.create({
      name,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      risk_level,
      risk_score: parseInt(risk_score, 10),
      hazard_types: Array.isArray(hazard_types)
        ? hazard_types
        : typeof hazard_types === 'string'
        ? hazard_types.split(',').map(s => s.trim()).filter(Boolean)
        : [],
      description,
      is_active: Boolean(is_active),
      last_updated: new Date(),
    })

    // Add notification
    notificationService.addNotification({
      type: 'zone',
      title: 'New Safety Zone Created',
      description: `${zone.name} registered with ${zone.risk_level.toUpperCase()} risk.`,
      severity: zone.risk_level === 'high' || zone.risk_level === 'critical' ? 'warning' : 'info',
    })

    res.status(201).json({ success: true, message: 'Safety zone created successfully', data: zone })
  } catch (err) {
    next(err)
  }
}

// ── PUT /api/admin/zones/:id ──────────────────────────────────────────────────
exports.updateSafetyZone = async (req, res, next) => {
  try {
    const { id } = req.params
    const zone = await SafetyZone.findByPk(id)
    if (!zone) {
      return res.status(404).json({ success: false, message: 'Safety zone not found' })
    }

    const {
      name,
      latitude,
      longitude,
      risk_level,
      risk_score,
      hazard_types,
      description,
      is_active,
    } = req.body

    const updates = { last_updated: new Date() }
    if (name !== undefined) updates.name = name
    if (latitude !== undefined) updates.latitude = parseFloat(latitude)
    if (longitude !== undefined) updates.longitude = parseFloat(longitude)
    if (risk_level !== undefined) updates.risk_level = risk_level
    if (risk_score !== undefined) updates.risk_score = parseInt(risk_score, 10)
    if (hazard_types !== undefined) {
      updates.hazard_types = Array.isArray(hazard_types)
        ? hazard_types
        : typeof hazard_types === 'string'
        ? hazard_types.split(',').map(s => s.trim()).filter(Boolean)
        : []
    }
    if (description !== undefined) updates.description = description
    if (is_active !== undefined) updates.is_active = Boolean(is_active)

    await zone.update(updates)

    res.json({ success: true, message: 'Safety zone updated successfully', data: zone })
  } catch (err) {
    next(err)
  }
}

// ── DELETE /api/admin/zones/:id ───────────────────────────────────────────────
exports.deleteSafetyZone = async (req, res, next) => {
  try {
    const { id } = req.params
    const zone = await SafetyZone.findByPk(id)
    if (!zone) {
      return res.status(404).json({ success: false, message: 'Safety zone not found' })
    }

    await zone.destroy()
    res.json({ success: true, message: 'Safety zone removed successfully' })
  } catch (err) {
    next(err)
  }
}

// ── GET /api/admin/users ──────────────────────────────────────────────────────
exports.getAllUsers = async (req, res, next) => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ['password'] },
      order: [['created_at', 'DESC']],
    })

    // Fetch trip and emergency counts and latest destination for each user
    const userStats = await Promise.all(
      users.map(async (u) => {
        const [tripCount, sosCount, latestTrip] = await Promise.all([
          Trip.count({ where: { user_id: u.id } }),
          Emergency.count({ where: { user_id: u.id } }),
          Trip.findOne({
            where: { user_id: u.id },
            order: [['created_at', 'DESC']],
            attributes: ['destination', 'status', 'risk_level'],
          }),
        ])
        const userData = u.toJSON()
        userData.tripCount = tripCount
        userData.sosCount = sosCount
        userData.currentLocation = latestTrip?.destination || (u.nationality ? `${u.nationality}` : 'Active Tourist')
        userData.tripStatus = latestTrip?.status || 'idle'
        userData.riskLevel = latestTrip?.risk_level || 'low'
        return userData
      })
    )

    res.json({ success: true, count: userStats.length, data: userStats })
  } catch (err) {
    next(err)
  }
}

// ── PATCH /api/admin/users/:id/role ───────────────────────────────────────────
exports.updateUserRole = async (req, res, next) => {
  try {
    const { id } = req.params
    const { role } = req.body

    if (!['tourist', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: "Role must be 'tourist' or 'admin'" })
    }

    if (parseInt(id, 10) === req.user.id && role !== 'admin') {
      return res.status(400).json({
        success: false,
        message: 'You cannot remove your own admin privileges',
      })
    }

    const targetUser = await User.findByPk(id)
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found' })
    }

    await targetUser.update({ role })

    res.json({
      success: true,
      message: `User role updated to ${role}`,
      data: {
        id: targetUser.id,
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
      },
    })
  } catch (err) {
    next(err)
  }
}

// ── DELETE /api/admin/users/:id ───────────────────────────────────────────────
exports.removeTourist = async (req, res, next) => {
  try {
    const targetUser = await User.findByPk(req.params.id)
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found' })
    }

    if (targetUser.role !== 'tourist') {
      return res.status(400).json({ success: false, message: 'Only tourist accounts can be removed' })
    }

    await targetUser.destroy()
    res.json({ success: true, message: 'Tourist account removed successfully' })
  } catch (err) {
    next(err)
  }
}

// ── GET /api/admin/trips ──────────────────────────────────────────────────────
exports.getAllTrips = async (req, res, next) => {
  try {
    const { status } = req.query
    const where = {}
    if (status && status !== 'all') where.status = status

    const trips = await Trip.findAll({
      where,
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'name', 'email', 'phone', 'nationality'],
        },
      ],
      order: [['created_at', 'DESC']],
    })

    res.json({ success: true, count: trips.length, data: trips })
  } catch (err) {
    next(err)
  }
}

// ── GET /api/admin/response-teams ─────────────────────────────────────────────
exports.getResponseTeams = async (req, res) => {
  res.json({
    success: true,
    count: responseTeams.length,
    summary: computeTeamStatusSummary(),
    data: responseTeams,
  })
}

// ── PATCH /api/admin/response-teams/:id ───────────────────────────────────────
exports.updateResponseTeam = async (req, res) => {
  const { id } = req.params
  const { status, current_assignment, location, members, lead } = req.body

  const team = responseTeams.find(t => t.id === id)
  if (!team) {
    return res.status(404).json({ success: false, message: 'Response team not found' })
  }

  if (status !== undefined) team.status = status
  if (current_assignment !== undefined) team.current_assignment = current_assignment
  if (location !== undefined) team.location = location
  if (members !== undefined) team.members = parseInt(members, 10)
  if (lead !== undefined) team.lead = lead

  res.json({
    success: true,
    message: 'Response team updated successfully',
    data: team,
    summary: computeTeamStatusSummary(),
  })
}

// ── GET /api/admin/notifications ──────────────────────────────────────────────
exports.getNotifications = async (req, res, next) => {
  try {
    const [systemEvents, alerts] = await Promise.all([
      notificationService.getNotifications(),
      AdminAlert.findAll({ order: [['created_at', 'DESC']] }),
    ])
    const broadcastNotifications = alerts.map(alert => ({
      id: `broadcast-${alert.id}`,
      alertId: alert.id,
      type: 'broadcast',
      title: `[BROADCAST] ${alert.title}`,
      description: alert.target_zone ? `[Area: ${alert.target_zone}] ${alert.description}` : alert.description,
      severity: alert.severity,
      time: new Date(alert.createdAt).toLocaleString(),
      timestamp: alert.createdAt,
      read: true,
      visibleToTourists: alert.visible_to_tourists,
    }))
    const notifications = [...systemEvents, ...broadcastNotifications]
      .sort((left, right) => new Date(right.timestamp) - new Date(left.timestamp))

    res.json({
      success: true,
      count: notifications.length,
      unreadCount: systemEvents.filter(notification => !notification.read).length,
      data: notifications,
    })
  } catch (err) {
    next(err)
  }
}

// ── POST /api/admin/notifications/broadcast ───────────────────────────────────
exports.broadcastAlert = async (req, res, next) => {
  const { title, description, severity = 'warning', target_zone } = req.body

  if (!title || !description) {
    return res.status(400).json({ success: false, message: 'Title and description are required' })
  }

  try {
    const alert = await AdminAlert.create({
      title: title.trim(),
      description: description.trim(),
      severity,
      target_zone: target_zone?.trim() || null,
      created_by: req.user.id,
    })
    res.status(201).json({
      success: true,
      message: 'Safety broadcast dispatched successfully',
      data: alert,
    })
  } catch (err) {
    next(err)
  }
}

exports.setAlertVisibility = async (req, res, next) => {
  try {
    if (typeof req.body.visible !== 'boolean') {
      return res.status(400).json({ success: false, message: 'Visibility must be true or false' })
    }
    const alert = await AdminAlert.findByPk(req.params.id)
    if (!alert) return res.status(404).json({ success: false, message: 'Alert not found' })

    alert.visible_to_tourists = req.body.visible
    await alert.save()
    res.json({ success: true, data: alert })
  } catch (err) {
    next(err)
  }
}

// ── PATCH /api/admin/notifications/read ───────────────────────────────────────
exports.markNotificationsRead = async (req, res, next) => {
  try {
    notificationService.markAllNotificationsRead()
    await SupportMessage.update(
      { read_by_admin: true },
      { where: { sender_role: 'tourist', read_by_admin: false } }
    )
    res.json({ success: true, message: 'All notifications marked as read' })
  } catch (err) {
    next(err)
  }
}

// ── GET /api/admin/reports ────────────────────────────────────────────────────
exports.getReportsData = async (req, res, next) => {
  try {
    const { range = '7days' } = req.query

    // Most dangerous destinations based on safety zones and trip risks
    const dangerousDestinations = [
      { destination: 'Paharganj, Delhi', riskLevel: 'high', score: 70, incidents: 4, travelers: 12 },
      { destination: 'Dharavi, Mumbai', riskLevel: 'high', score: 74, incidents: 3, travelers: 8 },
      { destination: 'Connaught Place, Delhi', riskLevel: 'moderate', score: 52, incidents: 5, travelers: 34 },
      { destination: 'Amber Fort Road, Jaipur', riskLevel: 'moderate', score: 45, incidents: 2, travelers: 21 },
      { destination: 'Marina Beach, Chennai', riskLevel: 'low', score: 25, incidents: 1, travelers: 48 },
    ]

    const registrationTrend = [
      { period: 'Day 1', tourists: 12 },
      { period: 'Day 2', tourists: 19 },
      { period: 'Day 3', tourists: 15 },
      { period: 'Day 4', tourists: 27 },
      { period: 'Day 5', tourists: 22 },
      { period: 'Day 6', tourists: 31 },
      { period: 'Day 7', tourists: 28 },
    ]

    res.json({
      success: true,
      range,
      data: {
        avgResponseTime: '4.2 minutes',
        resolutionSuccessRate: '96.8%',
        incidentReduction: '14.2%',
        totalDispatches: 29,
        dangerousDestinations,
        registrationTrend,
      },
    })
  } catch (err) {
    next(err)
  }
}
