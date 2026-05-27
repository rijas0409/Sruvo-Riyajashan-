import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import nodemailer from "nodemailer";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";
import dotenv from "dotenv";
import cors from "cors";
import { readFileSync } from "fs";
import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';

dotenv.config();

// Supabase Initialization
const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error("Supabase credentials missing in environment vars.");
}

const supabase = createClient(supabaseUrl || "", supabaseKey || "");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Request logger
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// Test Route to verify API is working
app.get("/api/test", (req, res) => {
  res.json({ 
    status: "ok", 
    message: "API is reachable",
    env: {
      GMAIL_USER: !!process.env.GMAIL_USER,
      GMAIL_APP_PASSWORD: !!process.env.GMAIL_APP_PASSWORD,
      RESEND_API_KEY: !!process.env.RESEND_API_KEY,
      NODE_ENV: process.env.NODE_ENV
    }
  });
});

// API Route for sending emails via Gmail/Nodemailer
app.post("/api/send-welcome-email", async (req, res) => {
    const { email, name } = req.body;

    const user = process.env.GMAIL_USER;
    const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");

    if (!user || !pass) {
      console.error("Gmail credentials missing in environment. GMAIL_USER:", !!user, "GMAIL_APP_PASSWORD:", !!pass);
      return res.status(500).json({ error: "Server configuration error: Gmail credentials missing" });
    }

    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    console.log(`Attempting to send email to: ${email} using ${user}`);

    // Create transporter inside the route to ensure fresh connection and env vars
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass },
    });

    const mailOptions = {
      from: `"Sruvo" <noreply.sruvo@gmail.com>`,
      sender: user,
      to: email,
      subject: "You’re In — Sruvo Early Access Confirmed",
      html: `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">

<style>
  body {
    margin: 0;
    padding: 0;
    background: #f5f7fb;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial;
  }

  .wrapper {
    max-width: 600px;
    margin: auto;
    padding: 20px;
  }

  .container {
    background: linear-gradient(145deg, #ffffff, #f3f4f8);
    border-radius: 20px;
    padding: 35px 25px;
    text-align: center;
    box-shadow: 0 10px 40px rgba(0,0,0,0.05);
  }

  .logo-img {
    width: 130px;
    margin-bottom: 15px;
    display: block;
    margin-left: auto;
    margin-right: auto;
    filter: drop-shadow(0 5px 15px rgba(122,92,255,0.25));
  }

  .logo-text {
    font-size: 22px;
    font-weight: 600;
    color: #333;
    margin-bottom: 10px;
  }

  .tag {
    display: inline-block;
    font-size: 12px;
    padding: 6px 14px;
    border-radius: 50px;
    background: rgba(122,92,255,0.1);
    color: #7a5cff;
    margin-bottom: 20px;
    animation: fadePulse 2s infinite;
  }

  @keyframes fadePulse {
    0% { opacity: 1; }
    50% { opacity: 0.6; }
    100% { opacity: 1; }
  }

  h1 {
    font-size: 26px;
    margin-bottom: 10px;
    color: #222;
  }

  p {
    color: #666;
    font-size: 15px;
    line-height: 1.6;
  }

  .highlight {
    color: #7a5cff;
    font-weight: 600;
  }

  .card {
    background: #ffffff;
    border-radius: 16px;
    padding: 18px;
    margin: 20px 0;
    box-shadow: 0 6px 20px rgba(0,0,0,0.04);
  }

  .button {
    display: inline-block;
    margin-top: 20px;
    padding: 14px 26px;
    border-radius: 12px;
    background: linear-gradient(90deg, #ff7eb3, #7a5cff);
    color: #fff;
    text-decoration: none;
    font-weight: 600;
  }

  .footer {
    text-align: center;
    font-size: 12px;
    color: #888;
    margin-top: 20px;
  }

  .subtle {
    font-size: 11px;
    color: #aaa;
    margin-top: 10px;
    line-height: 1.5;
  }

</style>
</head>

<body>

<div class="wrapper">

  <div class="container">

    <!-- NEW LOGO -->
    <img src="https://lh3.googleusercontent.com/d/1n2SgWctS5RgMjR2Uouvq-KpsqW5_ASxx" 
         alt="Sruvo Logo" 
         class="logo-img">

    <div class="logo-text">Sruvo</div>

    <div class="tag">EARLY ACCESS CONFIRMED</div>

    <h1>The Future of <span class="highlight">Pet Care</span> is Here 🐾</h1>

    <p>
      Hi ${name}, we’ve successfully received your request for <span class="highlight">Sruvo Early Access</span>.
    </p>

    <div class="card">
      <p>
        You're now part of an exclusive community shaping the future of modern pet care.
      </p>
    </div>

    <p>
      We're carefully onboarding users to ensure a seamless and premium experience.
      You'll be among the first to explore our platform.
    </p>

    <a href="https://sruvo.vercel.app" class="button">Check Your Status</a>

    <p style="margin-top:25px;">
      Stay tuned — something amazing is coming your way 🚀
    </p>
  </div>

  <div class="footer">
    © 2026 Sruvo • Built with care for pets & their people
    <div class="subtle">
      This is an automated message from Sruvo — responses to this email are not monitored.<br>
      For assistance, please contact our support team.
    </div>
  </div>

</div>

</body>
</html>
      `,
    };

    try {
      await transporter.sendMail(mailOptions);
      console.log("Email sent successfully to:", email);
      res.status(200).json({ success: true });
    } catch (err: any) {
      console.error("Nodemailer Error (Welcome Email):", {
        code: err.code,
        command: err.command,
        response: err.response,
        message: err.message
      });
      res.status(500).json({ 
        error: "Email delivery failed", 
        details: err.message,
        code: err.code 
      });
    }
  });

  // API Route for Contact Form
  app.post("/api/contact", async (req, res) => {
    const { name, email, subject, message } = req.body;
    const user = process.env.GMAIL_USER;
    const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");

    // Save to Supabase
    try {
      console.log("Saving support ticket to Supabase:", { name, email, subject, message });
      const { error: dbError } = await supabase
        .from('support_tickets')
        .insert([
          {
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
          }
        ]);
      
      if (dbError) throw dbError;
      console.log("Support ticket saved successfully.");
    } catch (e) {
      console.error("Supabase Error:", e);
      // We continue even if DB fails, email is primary
    }

    if (!user || !pass) {
      console.error("Gmail credentials missing for contact form. GMAIL_USER:", !!user, "GMAIL_APP_PASSWORD:", !!pass);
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
      // Send both emails in parallel to save time and avoid timeouts
      await Promise.all([
        // 1. Send notification to admin (thesruvo@gmail.com)
        transporter.sendMail({
          from: `"Sruvo" <${user}>`,
          to: "thesruvo@gmail.com", // Dedicated admin inbox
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
</html>
        `
        }),
        // 2. Send automated response to the user
        transporter.sendMail({
          from: `"Sruvo" <noreply.sruvo@gmail.com>`,
          to: email,
          subject: "We’ve Received Your Message — Sruvo Support",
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
  .tag { font-size: 12px; background: #f0f0f0; color: #7a5cff; font-weight: bold; padding: 6px 12px; border-radius: 20px; display: inline-block; margin-bottom: 15px; }
  .footer { text-align: center; font-size: 12px; color: #888; margin-top: 20px; }
  .subtle { font-size: 11px; color: #aaa; margin-top: 10px; line-height: 1.5; }
</style>
</head>
<body>
<div class="wrapper">
  <div class="container">
    <img class="logo-img" src="https://lh3.googleusercontent.com/d/1n2SgWctS5RgMjR2Uouvq-KpsqW5_ASxx" alt="Sruvo Logo" />
    <div class="tag">REQUEST RECEIVED</div>
    <h1>We’ve Got Your Message ✉️</h1>
    <p>Hi ${name},</p>
    <p>Thank you for reaching out to <b>Sruvo</b>. We’ve successfully received your request regarding "<b>${subject}</b>".</p>
    <p>Our support team will connect with you within <b>24–48 hours</b>.</p>
  </div>
  <div class="footer">
    © 2026 Sruvo • Built with care for pets & their people  
    <div class="subtle">
      This is an automated message from Sruvo — responses to this email are not monitored.<br>  
      Our team will connect with you shortly.
    </div>
  </div>
</div>
</body>
</html>
        `
        })
      ]);

      res.status(200).json({ success: true });
    } catch (err: any) {
      console.error("Contact Email Error:", {
        code: err.code,
        command: err.command,
        response: err.response,
        message: err.message
      });
      res.status(500).json({ 
        error: "Failed to send message", 
        details: err.message,
        code: err.code
      });
    }
});

