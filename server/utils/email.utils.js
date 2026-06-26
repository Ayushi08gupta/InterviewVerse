const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT),
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const sendEmail = async ({ to, subject, html }) => {
  const mailOptions = {
    from: `"InterviewVerse AI" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html
  };

  await transporter.sendMail(mailOptions);
};

const passwordResetTemplate = (name, resetUrl) => `
<!DOCTYPE html>
<html>
<head><style>
  body { font-family: Arial, sans-serif; background: #0f0f1a; color: #fff; margin: 0; padding: 20px; }
  .container { max-width: 600px; margin: 0 auto; background: #1a1a2e; border-radius: 12px; padding: 40px; }
  .logo { font-size: 24px; font-weight: bold; color: #6366f1; margin-bottom: 20px; }
  .btn { display: inline-block; background: #6366f1; color: #fff; padding: 12px 24px; border-radius: 8px; text-decoration: none; margin: 20px 0; }
  .footer { font-size: 12px; color: #666; margin-top: 20px; }
</style></head>
<body>
  <div class="container">
    <div class="logo">InterviewVerse AI</div>
    <h2>Reset Your Password</h2>
    <p>Hi ${name},</p>
    <p>You requested a password reset. Click the button below to reset your password:</p>
    <a href="${resetUrl}" class="btn">Reset Password</a>
    <p>This link expires in 10 minutes. If you didn't request this, ignore this email.</p>
    <div class="footer">© 2024 InterviewVerse AI. All rights reserved.</div>
  </div>
</body>
</html>
`;

module.exports = { sendEmail, passwordResetTemplate };
