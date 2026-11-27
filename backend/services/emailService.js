const nodemailer = require('nodemailer')

const escapeHtml = (value = '') => {
  return String(value).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])
  )
}

const isEmailConfigured = () =>
  Boolean(
    process.env.SMTP_HOST &&
    process.env.SMTP_PORT &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS &&
    process.env.EMAIL_FROM
  )

const createTransporter = () => nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

const sendEmail = async ({ to, subject, text, html }) => {
  if (!isEmailConfigured()) {
    const error = new Error(
      'Email not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and EMAIL_FROM in .env'
    )
    error.statusCode = 503
    throw error
  }

  const result = await createTransporter().sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    text,
    html,
  })

  console.log('Email sent:', result.messageId)
  return result
}

exports.sendRegistrationWelcomeEmail = async ({ name, email }) => {
  if (!isEmailConfigured()) {
    console.warn('Welcome email skipped: email not configured.')
    return { sent: false, reason: 'not_configured' }
  }
  const safeName = escapeHtml(name)
  try {
    await sendEmail({
      to: email,
      subject: 'Welcome to TourSafe AI!',
      text: `Hi ${name},\n\nWelcome to TourSafe AI! Your account is ready.\n\nSafe travels,\nTourSafe AI`,
      html: `<div style="font-family:Arial;padding:20px"><h2 style="color:#2563eb">Welcome to TourSafe AI!</h2><p>Hi ${safeName},</p><p>Your account is ready! We are here to help you travel safely.</p><p>Safe travels,<br><strong>TourSafe AI Team</strong></p></div>`,
    })
    return { sent: true }
  } catch (error) {
    console.warn('Welcome email failed:', error.message)
    return { sent: false, reason: 'delivery_failed' }
  }
}

exports.sendVerificationEmail = async ({ name, email, code }) => {
  console.log('\n========================================')
  console.log('VERIFICATION CODE for ' + email)
  console.log('    Code : ' + code)
  console.log('========================================\n')

  if (!isEmailConfigured()) {
    console.warn('Email not configured — use the code printed above.')
    return { sent: false, reason: 'not_configured' }
  }

  const safeName = escapeHtml(name)
  const safeCode = escapeHtml(code)

  try {
    await sendEmail({
      to: email,
      subject: 'Your TourSafe AI Verification Code',
      text: `Hi ${name},\n\nYour verification code is: ${code}\n\nExpires in 15 minutes.\n\nTourSafe AI`,
      html: `<div style="font-family:Arial;padding:20px"><h2 style="color:#2563eb">Email Verification</h2><p>Hi ${safeName},</p><p>Your verification code is:</p><div style="background:#f3f4f6;padding:20px;text-align:center;border-radius:8px;font-size:32px;font-weight:bold;letter-spacing:8px;margin:20px 0">${safeCode}</div><p>Expires in <strong>15 minutes</strong>.</p><p>Thanks,<br>TourSafe AI</p></div>`,
    })
    return { sent: true }
  } catch (error) {
    console.warn('Verification email failed (code is in console above):', error.message)
    return { sent: false, reason: 'delivery_failed' }
  }
}

exports.sendPasswordResetEmail = async ({ name, email, code }) => {
  console.log('\n========================================')
  console.log('PASSWORD RESET CODE for ' + email)
  console.log('    Code : ' + code)
  console.log('========================================\n')

  if (!isEmailConfigured()) {
    console.warn('Email not configured — use the code printed above.')
    return { sent: false, reason: 'not_configured' }
  }

  const safeName = escapeHtml(name)
  const safeCode = escapeHtml(code)

  try {
    await sendEmail({
      to: email,
      subject: 'TourSafe AI Password Reset Code',
      text: `Hi ${name},\n\nYour password reset code is: ${code}\n\nExpires in 15 minutes.\n\nTourSafe AI`,
      html: `<div style="font-family:Arial;padding:20px"><h2 style="color:#dc2626">Password Reset</h2><p>Hi ${safeName},</p><p>Your password reset code is:</p><div style="background:#f3f4f6;padding:20px;text-align:center;border-radius:8px;font-size:32px;font-weight:bold;letter-spacing:8px;margin:20px 0">${safeCode}</div><p>Expires in <strong>15 minutes</strong>.</p><p>TourSafe AI</p></div>`,
    })
    return { sent: true }
  } catch (error) {
    console.warn('Password reset email failed (code is in console above):', error.message)
    return { sent: false, reason: 'delivery_failed' }
  }
}

exports.isEmailConfigured = isEmailConfigured
