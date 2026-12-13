/**
 * Server-Side Google Mail (Gmail SMTP) Service for Transactional Password Reset Emails
 * Uses free Gmail App Password over SMTP TLS (smtp.gmail.com:465).
 * Credentials are read strictly from server-side environment variables.
 */

import nodemailer from 'nodemailer';

function getGmailConfig() {
  const user = (process.env.GMAIL_USER || '').trim();
  const appPassword = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '').trim();
  const fromName = (process.env.GMAIL_FROM_NAME || 'UPCOS Portal').trim();
  return { user, appPassword, fromName };
}

export function isGmailSmtpConfigured(): boolean {
  const { user, appPassword } = getGmailConfig();
  return Boolean(user && user.includes('@') && appPassword.length >= 8);
}

function escapeHtml(value: string): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function sendPasswordResetViaGmail(params: {
  toEmail: string;
  resetUrl: string;
  otpCode: string;
}): Promise<{ success: boolean; error?: string }> {
  if (!isGmailSmtpConfigured()) {
    return { success: false, error: 'Gmail SMTP is not configured.' };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(params.resetUrl);
    if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
      return { success: false, error: 'Invalid reset URL protocol.' };
    }
  } catch {
    return { success: false, error: 'Invalid reset URL.' };
  }

  const { user, appPassword, fromName } = getGmailConfig();
  const safeEmail = escapeHtml(params.toEmail.trim().toLowerCase());
  const safeResetUrl = escapeHtml(parsedUrl.toString());
  const safeOtp = escapeHtml(params.otpCode.trim());
  const safeFromName = escapeHtml(fromName);

  const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user,
      pass: appPassword
    }
  });

  const subject = 'Reset Your Password – UPCOS Portal';
  const textBody = [
    'UPCOS Portal – Password Reset Request',
    '',
    `A password reset was requested for: ${params.toEmail}`,
    '',
    'Option 1: Click the link below to set a new password (valid for 15 minutes):',
    parsedUrl.toString(),
    '',
    `Option 2: Or enter this 6-digit verification code on the Forgot Password screen: ${params.otpCode}`,
    '',
    'If you did not request this password reset, you can safely ignore this email.'
  ].join('\n');

  const htmlBody = `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; background:#f1f5f9; padding:24px; color:#0f172a;">
    <div style="max-width:520px; margin:0 auto; background:#ffffff; border-radius:16px; border:1px solid #e2e8f0; overflow:hidden;">
      <div style="background:linear-gradient(135deg,#0f172a,#1e3a8a); padding:20px 24px; color:#ffffff;">
        <div style="font-size:11px; letter-spacing:1.2px; text-transform:uppercase; color:#93c5fd; font-weight:700;">${safeFromName}</div>
        <h1 style="margin:6px 0 0; font-size:18px; font-weight:700;">Password Reset Request</h1>
      </div>
      <div style="padding:24px; font-size:14px; line-height:1.6;">
        <p style="margin:0 0 12px;">Hello,</p>
        <p style="margin:0 0 16px;">We received a request to reset the password for your account (<strong>${safeEmail}</strong>). This link and code expire in <strong>15 minutes</strong>.</p>
        <p style="margin:0 0 20px; text-align:center;">
          <a href="${safeResetUrl}" style="display:inline-block; background:#1e3a8a; color:#ffffff; text-decoration:none; font-weight:700; padding:12px 24px; border-radius:10px; font-size:14px;">Reset Password</a>
        </p>
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:14px; text-align:center; margin-bottom:16px;">
          <div style="font-size:11px; color:#64748b; text-transform:uppercase; letter-spacing:0.8px; font-weight:700;">6-Digit Verification Code</div>
          <div style="font-size:26px; font-weight:800; letter-spacing:6px; color:#0f172a; margin-top:4px; font-family:monospace;">${safeOtp}</div>
        </div>
        <p style="margin:0 0 8px; font-size:12px; color:#475569;">If the button does not work, copy and paste this link into your browser:</p>
        <p style="margin:0 0 16px; font-size:11px; word-break:break-all; color:#1d4ed8;">${safeResetUrl}</p>
        <p style="margin:0; font-size:12px; color:#64748b; border-top:1px solid #e2e8f0; padding-top:12px;">If you did not request a password reset, you may safely ignore this email.</p>
      </div>
    </div>
  </div>`;

  try {
    await transporter.sendMail({
      from: `"${fromName.replace(/"/g, '')}" <${user}>`,
      to: params.toEmail.trim().toLowerCase(),
      subject,
      text: textBody,
      html: htmlBody
    });
    return { success: true };
  } catch (err: any) {
    console.error('Gmail SMTP sendMail error:', err?.message || 'unknown');
    return { success: false, error: 'Failed to send email via Gmail SMTP.' };
  }
}
