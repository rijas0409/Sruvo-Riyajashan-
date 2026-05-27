import type { VercelRequest, VercelResponse } from '@vercel/node';
import nodemailer from "nodemailer";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { name, email, subject, message } = req.body;
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");

  // Supabase Initialization
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  
  if (supabaseUrl && supabaseKey) {
    try {
      const { createClient } = await import("@supabase/supabase-js");
      const supabase = createClient(supabaseUrl, supabaseKey);
      let insertData: any = {
        name,
        email,
        subject,
        message,
        status: "pending",
        conversation: [
          {
            sender: 'user',
            content: message,
            timestamp: new Date().toISOString()
          }
        ],
        created_at: new Date()
      };

      const { error: dbError } = await supabase
        .from('support_tickets')
        .insert([insertData]);
        
      if (dbError) {
        console.error("Supabase API Error:", dbError);
        // Fallback: try without conversation column
        const { error: retryError } = await supabase
          .from('support_tickets')
          .insert([{
            name,
            email,
            subject,
            message,
            status: "pending",
            created_at: new Date()
          }]);
        
        if (retryError) {
          return res.status(500).json({ error: "Database error after fallback: " + retryError.message });
        }
      }
    } catch (e: any) {
      console.error("Supabase Exception in API:", e);
      return res.status(500).json({ error: "Failed to connect to database: " + e.message });
    }
  } else {
    return res.status(500).json({ error: "Supabase configuration missing" });
  }

  if (!user || !pass) {
    return res.status(500).json({ error: "Gmail credentials missing" });
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });

  const dateTime = new Date().toLocaleString('en-US', { 
    timeZone: 'Asia/Kolkata',
    dateStyle: 'full',
    timeStyle: 'short'
  });

  const replyBody = encodeURIComponent(`\n\n\n--- Original Message ---\nFrom: ${name} <${email}>\nDate: ${dateTime}\nSubject: ${subject}\n\n${message}`);

  try {
    await Promise.all([
      // 1. Send notification to admin (thesruvo@gmail.com)
      transporter.sendMail({
        from: `"Sruvo" <${user}>`,
        to: "thesruvo@gmail.com",
        replyTo: email,
        subject: `[SUPPORT] ${subject}`,
        text: `Name: ${name}\nEmail: ${email}\nSubject: ${subject}\nMessage: ${message}`,
        html: `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  body { font-family: sans-serif; background: #f4f4f4; padding: 20px; }
  .card { background: #fff; padding: 20px; border-radius: 10px; border: 1px solid #ddd; }
  .label { font-size: 12px; color: #888; margin-top: 10px; }
  .value { font-size: 16px; font-weight: bold; color: #333; }
  .message { background: #f9f9f9; padding: 15px; border-radius: 5px; margin-top: 10px; border: 1px solid #eee; }
</style>
</head>
<body>
  <div class="card">
    <h2 style="color: #7a5cff; margin-top: 0;">New Support Request</h2>
    <div class="label">From</div>
    <div class="value">${name} (${email})</div>
    <div class="label">Subject</div>
    <div class="value">${subject}</div>
    <div class="label">Message</div>
    <div class="message">${message.replace(/\n/g, '<br>')}</div>
    <div style="margin-top: 20px;">
      <a href="https://sruvo.vercel.app/admin" style="background: #7a5cff; color: #fff; padding: 10px 20px; text-decoration: none; border-radius: 5px;">View in Admin Panel</a>
    </div>
  </div>
</body>
</html>`
      }),
      // 2. Send automated response to user
      transporter.sendMail({
        from: `"Sruvo" <${user}>`,
        to: email,
        subject: `[SUPPORT] Re: ${subject} — We’ve Received Your Message`,
        html: `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
  body { margin: 0; padding: 0; background: #f5f7fb; font-family: Arial, sans-serif; }
  .wrapper { max-width: 600px; margin: auto; padding: 20px; }
  .container { background: #ffffff; border-radius: 20px; padding: 30px 20px; text-align: center; box-shadow: 0 10px 30px rgba(0,0,0,0.05); }
  .logo-img { width: 120px; margin-bottom: 15px; }
  h1 { font-size: 24px; color: #222; margin-bottom: 10px; }
  p { color: #666; font-size: 14px; line-height: 1.6; }
</style>
</head>
<body>
<div class="wrapper">
  <div class="container">
    <img class="logo-img" src="https://lh3.googleusercontent.com/d/1n2SgWctS5RgMjR2Uouvq-KpsqW5_ASxx" alt="Sruvo Logo" />
    <h1>We’ve Got Your Message ✉️</h1>
    <p>Hi ${name},</p>
    <p>Thank you for reaching out to <b>Sruvo</b>. We’ve successfully received your request regarding "<b>${subject}</b>".</p>
    <p>Our support team will connect with you within <b>24–48 hours</b>.</p>
  </div>
</div>
</body>
</html>`
      })
    ]);
    return res.status(200).json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}