// Support Tickets API
app.get("/api/support-tickets", async (req, res) => {
    try {
        const { data, error } = await supabase
          .from('support_tickets')
          .select('*')
          .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        const tickets = data.map((t: any) => ({
          ...t,
          createdAt: t.created_at,
          adminResponse: t.admin_response,
          respondedAt: t.responded_at
        }));
        
        res.json(tickets);
    } catch (e) {
        console.error("Fetch support tickets error:", e);
        res.status(500).json({ error: "Failed to fetch tickets" });
    }
});

app.post("/api/respond-to-ticket", async (req, res) => {
    const { id, adminResponse, email, subject, originalMessage } = req.body;
    
    const user = process.env.GMAIL_USER;
    const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");

    if (!user || !pass) {
      return res.status(500).json({ error: "Gmail credentials missing" });
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass },
    });

    try {
        const { data: ticket } = await supabase
          .from('support_tickets')
          .select('conversation')
          .eq('id', id)
          .single();

        const currentConv = ticket?.conversation || [];
        const newMessage = {
          sender: 'admin',
          content: adminResponse,
          timestamp: new Date().toISOString()
        };

        const { error: dbError } = await supabase
          .from('support_tickets')
          .update({
            admin_response: adminResponse,
            status: "responded",
            responded_at: new Date(),
            conversation: [...currentConv, newMessage]
          })
          .eq('id', id);
        
        if (dbError) throw dbError;

        await transporter.sendMail({
          from: `"Sruvo" <${user}>`,
          to: email,
          subject: subject.includes('[SUPPORT]') ? (subject.startsWith('Re:') ? subject : `Re: ${subject}`) : `Re: [SUPPORT] ${subject}`,
          html: `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
  .wrapper { background-color: #f9fafc; padding: 40px 20px; }
  .container { max-width: 600px; margin: 0 auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.05); }
  .header { background: linear-gradient(135deg, #FF6A88 0%, #A76DFF 100%); padding: 30px; text-align: center; color: #fff; }
  .body { padding: 40px; }
  .response { font-size: 16px; color: #1a1a1a; margin-bottom: 30px; }
  .original-msg { border-left: 3px solid #7a5cff; padding-left: 20px; color: #666; font-size: 14px; background: #fcfaff; padding: 15px; border-radius: 4px; }
  .footer { padding: 20px; text-align: center; font-size: 12px; color: #999; }
</style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <h2 style="margin:0; font-size: 24px;">Support Update</h2>
      </div>
      <div class="body">
        <p>Hello,</p>
        <p>Thank you for reaching out to <b>Sruvo</b>. Our support team has reviewed your inquiry regarding "<b>${subject}</b>".</p>
        
        <div class="response">
          ${adminResponse.replace(/\n/g, '<br>')}
        </div>

        <div class="original-msg">
          <p style="margin-top:0; font-weight: 600;">Original Message:</p>
          ${originalMessage.replace(/\n/g, '<br>')}
        </div>
      </div>
      <div class="footer">
        © 2026 Sruvo • Modern Pet Care Solutions<br>
        This email is part of your support request thread.
      </div>
    </div>
  </div>
</body>
</html>
          `
        });

        res.json({ success: true });
    } catch (e) {
        console.error("Respond error:", e);
        res.status(500).json({ error: "Failed to respond" });
    }
});

