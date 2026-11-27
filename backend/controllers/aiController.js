const axios = require('axios')


const ML_URL = () => process.env.ML_ENGINE_URL || 'http://localhost:8000'

// POST /api/ai/chat   { message, history, sessionId? }
exports.sendChatMessage = async (req, res, next) => {
  try {
    const { message, history = [], sessionId } = req.body
    const sid = sessionId || `${req.user.id}-${Date.now()}`

    let reply, sources

    try {
      const { data } = await axios.post(`${ML_URL()}/chat`, {
        user_id:  req.user.id,
        message,
        history,
        session_id: sid,
      })
      reply   = data.reply
      sources = data.sources
    } catch {
      // Fallback smart stub when ML engine is offline
      reply   = generateFallbackReply(message)
      sources = []
    }

    res.json({ success: true, data: { reply, sources, sessionId: sid } })
  } catch (err) { next(err) }
}

// ── Fallback reply generator ────────────────────────
function generateFallbackReply(message) {
  const msg = message.toLowerCase()
  if (msg.includes('safe'))       return 'I recommend checking local travel advisories. Always stay in well-lit public areas and keep embassy contacts handy.'
  if (msg.includes('emergency'))  return 'In an emergency dial 112 (universal EU) or 911 (US/India: 100 for police, 108 for ambulance). Your SOS button is available on the Emergency page.'
  if (msg.includes('visa'))       return 'Visa requirements vary by nationality and destination. Check the official embassy website for the most up-to-date requirements.'
  if (msg.includes('weather'))    return 'Check local weather forecasts 48–72 hours before travel. Severe weather alerts are shown on the Safety Map.'
  return 'I\'m your AI travel safety assistant. Ask me about safety tips, emergency contacts, travel advisories, or trip planning!'
}
