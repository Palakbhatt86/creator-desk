/**
 * Free OTP Delivery Provider (HTTPS fetch — works on Render, Railway & local without SMTP port blocks)
 *
 * Supported Free Email Providers:
 *   1. Brevo (300 free emails/day, works with any verified Gmail): BREVO_API_KEY + OTP_FROM_EMAIL
 *   2. Resend (3,000 free emails/month): RESEND_API_KEY + OTP_FROM_EMAIL
 *
 * Supported Free SMS Providers:
 *   1. Fast2SMS (India): FAST2SMS_API_KEY
 *   2. Textbelt (1 free test SMS/day with key "textbelt"): TEXTBELT_KEY
 */

export interface OtpDeliveryResult {
  delivered: boolean;
  provider: string;
  note?: string;
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (raw.trim().startsWith('+')) return `+${digits}`;
  return digits ? `+${digits}` : '';
}

export async function sendEmailOtp(
  toEmail: string,
  otp: string,
  userName: string,
): Promise<OtpDeliveryResult> {
  const fromEmail =
    process.env.OTP_FROM_EMAIL?.trim() || 'onboarding@resend.dev';
  const fromName = process.env.OTP_FROM_NAME?.trim() || 'Kreatrly';

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #0f172a;">
      <div style="display: inline-block; background: linear-gradient(135deg, #7c3aed, #4f46e5); color: #fff; font-weight: 800; padding: 8px 14px; border-radius: 10px; font-size: 14px;">Kr &nbsp;Kreatrly</div>
      <h2 style="margin-top: 20px; font-size: 20px;">Reset your password</h2>
      <p style="font-size: 14px; color: #475569; line-height: 1.6;">
        Hi ${userName || 'Creator'}, use the 6-digit verification code below to reset your Kreatrly password. This code expires in <strong>10 minutes</strong>.
      </p>
      <div style="margin: 24px 0; padding: 18px; background: #f5f3ff; border: 1px solid #ddd6fe; border-radius: 14px; text-align: center; font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #5b21b6;">
        ${otp}
      </div>
      <p style="font-size: 12px; color: #94a3b8;">If you did not request this reset, you can safely ignore this email.</p>
    </div>
  `;

  // 1. Brevo (Free 300 emails/day, no custom domain needed!)
  const brevoKey = process.env.BREVO_API_KEY?.trim();
  if (brevoKey) {
    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': brevoKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { name: fromName, email: fromEmail },
          to: [{ email: toEmail, name: userName || toEmail }],
          subject: `${otp} is your Kreatrly password reset code`,
          htmlContent: html,
        }),
      });
      if (res.ok) {
        return { delivered: true, provider: 'brevo' };
      }
      const errTxt = await res.text().catch(() => '');
      console.error('[OTP][Brevo] Failed:', res.status, errTxt);
    } catch (e) {
      console.error('[OTP][Brevo] Network error:', e);
    }
  }

  // 2. Resend (Free 3,000 emails/month)
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: `${fromName} <${fromEmail}>`,
          to: [toEmail],
          subject: `${otp} is your Kreatrly password reset code`,
          html,
        }),
      });
      if (res.ok) {
        return { delivered: true, provider: 'resend' };
      }
      const errTxt = await res.text().catch(() => '');
      console.error('[OTP][Resend] Failed:', res.status, errTxt);
    } catch (e) {
      console.error('[OTP][Resend] Network error:', e);
    }
  }

  // Fallback when no free API key is configured yet
  console.log(`[Kreatrly OTP][EMAIL -> ${toEmail}] Code: ${otp} (valid 10m)`);
  return {
    delivered: false,
    provider: 'console',
    note: 'Email OTP provider not configured yet. Add BREVO_API_KEY (free 300/day) or RESEND_API_KEY in Render/.env to send live emails.',
  };
}

export async function sendSmsOtp(
  toPhone: string,
  otp: string,
): Promise<OtpDeliveryResult> {
  const digits10 = toPhone.replace(/\D/g, '').slice(-10);

  // 1. Fast2SMS (India)
  const fast2SmsKey = process.env.FAST2SMS_API_KEY?.trim();
  if (fast2SmsKey && digits10.length === 10) {
    try {
      const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: fast2SmsKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'otp',
          variables_values: otp,
          numbers: digits10,
        }),
      });
      if (res.ok) {
        return { delivered: true, provider: 'fast2sms' };
      }
      const errTxt = await res.text().catch(() => '');
      console.error('[OTP][Fast2SMS] Failed:', res.status, errTxt);
    } catch (e) {
      console.error('[OTP][Fast2SMS] Network error:', e);
    }
  }

  // 2. Textbelt (Free test SMS via TEXTBELT_KEY=textbelt)
  const textbeltKey = process.env.TEXTBELT_KEY?.trim();
  if (textbeltKey) {
    try {
      const res = await fetch('https://textbelt.com/text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: toPhone,
          message: `Your Kreatrly password reset OTP is ${otp}. Valid for 10 minutes.`,
          key: textbeltKey,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        success?: boolean;
      };
      if (json?.success) {
        return { delivered: true, provider: 'textbelt' };
      }
    } catch (e) {
      console.error('[OTP][Textbelt] Network error:', e);
    }
  }

  console.log(`[Kreatrly OTP][SMS -> ${toPhone}] Code: ${otp} (valid 10m)`);
  return {
    delivered: false,
    provider: 'console',
    note: 'SMS OTP provider not configured yet. Add FAST2SMS_API_KEY or TEXTBELT_KEY in Render/.env to send live SMS.',
  };
}