app.post("/api/support-tickets/:id/respond", async (req, res) => {
    const { id } = req.params;
    const { adminResponse, email, subject, originalMessage } = req.body;
    
    const user = process.env.GMAIL_USER;
    const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
 
    if (!user || !pass) {
      return res.status(500).json({ error: "Gmail credentials missing" });
    }
 
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass },
    });
 
    try {
        const { data: ticket } = await supabase
          .from('support_tickets')
          .select('conversation')
          .eq('id', id)
          .single();

        const currentConv = ticket?.conversation || [];
        const newMessage = {
          sender: 'admin',
          content: adminResponse,
          timestamp: new Date().toISOString()
        };

        // Update ticket
        const { error: dbError } = await supabase
          .from('support_tickets')
          .update({
            admin_response: adminResponse,
            status: "responded",
            responded_at: new Date(),
            conversation: [...currentConv, newMessage]
          })
          .eq('id', id);
        
        if (dbError) throw dbError;

        // Send email response with a premium template
        await transporter.sendMail({
          from: `"Sruvo" <${user}>`,
          to: email,
          subject: subject.includes('[SUPPORT]') ? (subject.startsWith('Re:') ? subject : `Re: ${subject}`) : `Re: [SUPPORT] ${subject}`,
          html: `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
  .wrapper { background-color: #f9fafc; padding: 40px 20px; }
  .container { max-width: 600px; margin: 0 auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.05); }
  .header { background: linear-gradient(135deg, #FF6A88 0%, #A76DFF 100%); padding: 30px; text-align: center; color: #fff; }
  .body { padding: 40px; }
  .response { font-size: 16px; color: #1a1a1a; margin-bottom: 30px; }
  .original-msg { border-left: 3px solid #7a5cff; padding-left: 20px; color: #666; font-size: 14px; background: #fcfaff; padding: 15px; border-radius: 4px; }
  .footer { padding: 20px; text-align: center; font-size: 12px; color: #999; }
</style>
</head>
<body>
  <div class="wrapper">
    <div class="container">
      <div class="header">
        <h2 style="margin:0; font-size: 24px;">Support Update</h2>
      </div>
      <div class="body">
        <p>Hello,</p>
        <p>Thank you for reaching out to <b>Sruvo</b>. Our support team has reviewed your inquiry regarding "<b>${subject}</b>".</p>
        
        <div class="response">
          ${adminResponse.replace(/\n/g, '<br>')}
        </div>

        <div class="original-msg">
          <p style="margin-top:0; font-weight: 600;">Original Message:</p>
          ${originalMessage.replace(/\n/g, '<br>')}
        </div>
      </div>
      <div class="footer">
        © 2026 Sruvo • Modern Pet Care Solutions<br>
        This email is part of your support request thread.
      </div>
    </div>
  </div>
</body>
</html>
          `
        });

        res.json({ success: true });
    } catch (e) {
        console.error("Respond to support ticket error:", e);
        res.status(500).json({ error: "Failed to respond to ticket" });
    }
});

