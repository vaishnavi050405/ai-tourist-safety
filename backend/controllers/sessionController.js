exports.logout = async (req, res, next) => {
  try {
    await req.authSession.update({ revoked_at: new Date() })
    res.json({ success: true, message: 'Session ended successfully' })
  } catch (err) {
    next(err)
  }
}
