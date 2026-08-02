export interface EmailOptions {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface SMSOptions {
  to: string;
  message: string;
}

export interface NotificationResult {
  success: boolean;
  channel: 'email' | 'sms';
  provider: string;
  recipient: string;
  error?: string;
}

/**
 * Dispatches an Email notification using HTTP Email API (Resend / SendGrid / Webhook) or falls back to simulated delivery log.
 */
export async function sendEmailNotification(options: EmailOptions): Promise<NotificationResult> {
  const { to, subject, text, html } = options;

  if (!to || !to.trim()) {
    return { success: false, channel: 'email', provider: 'none', recipient: to, error: 'Recipient email is missing' };
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  const emailApiUrl = process.env.EMAIL_API_URL;
  const emailApiKey = process.env.EMAIL_API_KEY;
  const smtpFrom = process.env.SMTP_FROM || '"Railway CLI Monitoring" <no-reply@railway.gov.in>';

  try {
    // 1. Check for Resend API configuration
    if (resendApiKey) {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: smtpFrom,
          to: [to],
          subject,
          text,
          html: html || `<p>${text.replace(/\n/g, '<br/>')}</p>`,
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.error('[EMAIL SERVICE - RESEND ERROR]', errText);
        throw new Error(`Resend API failed: ${res.statusText}`);
      }

      console.log(`[EMAIL SERVICE - SENT VIA RESEND] To: ${to} | Subject: ${subject}`);
      return { success: true, channel: 'email', provider: 'resend', recipient: to };
    }

    // 2. Check for custom HTTP Email Webhook / Gateway
    if (emailApiUrl) {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (emailApiKey) headers['Authorization'] = `Bearer ${emailApiKey}`;

      const res = await fetch(emailApiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({ to, subject, text, html: html || text, from: smtpFrom }),
      });

      if (!res.ok) {
        throw new Error(`Email Webhook API failed: ${res.statusText}`);
      }

      console.log(`[EMAIL SERVICE - SENT VIA HTTP GATEWAY] To: ${to} | Subject: ${subject}`);
      return { success: true, channel: 'email', provider: 'http_gateway', recipient: to };
    }

    // 3. Fallback: Log simulated dispatch (Development / No credentials configured)
    console.log(`\n=================== [EMAIL SERVICE - DISPATCH] ===================`);
    console.log(`To:       ${to}`);
    console.log(`From:     ${smtpFrom}`);
    console.log(`Subject:  ${subject}`);
    console.log(`Body:\n${text}`);
    console.log(`===================================================================\n`);

    return { success: true, channel: 'email', provider: 'simulated', recipient: to };
  } catch (error) {
    console.error(`[EMAIL SERVICE FAILED] To: ${to} | Error:`, error);
    return {
      success: false,
      channel: 'email',
      provider: 'error',
      recipient: to,
      error: error instanceof Error ? error.message : 'Failed to send email',
    };
  }
}

/**
 * Dispatches an SMS notification using Twilio / HTTP Gateway or falls back to simulated delivery log.
 */
export async function sendSMSNotification(options: SMSOptions): Promise<NotificationResult> {
  const { to, message } = options;

  if (!to || !to.trim()) {
    return { success: false, channel: 'sms', provider: 'none', recipient: to, error: 'Recipient phone number is missing' };
  }

  const twilioSid = process.env.TWILIO_SID;
  const twilioToken = process.env.TWILIO_TOKEN;
  const twilioPhone = process.env.TWILIO_PHONE;
  const smsApiUrl = process.env.SMS_API_URL;
  const smsApiKey = process.env.SMS_API_KEY;

  try {
    // 1. Check Twilio configuration
    if (twilioSid && twilioToken && twilioPhone) {
      const authHeader = 'Basic ' + Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
      const params = new URLSearchParams({
        To: to,
        From: twilioPhone,
        Body: message,
      });

      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
        method: 'POST',
        headers: {
          'Authorization': authHeader,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });

      if (!res.ok) {
        const errText = await res.text();
        console.error('[SMS SERVICE - TWILIO ERROR]', errText);
        throw new Error(`Twilio API failed: ${res.statusText}`);
      }

      console.log(`[SMS SERVICE - SENT VIA TWILIO] To: ${to}`);
      return { success: true, channel: 'sms', provider: 'twilio', recipient: to };
    }

    // 2. Check Generic HTTP Gateway configuration (e.g. MSG91 or custom gateway)
    if (smsApiUrl) {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (smsApiKey) headers['Authorization'] = `Bearer ${smsApiKey}`;

      const res = await fetch(smsApiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({ to, message }),
      });

      if (!res.ok) {
        throw new Error(`SMS Gateway API failed: ${res.statusText}`);
      }

      console.log(`[SMS SERVICE - SENT VIA HTTP GATEWAY] To: ${to}`);
      return { success: true, channel: 'sms', provider: 'http_gateway', recipient: to };
    }

    // 3. Fallback: Log simulated dispatch (Development / No credentials configured)
    console.log(`\n==================== [SMS SERVICE - DISPATCH] ====================`);
    console.log(`To:       ${to}`);
    console.log(`Message:  ${message}`);
    console.log(`===================================================================\n`);

    return { success: true, channel: 'sms', provider: 'simulated', recipient: to };
  } catch (error) {
    console.error(`[SMS SERVICE FAILED] To: ${to} | Error:`, error);
    return {
      success: false,
      channel: 'sms',
      provider: 'error',
      recipient: to,
      error: error instanceof Error ? error.message : 'Failed to send SMS',
    };
  }
}
