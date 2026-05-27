import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { createClient } from "@supabase/supabase-js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, "");
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

  if (!user || !pass || !supabaseUrl || !supabaseKey) {
    return res.status(500).json({ error: "Sync configuration mismatch" });
  }

  const client = new ImapFlow({
    host: 'imap.gmail.com',
    port: 993,
    secure: true,
    auth: { user, pass },
    logger: false,
  });

  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    await client.connect();
    const lock = await client.getMailboxLock('INBOX');

    try {
      // Find unread messages
      const searchResult = await client.search({ seen: false });
      const messages = searchResult || [];
      
      for (const uid of messages) {
        const message = await client.fetchOne(uid.toString(), { source: true });
        if (!message || !message.source) continue;

        const parsed = await simpleParser(message.source);
        const subject = parsed.subject || '';
        const from = parsed.from?.value[0]?.address || '';
        const body = parsed.text || '';

        // Extract ID from subject if present or try to match email
        // We look for [SUPPORT] prefix
        if (subject.includes('[SUPPORT]')) {
          // Find the ticket in DB
          const cleanSubject = subject.replace('Re: ', '').replace('[SUPPORT] ', '').trim();
          
          const { data: tickets } = await supabase
            .from('support_tickets')
            .select('*')
            .filter('subject', 'ilike', `%${cleanSubject}%`)
            .limit(5);

          if (tickets && tickets.length > 0) {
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
                
                let updateData: any = { 
                    status: from === 'thesruvo@gmail.com' ? 'responded' : 'pending'
                };

                if ('conversation' in ticket) {
                    updateData.conversation = [...currentConv, newMessage];
                }
                
                const { error: syncUpdateErr } = await supabase
                  .from('support_tickets')
                  .update(updateData)
                  .eq('id', ticket.id);

                if (syncUpdateErr && updateData.conversation) {
                    // Fallback if conversation column fails
                    await supabase
                      .from('support_tickets')
                      .update({ 
                          status: from === 'thesruvo@gmail.com' ? 'responded' : 'pending'
                      })
                      .eq('id', ticket.id);
                }
              }
            }
          }
        }
        
        // Mark as seen so we don't process again
        await client.messageFlagsAdd(uid.toString(), ['\\Seen']);
      }
    } finally {
      lock.release();
    }

    await client.logout();
    return res.status(200).json({ success: true });
  } catch (err: any) {
    console.error("Sync Error:", err);
    return res.status(500).json({ error: err.message });
  }
}
