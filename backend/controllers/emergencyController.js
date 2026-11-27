const { Emergency } = require('../models')
const { addNotification } = require('../services/adminNotificationService')

// POST /api/emergency/sos
exports.sendSOS = async (req, res, next) => {
  try {
    const { type = 'sos', latitude, longitude, address, message } = req.body

    const emergency = await Emergency.create({
      user_id:   req.user.id,
      type,
      latitude,
      longitude,
      address,
      message,
      status: 'pending',
      nearby_services: buildNearbyServices(latitude, longitude),
    })

    addNotification({
      type: 'sos',
      title: `${String(type).toUpperCase()} alert from ${req.user.name || 'Tourist'}`,
      description: address || `${latitude}, ${longitude}`,
      severity: 'critical',
      userId: req.user.id,
      emergencyId: emergency.id,
    })

    // TODO: integrate with real notification/dispatch service
    console.log(`🚨 SOS Alert from user ${req.user.id} at [${latitude}, ${longitude}]`)

    res.status(201).json({ success: true, data: emergency })
  } catch (err) { next(err) }
}

const axios = require('axios')

// GET /api/emergency/nearby?lat=&lng=
exports.getNearbyHelp = async (req, res, next) => {
  try {
    const lat = parseFloat(req.query.lat)
    const lng = parseFloat(req.query.lng)
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({ success: false, message: 'Valid Lat and Lng required' })
    }
    
    const radius = 25000; // Large 25km radius to find real emergency services in rural areas
    const query = `[out:json][timeout:25];(node["amenity"~"hospital|police|pharmacy|clinic|fire_station"](around:${radius},${lat},${lng});way["amenity"~"hospital|police|clinic|fire_station"](around:${radius},${lat},${lng}););out center 20;`;
    
    let fetchedHelp = [];
    try {
      const endpoints = [
        'https://overpass-api.de/api/interpreter',
        'https://overpass.kumi.systems/api/interpreter',
        'https://overpass.nchc.org.tw/api/interpreter'
      ];
      
      const data = await Promise.any(endpoints.map(async (endpoint) => {
        const resp = await axios.post(endpoint, `data=${encodeURIComponent(query)}`, { 
          timeout: 20000,
          headers: {
            'User-Agent': 'TouristSafetyApp/1.0',
            'Content-Type': 'application/x-www-form-urlencoded'
          }
        });
        if (!resp.data || !resp.data.elements) throw new Error('Invalid response');
        return resp.data;
      }));
      
      console.log(`[Emergency] Overpass returned ${data.elements.length} elements for nearby help at ${lat},${lng}`);
      
      if (data && data.elements) {
        fetchedHelp = data.elements.map(el => {
          if (!el.tags) return null;
          let typeStr = 'Service';
          let t = el.tags.amenity;
          if (t === 'hospital' || t === 'clinic') typeStr = 'Hospital';
          else if (t === 'police') typeStr = 'Police';
          else if (t === 'fire_station') typeStr = 'Fire Station';
          else if (t === 'pharmacy') typeStr = 'Medical';
          else if (t === 'fuel') typeStr = 'Petrol Pump';
          
          const itemLat = el.lat || (el.center && el.center.lat);
          const itemLng = el.lon || (el.center && el.center.lon);
          
          if (!itemLat || !itemLng) return null;

          const R = 6371;
          const dLat = (itemLat - lat) * Math.PI / 180;
          const dLon = (itemLng - lng) * Math.PI / 180;
          const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat * Math.PI / 180) * Math.cos(itemLat * Math.PI / 180) * Math.sin(dLon/2) * Math.sin(dLon/2);
          const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
          const d = R * c;
          
          return {
            name: el.tags.name || el.tags["name:en"] || `${typeStr} (Nearby)`,
            type: typeStr,
            dist: d.toFixed(1) + ' km',
            rawDist: d,
            phone: el.tags.phone || el.tags['contact:phone'] || el.tags['emergency:phone'] || null,
            open: true
          };
        }).filter(Boolean).sort((a,b) => a.rawDist - b.rawDist).slice(0, 15);
      }
    } catch(err) {
      console.error('Overpass failed in emergency nearby help:', err.message);
      if (err.errors) {
        err.errors.forEach((e, i) => console.error(`  Endpoint ${i+1}: ${e.message}`));
      }
    }
    
    if (fetchedHelp.length === 0) {
      fetchedHelp = [
        { name: 'City Police HQ',       type: 'Police',   dist: '0.8 km', rawDist: 0.8, open: true, phone: '100' },
        { name: 'General Hospital',     type: 'Hospital', dist: '1.2 km', rawDist: 1.2, open: true, phone: '108' },
        { name: 'Fire Station No.3',    type: 'Fire Station', dist: '2.3 km', rawDist: 2.3, open: true, phone: '101' },
        { name: 'Tourist Help Hotline', type: 'Medical',  dist: '0.0 km', rawDist: 0, open: true, phone: '1363' },
      ]
    }
    
    res.json({ success: true, data: fetchedHelp })
  } catch (err) { next(err) }
}

// GET /api/emergency/history  (authenticated user's own SOSes)
exports.getMyEmergencies = async (req, res, next) => {
  try {
    const records = await Emergency.findAll({
      where:  { user_id: req.user.id },
      order:  [['created_at', 'DESC']],
      limit:  20,
    })
    res.json({ success: true, data: records })
  } catch (err) { next(err) }
}

// ── Helper ──────────────────────────────────────────────────────────────────
function buildNearbyServices(lat, lng) {
  // Placeholder — replace with live geocoding / Places API
  return [
    { name: 'City Police HQ',       type: 'police',   phone: '100', distance: 850  },
    { name: 'General Hospital',     type: 'medical',  phone: '108', distance: 1200 },
    { name: 'Fire Station No.3',    type: 'fire',     phone: '101', distance: 2300 },
    { name: 'Tourist Help Hotline', type: 'helpline', phone: '1800-11-1363', distance: 0 },
  ]
}