app.post("/api/sync-emails", async (req, res) => {
    const user = process.env.GMAIL_USER;
    const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");

    if (!user || !pass) {
        return res.status(500).json({ error: "Gmail credentials missing for sync" });
    }

    const client = new ImapFlow({
        host: 'imap.gmail.com',
        port: 993,
        secure: true,
        auth: { user, pass },
        logger: false,
    });

    try {
        await client.connect();
        const lock = await client.getMailboxLock('INBOX');

        try {
            const searchResult = await client.search({ seen: false });
            const messages = searchResult || [];
            
            for (const uid of messages) {
                const message = await client.fetchOne(uid.toString(), { source: true });
                if (!message || !message.source) continue;

                const parsed = await simpleParser(message.source);
                const subject = parsed.subject || '';
                const from = parsed.from?.value[0]?.address || '';
                const body = parsed.text || '';

                if (subject.includes('[SUPPORT]')) {
                    const cleanSubject = subject.replace('Re: ', '').replace('[SUPPORT] ', '').trim();
                    
                    const { data: tickets } = await supabase
                        .from('support_tickets')
                        .select('*')
                        .filter('subject', 'ilike', `%${cleanSubject}%`) // Match subject first
                        .limit(5); // Get a few candidates

                    if (tickets && tickets.length > 0) {
                        // Find the right ticket by matching either user email or checking if it's an admin reply
                        const ticket = tickets.find(t => t.email === from || from === 'thesruvo@gmail.com');
                        
                        if (ticket) {
                            const currentConv = ticket.conversation || [];
                            const isDuplicate = currentConv.some((m: any) => m.content === body);
                            
                            if (!isDuplicate) {
                                const newMessage = {
                                    sender: from === 'thesruvo@gmail.com' ? 'admin' : 'user',
                                    content: body,
                                    timestamp: new Date().toISOString()
                                };
                                
                                await supabase
                                    .from('support_tickets')
                                    .update({ 
                                        conversation: [...currentConv, newMessage],
                                        status: from === 'thesruvo@gmail.com' ? 'responded' : 'pending'
                                    })
                                    .eq('id', ticket.id);
                            }
                        }
                    }
                }
                await client.messageFlagsAdd(uid.toString(), ['\\Seen']);
            }
        } finally {
            lock.release();
        }

        await client.logout();
        res.json({ success: true });
    } catch (err: any) {
        console.error("Express Sync Error:", err);
        res.status(500).json({ error: err.message });
    }
});

