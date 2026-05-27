
import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";

interface Ticket {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
  conversation?: { sender: 'user' | 'admin'; content: string; timestamp: string }[];
  adminResponse?: string;
  respondedAt?: string;
}

export default function SupportDashboard() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'responded'>('all');

  const fetchTickets = async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      console.log("Fetching tickets...");
      const res = await fetch("/api/support-tickets", { cache: "no-store" });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Server error: ${res.status}`);
      }
      const data = await res.json();
      console.log(`Fetched ${data.length} tickets`);
      setTickets(data);
      if (data.length > 0 && !selectedTicketId) {
        setSelectedTicketId(data[0].id);
      }
    } catch (err: any) {
      console.error("Fetch error:", err);
      // We'll show an error in the UI instead of just logging
      if (showLoading) {
        setTickets([]); // Clear to avoid stale data
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      await fetch("/api/sync-emails", { method: "POST" });
      await fetchTickets(false);
    } catch (err) {
      console.error("Sync error:", err);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    fetchTickets();
    handleSync(); // Sync on load
    
    // Auto-sync every 2 minutes
    const interval = setInterval(handleSync, 120000);
    return () => clearInterval(interval);
  }, []);

  const selectedTicket = tickets.find(t => t.id === selectedTicketId);

  const handleRespond = async () => {
    if (!selectedTicket || !replyText.trim()) return;
    
    setSending(true);
    try {
      const response = await fetch(`/api/respond-to-ticket`, {
        method: "POST",
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          id: selectedTicket.id,
          adminResponse: replyText, 
          email: selectedTicket.email, 
          subject: selectedTicket.subject, 
          originalMessage: selectedTicket.message 
        })
      });

      if (response.ok) {
        setTickets(tickets.map(t => t.id === selectedTicket.id ? { 
          ...t, 
          status: 'responded', 
          adminResponse: replyText,
          respondedAt: new Date().toISOString()
        } : t));
        setReplyText("");
      } else {
        const errorData = await response.json().catch(() => ({ error: "Unknown error" }));
        alert(`Failed to send response: ${errorData.error || response.statusText}`);
      }
    } catch (err: any) {
      console.error("Reply error:", err);
      alert(`An error occurred: ${err.message}`);
    } finally {
      setSending(false);
    }
  };

  const filteredTickets = tickets.filter(t => {
    if (filter === 'all') return true;
    return t.status === filter;
  });

  if (loading && tickets.length === 0) {
    return (
      <div className="flex items-center justify-center h-[600px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-180px)] flex flex-col">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Support Workspace</h2>
          <p className="text-slate-500 text-sm mt-1">Manage and respond to user inquiries in real-time.</p>
        </div>
        <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
          {(['all', 'pending', 'responded'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                filter === f 
                  ? "bg-white dark:bg-slate-700 shadow-sm text-primary" 
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 flex gap-6 overflow-hidden">
        {/* Ticket List Sidebar */}
        <div className="w-80 flex flex-col bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 font-bold text-sm uppercase tracking-wider text-slate-400">
            Inbox ({filteredTickets.length})
          </div>
          <div className="flex-1 overflow-y-auto">
            {filteredTickets.map(ticket => (
              <button
                key={ticket.id}
                onClick={() => setSelectedTicketId(ticket.id)}
                className={`w-full text-left p-4 border-b border-slate-50 dark:border-slate-800 transition-all hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                  selectedTicketId === ticket.id ? "bg-slate-50 dark:bg-slate-800 ring-2 ring-inset ring-primary" : ""
                }`}
              >
                <div className="flex justify-between items-start mb-1">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                    ticket.status === 'responded' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                    {ticket.status}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {new Date(ticket.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <h4 className="font-bold text-sm truncate">{ticket.subject}</h4>
                <p className="text-xs text-slate-500 truncate">{ticket.email}</p>
              </button>
            ))}
            {filteredTickets.length === 0 && (
              <div className="p-8 text-center text-slate-400 text-sm">
                No tickets found.
              </div>
            )}
          </div>
        </div>

        {/* Ticket Details & Reply Area */}
        <div className="flex-1 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm flex flex-col">
          <AnimatePresence mode="wait">
            {selectedTicket ? (
              <motion.div 
                key={selectedTicket.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col h-full"
              >
                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto p-8 bg-slate-50/30 dark:bg-slate-900/50">
                  <div className="mb-8">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                         <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                           {selectedTicket.name.charAt(0)}
                         </div>
                         <div>
                           <h3 className="font-bold text-xl">{selectedTicket.name}</h3>
                           <p className="text-slate-500 text-sm">{selectedTicket.email}</p>
                         </div>
                      </div>
                      <motion.button 
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleSync}
                        disabled={syncing}
                        className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border dark:border-slate-700 rounded-xl text-xs font-bold shadow-sm"
                      >
                        <span className={`material-symbols-outlined text-sm ${syncing ? 'animate-spin' : ''}`}>sync</span>
                        {syncing ? 'Syncing...' : 'Sync Replies'}
                      </motion.button>
                    </div>
                    <div className="h-px bg-slate-100 dark:bg-slate-800 my-6" />
                    <div className="space-y-2">
                       <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Subject</label>
                       <p className="text-lg font-bold text-slate-800 dark:text-slate-100">{selectedTicket.subject}</p>
                    </div>
                  </div>

                  {/* Conversation Thread */}
                  <div className="space-y-6">
                    {(selectedTicket.conversation && selectedTicket.conversation.length > 0 ? selectedTicket.conversation : [
                      { sender: 'user', content: selectedTicket.message, timestamp: selectedTicket.createdAt }
                    ]).map((msg, idx) => (
                      <div key={idx} className={`flex ${msg.sender === 'admin' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] rounded-2xl p-4 ${
                          msg.sender === 'admin' 
                            ? "bg-primary text-white shadow-lg shadow-primary/20" 
                            : "bg-white dark:bg-slate-800 border dark:border-slate-700 text-slate-700 dark:text-slate-200"
                        }`}>
                          <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                          <p className={`text-[10px] mt-2 ${msg.sender === 'admin' ? 'text-white/60' : 'text-slate-400'}`}>
                            {new Date(msg.timestamp).toLocaleString([], { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Reply Footer */}
                <div className="p-6 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                    <div className="relative group">
                      <textarea
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder="Type your response to the user..."
                        className="w-full p-5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all min-h-[150px] text-sm"
                      />
                      <div className="absolute bottom-4 right-4 flex gap-3">
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={handleRespond}
                          disabled={sending || !replyText.trim()}
                          className="px-8 py-3 bg-primary text-on-primary rounded-xl font-bold text-sm shadow-lg shadow-primary/20 hover:shadow-primary/40 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2"
                        >
                          {sending ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                              Sending...
                            </>
                          ) : (
                            <>
                              <span className="material-symbols-outlined text-sm">send</span>
                              Send Response
                            </>
                          )}
                        </motion.button>
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-3 italic">
                      User will receive an email from Sruvo (noreply.sruvo@gmail.com)
                    </p>
                </div>
              </motion.div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-12 text-center">
                <span className="material-symbols-outlined text-6xl mb-4">mail_outline</span>
                <p className="text-lg font-medium">Select a ticket to view details</p>
                <p className="text-sm mt-1">Select an item from the sidebar to start responding.</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
