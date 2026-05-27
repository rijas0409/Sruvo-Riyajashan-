import type { VercelRequest, VercelResponse } from '@vercel/node';
import nodemailer from "nodemailer";
import { createClient } from "@supabase/supabase-js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { id, adminResponse, email, subject = "No Subject", originalMessage = "" } = req.body;
  
  if (!id || !adminResponse || !email) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

  if (!user || !pass || !supabaseUrl || !supabaseKey) {
    console.error("Vercel Config Error: Env vars missing");
    return res.status(500).json({ error: "Server configuration error (env vars missing)" });
  }

  const supabase = createClient(supabaseUrl, supabaseKey);
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });

  try {
    console.log(`Responding to ticket ${id} for ${email}`);

    // 1. Fetch current conversation to append
    const { data: ticket, error: fetchError } = await supabase
      .from('support_tickets')
      .select('conversation')
      .eq('id', id)
      .single();

    if (fetchError) {
        console.error("Vercel Fetch Error for ID", id, ":", fetchError);
        return res.status(404).json({ error: `Ticket not found (ID: ${id})` });
    }

    // 2. Update ticket in Supabase
    let updateData: any = {
      admin_response: adminResponse,
      status: "responded",
      responded_at: new Date()
    };

    // Only add conversation if we successfully fetched it (implies column exists)
    if (ticket && 'conversation' in ticket) {
      const currentConv = ticket?.conversation || [];
      const newMessage = {
        sender: 'admin',
        content: adminResponse,
        timestamp: new Date().toISOString()
      };
      updateData.conversation = [...currentConv, newMessage];
    }

    const { error: dbError } = await supabase
      .from('support_tickets')
      .update(updateData)
      .eq('id', id);
    
    if (dbError) {
        console.error("Vercel Database Update Error:", dbError);
        // Second fallback: if it failed, maybe because of conversation? 
        // Although we checked existence, maybe it failed for other reasons.
        // We TRY one more time with absolute bare minimum
        if (updateData.conversation) {
            const { error: retryError } = await supabase
              .from('support_tickets')
              .update({
                admin_response: adminResponse,
                status: "responded",
                responded_at: new Date()
              })
              .eq('id', id);
            
            if (retryError) {
                console.error("Vercel Database Retry Error:", retryError);
                return res.status(500).json({ error: "Database update failed: " + retryError.message });
            }
        } else {
            return res.status(500).json({ error: "Failed to update database: " + dbError.message });
        }
    }

    // 3. Send email response
    console.log(`Sending response email to ${email}...`);
    await transporter.sendMail({
      from: `"Sruvo" <${user}>`,
      to: email,
      subject: (subject || "").includes('[SUPPORT]') ? (subject.startsWith('Re:') ? subject : `Re: ${subject}`) : `Re: [SUPPORT] ${subject}`,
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

    return res.status(200).json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
}