// API Route for Veterinary Partner Application Confirmation
app.post("/api/send-partner-email", async (req, res) => {
    const { email, name } = req.body;

    const user = process.env.GMAIL_USER;
    const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");

    if (!user || !pass) {
      console.error("Gmail credentials missing for partner email. GMAIL_USER:", !!user, "GMAIL_APP_PASSWORD:", !!pass);
      return res.status(500).json({ error: "Gmail credentials missing" });
    }

    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass },
    });

    const mailOptions = {
      from: `"Sruvo" <noreply.sruvo@gmail.com>`,
      to: email,
      subject: "We’ve Received Your Veterinary Partner Application",
      html: `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>
  body {
    margin: 0;
    padding: 0;
    background-color: #f8fafc;
    font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .wrapper {
    width: 100%;
    table-layout: fixed;
    background-color: #f8fafc;
    padding-bottom: 40px;
  }
  .main {
    background-color: #ffffff;
    margin: 0 auto;
    width: 100%;
    max-width: 600px;
    border-spacing: 0;
    font-family: sans-serif;
    color: #4a4a4a;
    border-radius: 24px;
    overflow: hidden;
    margin-top: 40px;
    box-shadow: 0 20px 50px rgba(0,0,0,0.05);
  }
  .header {
    padding: 40px 0 20px;
    text-align: center;
  }
  .logo-img {
    width: 70px;
    height: auto;
    display: block;
    margin: 0 auto 12px;
  }
  .brand-name {
    font-size: 32px;
    font-weight: 800;
    margin: 0;
    letter-spacing: -1px;
    color: #7a5cff;
  }
  .content {
    padding: 0 40px 40px;
    text-align: center;
  }
  .tag {
    display: inline-block;
    background-color: #f0eaff;
    color: #7a5cff;
    font-size: 11px;
    font-weight: 700;
    padding: 8px 16px;
    border-radius: 100px;
    text-transform: uppercase;
    letter-spacing: 1px;
    margin-bottom: 24px;
  }
  h1 {
    font-size: 28px;
    color: #1a1a1a;
    margin: 0 0 16px;
    line-height: 1.2;
    font-weight: 800;
  }
  p {
    font-size: 16px;
    line-height: 1.6;
    color: #555555;
    margin: 0 0 24px;
  }
  .info-card {
    background-color: #fcfaff;
    border: 1px solid #f0eaff;
    border-radius: 16px;
    padding: 24px;
    margin-bottom: 32px;
    text-align: left;
  }
  .next-steps {
    background: linear-gradient(135deg, #ffffff, #f9f8ff);
    border-radius: 16px;
    padding: 24px;
    margin-bottom: 32px;
    text-align: left;
    border: 1px solid #eee;
  }
  .step-title {
    font-weight: 700;
    color: #1a1a1a;
    margin-bottom: 12px;
    display: block;
    font-size: 15px;
  }
  .step-item {
    margin-bottom: 8px;
    font-size: 14px;
    color: #666;
    display: block;
  }
  .btn-container {
    padding: 20px 0;
  }
  .button {
    background-color: #7a5cff;
    background: linear-gradient(90deg, #ff7eb3, #7a5cff);
    color: #ffffff !important;
    text-decoration: none;
    padding: 16px 40px;
    border-radius: 14px;
    font-weight: 700;
    font-size: 16px;
    display: inline-block;
    box-shadow: 0 10px 25px rgba(122, 92, 255, 0.3);
  }
  .footer {
    text-align: center;
    padding: 30px 0;
    color: #999999;
    font-size: 12px;
  }
  .footer p {
    font-size: 12px;
    margin-bottom: 8px;
  }
  @media screen and (max-width: 600px) {
    .main {
      margin-top: 20px;
      border-radius: 0;
    }
    .content {
      padding: 0 24px 40px;
    }
    h1 {
      font-size: 24px;
    }
  }
</style>
</head>
<body>
  <center class="wrapper">
    <table class="main" width="100%">
      <tr>
        <td class="header">
          <img src="https://lh3.googleusercontent.com/d/1n2SgWctS5RgMjR2Uouvq-KpsqW5_ASxx" alt="Sruvo Logo" class="logo-img">
          <h2 class="brand-name">Sruvo</h2>
        </td>
      </tr>
      <tr>
        <td class="content">
          <div class="tag">Application Received</div>
          <h1>🚀 You're One Step Closer to Joining Sruvo</h1>
          <p>Hi <strong>${name}</strong>,</p>
          <p>Your application to become a <strong>Veterinary Partner</strong> has been successfully submitted. We’re excited to review your profile and explore a potential partnership.</p>
          
          <div class="info-card">
            <p style="margin:0; font-size: 14px;">Our team carefully evaluates each application to ensure we maintain a trusted, high-quality network for pet parents across the ecosystem.</p>
          </div>

          <div class="next-steps">
            <span class="step-title">⏱ What happens next?</span>
            <span class="step-item">• Our team is currently reviewing your credentials.</span>
            <span class="step-item">• We may reach out for additional verification if needed.</span>
            <span class="step-item">• You will receive a status update within <strong>24–48 hours</strong>.</span>
          </div>

          <div class="btn-container">
            <a href="https://sruvo.com/how-it-works" class="button">Explore the Platform</a>
          </div>

          <p style="margin-top: 32px; font-size: 14px; color: #888;">We appreciate your interest in building a better future for pet care with us 🐾</p>
        </td>
      </tr>
    </table>
    <div class="footer">
      <p>© 2026 Sruvo • Built with care for pets & their people</p>
      <p>This is an automated message — replies to this email are not monitored.</p>
    </div>
  </center>
</body>
</html>
      `,
    };

    try {
      await transporter.sendMail(mailOptions);
      res.status(200).json({ success: true });
    } catch (err: any) {
      console.error("Partner Email Error:", {
        code: err.code,
        command: err.command,
        response: err.response,
        message: err.message
      });
      res.status(500).json({ 
        error: "Partner application confirmation failed", 
        details: err.message,
        code: err.code
      });
    }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

console.log("Starting server process...");

startServer().catch(err => {
  console.error("CRITICAL: Failed to start server:", err);
  // Try one last-ditch effort to listen to port 3000 so the proxy doesn't hang
  try {
    app.listen(PORT, "0.0.0.0", () => {
       console.log("Emergency fallback listener started on port 3000");
    });
  } catch (e) {
    // Ignore error if already listening
  }
});

export default app;
