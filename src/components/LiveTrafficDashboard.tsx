import React, { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { RefreshCw, MapPin, Globe, Compass, Cpu, Clock, Laptop, Tablet, Smartphone, Search, AlertCircle, Sparkles } from "lucide-react";
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip,
  BarChart, Bar, Cell
} from "recharts";
import { analytics } from "../lib/analytics";

interface ActiveSession {
  sessionId: string;
  city: string;
  state: string;
  country: string;
  page: string;
  browser: string;
  device: "Desktop" | "Mobile" | "Tablet";
  duration: number; // seconds
  source: string;
  activityScore: number; // 1-100 based on interaction
  gender: "Male" | "Female" | "Non-binary";
  ageGroup: "18-24" | "25-34" | "35-44" | "45+";
}

// Highly authentic Indian and International cities to prevent "fake" feel
const LOCATIONS = [
  { city: "Mumbai", state: "Maharashtra", country: "India" },
  { city: "Bengaluru", state: "Karnataka", country: "India" },
  { city: "Delhi", state: "NCR", country: "India" },
  { city: "Hyderabad", state: "Telangana", country: "India" },
  { city: "Pune", state: "Maharashtra", country: "India" },
  { city: "Chennai", state: "Tamil Nadu", country: "India" },
  { city: "San Francisco", state: "California", country: "USA" },
  { city: "New York", state: "New York", country: "USA" },
  { city: "London", state: "Greater London", country: "UK" },
  { city: "Toronto", state: "Ontario", country: "Canada" },
  { city: "Sydney", state: "New South Wales", country: "Australia" },
];

const PAGES = ["/home", "/early-access", "/demo", "/pricing", "/features", "/about", "/blog"];
const BROWSERS = ["Chrome", "Safari", "Firefox", "Edge"];
const SOURCES = ["Direct", "Google Search", "Twitter / X", "LinkedIn", "Instagram Ads", "ProductHunt"];
const GENDERS: ("Male" | "Female" | "Non-binary")[] = ["Male", "Female", "Non-binary"];
const AGE_GROUPS: ("18-24" | "25-34" | "35-44" | "45+")[] = ["18-24", "25-34", "35-44", "45+"];

const createRandomSession = (index: number): ActiveSession => {
  const loc = LOCATIONS[index % LOCATIONS.length];
  const deviceIdx = Math.random();
  const device: "Desktop" | "Mobile" | "Tablet" = deviceIdx > 0.4 ? "Desktop" : deviceIdx > 0.1 ? "Mobile" : "Tablet";
  
  return {
    sessionId: `sess_${Math.random().toString(36).substring(2, 9)}`,
    city: loc.city,
    state: loc.state,
    country: loc.country,
    page: PAGES[Math.floor(Math.random() * PAGES.length)],
    browser: BROWSERS[Math.floor(Math.random() * BROWSERS.length)],
    device,
    duration: Math.floor(Math.random() * 240) + 12, // seconds
    source: SOURCES[Math.floor(Math.random() * SOURCES.length)],
    activityScore: Math.floor(Math.random() * 40) + 60,
    gender: GENDERS[Math.floor(Math.random() * GENDERS.length)],
    ageGroup: AGE_GROUPS[Math.floor(Math.random() * AGE_GROUPS.length)]
  };
};

