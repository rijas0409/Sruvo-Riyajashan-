
import { useState, useEffect } from "react";
import { motion } from "motion/react";

interface Ticket {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  createdAt: any;
  adminResponse?: string;
}

export default function SupportDashboard() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [reply, setReply] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/support-tickets", { cache: "no-store" })
      .then(res => {
        if (!res.ok) throw new Error("Failed to fetch tickets");
        return res.json();
      })
      .then(data => {
        setTickets(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Fetch error:", err);
        setLoading(false);
      });
  }, []);

  const handleRespond = async (id: string, email: string, subject: string, originalMessage: string) => {
    const adminResponse = reply[id];
    if (!adminResponse) return;

    await fetch(`/api/support-tickets/${id}/respond`, {
      method: "POST",
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ adminResponse, email, subject, originalMessage })
    });
    
    // Refresh tickets
    setTickets(tickets.map(t => t.id === id ? { ...t, status: 'responded', adminResponse } : t));
    setReply(prev => ({ ...prev, [id]: '' }));
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold">Support Tickets</h2>
      {tickets.map(ticket => (
        <div key={ticket.id} className="bg-white dark:bg-slate-800 p-6 rounded-2xl border shadow-sm">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="font-bold text-lg">{ticket.subject}</h3>
              <p className="text-sm text-slate-500">{ticket.name} ({ticket.email})</p>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${ticket.status === 'responded' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
              {ticket.status}
            </span>
          </div>
          <p className="text-slate-700 dark:text-slate-300 mb-4">{ticket.message}</p>
          
          {ticket.status === 'pending' ? (
            <div className="space-y-4">
              <textarea 
                className="w-full p-3 rounded-lg border dark:bg-slate-900 text-base"
                placeholder="Write a response..."
                value={reply[ticket.id] || ''}
                onChange={(e) => setReply(prev => ({ ...prev, [ticket.id]: e.target.value }))}
              />
              <button 
                className="px-6 py-2 bg-primary text-white rounded-lg font-bold"
                onClick={() => handleRespond(ticket.id, ticket.email, ticket.subject, ticket.message)}
              >
                Send Response
              </button>
            </div>
          ) : (
            <div className="bg-slate-50 dark:bg-slate-900 p-4 rounded-lg mt-4">
              <p className="text-sm font-bold">Admin Response:</p>
              <p className="text-sm text-slate-600 dark:text-slate-400">{ticket.adminResponse}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