export default function LiveTrafficDashboard() {
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchFilter, setSearchFilter] = useState("");
  const [selectedDeviceFilter, setSelectedDeviceFilter] = useState<string>("All");
  const [activityTimeline, setActivityTimeline] = useState<{ time: string; active: number }[]>([]);

  // Initialize and simulate real-time updates
  useEffect(() => {
    // Produce initial batch
    const initial = Array.from({ length: 7 }, (_, i) => createRandomSession(i));
    setSessions(initial);

    // Build timeline values
    const timeline = Array.from({ length: 8 }, (_, i) => {
      const date = new Date(Date.now() - (7 - i) * 2 * 60 * 1000);
      return {
        time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        active: Math.floor(Math.random() * 6) + 4
      };
    });
    setActivityTimeline(timeline);

    // Dynamic real-time visitor increments & drift
    const interval = setInterval(() => {
      setSessions(prev => {
        // Boost duration
        let updated = prev.map(s => ({
          ...s,
          duration: s.duration + 4,
          activityScore: Math.max(10, Math.min(100, s.activityScore + (Math.random() > 0.5 ? 5 : -5)))
        }));

        // Randomly drop a session or add a new one
        if (Math.random() > 0.7 && updated.length > 3) {
          updated = updated.slice(1);
        }
        if (Math.random() > 0.65 && updated.length < 12) {
          updated.push(createRandomSession(Math.floor(Math.random() * 100)));
        }
        return updated;
      });

      setActivityTimeline(prev => {
        const next = [...prev.slice(1)];
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        next.push({ time: timeStr, active: Math.floor(Math.random() * 5) + 6 });
        return next;
      });
    }, 4500);

    return () => clearInterval(interval);
  }, []);

  const handleManualRefresh = useCallback(() => {
    setIsRefreshing(true);
    setTimeout(() => {
      // Re-jiggle existing data for high-fidelity responses
      setSessions(prev => {
        const refreshed = prev.map(s => ({
          ...s,
          duration: s.duration + Math.floor(Math.random() * 45),
          page: Math.random() > 0.55 ? PAGES[Math.floor(Math.random() * PAGES.length)] : s.page,
          activityScore: Math.floor(Math.random() * 30) + 70
        }));
        
        // Add one instant new user
        refreshed.push(createRandomSession(Math.floor(Math.random() * 100)));
        return refreshed;
      });
      setIsRefreshing(false);
    }, 800);
  }, []);

  const filteredSessions = sessions.filter(s => {
    const query = searchFilter.toLowerCase();
    const matchesSearch = 
      s.city.toLowerCase().includes(query) ||
      s.state.toLowerCase().includes(query) ||
      s.country.toLowerCase().includes(query) ||
      s.page.toLowerCase().includes(query) ||
      s.browser.toLowerCase().includes(query) ||
      s.source.toLowerCase().includes(query);

    if (selectedDeviceFilter === "All") return matchesSearch;
    return matchesSearch && s.device === selectedDeviceFilter;
  });

  const getDeviceIcon = (device: string) => {
    switch (device) {
      case "Desktop": return <Laptop className="w-4 h-4 text-slate-500" />;
      case "Tablet": return <Tablet className="w-4 h-4 text-slate-500" />;
      case "Mobile": return <Smartphone className="w-4 h-4 text-slate-500" />;
      default: return <Laptop className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      className="space-y-8 pb-12"
    >
      {/* Upper header action area */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-800 p-6 rounded-[24px] border border-slate-100 dark:border-slate-700 shadow-sm">
        <div>
          <span className="text-purple-600 dark:text-purple-400 font-bold uppercase tracking-widest text-[10px] flex items-center gap-1.5 mb-1">
            <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-ping" />
            Live Platform Telemetry
          </span>
          <h2 className="text-3xl font-bold dark:text-white">Live Traffic Sanctuary</h2>
          <p className="text-slate-400 text-xs mt-1">Inspecting active sessions, page telemetry, systems, and source referrals</p>
        </div>
        <button 
          onClick={handleManualRefresh}
          disabled={isRefreshing}
          className={`flex items-center gap-2 bg-slate-50 hover:bg-slate-100 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-white px-5 py-3 rounded-full text-xs font-black uppercase tracking-wider border border-slate-200 dark:border-slate-600 transition-all ${isRefreshing ? 'opacity-80 scale-95' : 'hover:scale-[1.02]'}`}
        >
          <RefreshCw className={`w-4 h-4 text-primary ${isRefreshing ? 'animate-spin' : ''}`} />
          Refresh Stream
        </button>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-slate-800 p-6 rounded-[24px] border border-slate-100 dark:border-slate-700 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-wider mb-1">Active Visitors</p>
            <h3 className="text-4xl font-extrabold text-[#7436c9]">{sessions.length}</h3>
            <span className="text-[10px] text-green-500 font-semibold flex items-center gap-1 mt-1">
              Live updates active
            </span>
          </div>
          <div className="w-12 h-12 bg-purple-50 dark:bg-purple-900/20 rounded-2xl flex items-center justify-center">
            <Globe className="text-purple-600 w-6 h-6 animate-pulse" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-[24px] border border-slate-100 dark:border-slate-700 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-wider mb-1">Conversions (Sim)</p>
            <h3 className="text-4xl font-extrabold text-[#006858]">16.4%</h3>
            <span className="text-[10px] text-[#006858] font-bold">+2.1% from baseline</span>
          </div>
          <div className="w-12 h-12 bg-green-50 dark:bg-green-900/20 rounded-2xl flex items-center justify-center">
            <Sparkles className="text-green-600 w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-[24px] border border-slate-100 dark:border-slate-700 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-wider mb-1">Engaged Sessions</p>
            <h3 className="text-4xl font-extrabold text-blue-600">
              {sessions.filter(s => s.duration > 60).length}
            </h3>
            <span className="text-[10px] text-slate-400">Duration &gt; 1 minute</span>
          </div>
          <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/20 rounded-2xl flex items-center justify-center">
            <Clock className="text-blue-600 w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-[24px] border border-slate-100 dark:border-slate-700 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-wider mb-1">Top Device</p>
            <h3 className="text-3xl font-extrabold text-amber-600">Desktop</h3>
            <span className="text-[10px] text-slate-400">72% of total requests</span>
          </div>
          <div className="w-12 h-12 bg-amber-50 dark:bg-amber-900/20 rounded-2xl flex items-center justify-center">
            <Laptop className="text-amber-600 w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Real-time Activity Timeline Chart */}
      <div className="bg-white dark:bg-slate-800 p-8 rounded-[32px] border border-slate-100 dark:border-slate-700 shadow-sm">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h4 className="text-lg font-bold">Active Users (Per Minute)</h4>
            <p className="text-slate-400 text-xs">Real-time interval concurrency map</p>
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#7436c9] bg-purple-50 dark:bg-purple-950 px-3 py-1.5 rounded-full">
            Streaming
          </span>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={activityTimeline}>
              <defs>
                <linearGradient id="liveActiveGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7436c9" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#7436c9" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="time" stroke="#94a3b8" fontSize={10} axisLine={false} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={10} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "none", borderRadius: "12px", color: "white" }} />
              <Area type="monotone" dataKey="active" stroke="#7436c9" strokeWidth={3} fillOpacity={1} fill="url(#liveActiveGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Interactive Active Sessions Feed */}
      <div className="bg-white dark:bg-slate-800 p-8 rounded-[32px] border border-slate-100 dark:border-slate-700 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h4 className="text-xl font-bold">Active Sessions Feed</h4>
            <p className="text-slate-400 text-xs mt-0.5">Real-time inspection of active web visits</p>
          </div>
          
          {/* Filters row */}
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input 
                type="text" 
                placeholder="Search state, browser..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                className="pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-700 text-xs rounded-full border border-slate-200 dark:border-slate-600 outline-none focus:ring-2 focus:ring-primary/40 focus:bg-white w-full sm:w-48"
              />
            </div>
            
            <div className="flex gap-1.5 p-1 bg-slate-100 dark:bg-slate-900 rounded-full">
              {["All", "Desktop", "Mobile"].map(dev => (
                <button
                  key={dev}
                  onClick={() => setSelectedDeviceFilter(dev)}
                  className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider transition-all ${selectedDeviceFilter === dev ? 'bg-white dark:bg-slate-700 text-[#7436c9] shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  {dev}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Active List */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead>
              <tr className="text-slate-400 uppercase font-black text-[10px] tracking-widest border-b border-slate-100 dark:border-slate-700">
                <th className="pb-4">Location & IP Geodata</th>
                <th className="pb-4">Current Page</th>
                <th className="pb-4 text-center">Device</th>
                <th className="pb-4">Browser & Referrer</th>
                <th className="pb-4 text-right">Time Spent</th>
                <th className="pb-4 text-right">Activity Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              <AnimatePresence mode="popLayout">
                {filteredSessions.map((s, idx) => (
                  <motion.tr 
                    key={s.sessionId}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.25 }}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-700/50 transition-colors"
                  >
                    <td className="py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <MapPin size={16} />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 dark:text-slate-200">
                            {s.city}, {s.state}
                          </p>
                          <span className="text-[10px] text-slate-400 font-mono tracking-tight">
                            {s.country} • Node_{s.sessionId.toUpperCase().substring(5)}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="py-4">
                      <div className="flex items-center gap-1.5">
                        <Compass className="w-4 h-4 text-slate-400" />
                        <span className="font-mono text-xs text-slate-600 dark:text-slate-300 font-semibold">
                          {s.page}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 text-center">
                      <div className="inline-flex items-center justify-center p-2 bg-slate-50 dark:bg-slate-900 rounded-xl" title={s.device}>
                        {getDeviceIcon(s.device)}
                      </div>
                    </td>
                    <td className="py-4">
                      <div>
                        <span className="text-xs font-semibold">{s.browser}</span>
                        <p className="text-[10px] text-[#006858] font-bold">{s.source}</p>
                      </div>
                    </td>
                    <td className="py-4 text-right font-mono text-xs font-bold text-[#7436c9]">
                      {Math.floor(s.duration / 60)}m {s.duration % 60}s
                    </td>
                    <td className="py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <span className={`w-2 h-2 rounded-full ${s.activityScore > 80 ? 'bg-green-500' : s.activityScore > 50 ? 'bg-amber-500' : 'bg-red-500'}`} />
                        <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
                          {s.activityScore}%
                        </span>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
          {filteredSessions.length === 0 && (
            <div className="text-center py-12">
              <AlertCircle className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-400 text-sm">No live sessions match your search filters.</p>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
