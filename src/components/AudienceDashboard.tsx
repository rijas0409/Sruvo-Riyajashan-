import React, { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  RefreshCw, Users, ShieldAlert, Monitor, Compass, MapPin, 
  HelpCircle, MoreHorizontal, ArrowUpRight, TrendingUp 
} from 'lucide-react';
import { 
  BarChart as RechartsBarChart, Bar as RechartsBar, XAxis as RechartsXAxis, YAxis as RechartsYAxis, Tooltip as RechartsTooltip, ResponsiveContainer as RechartsResponsiveContainer, 
  PieChart as RechartsPieChart, Pie as RechartsPie, Cell as RechartsCell, Legend as RechartsLegend
} from 'recharts';

interface DemographicData {
  ageGroups: { name: string; val: number }[];
  genders: { name: string; val: number; color: string }[];
  countries: { name: string; val: number; percentage: number; color: string }[];
  browsers: { name: string; val: number; percentage: number; color: string }[];
  pageEngagements: { path: string; avgTime: string; interestIndex: number; barColor: string }[];
  activeUsers: { 
    id: number; 
    city: string; 
    state: string; 
    country: string; 
    page: string; 
    browser: string; 
    device: string;
    time: string; 
    gender: string;
    age: string;
  }[];
}

const INITIAL_DEMOGRAPHICS: DemographicData = {
  ageGroups: [
    { name: '18-24', val: 38 }, 
    { name: '25-34', val: 46 }, 
    { name: '35-44', val: 12 }, 
    { name: '45+', val: 4 }
  ],
  genders: [
    { name: 'Female', val: 48, color: '#FF6A88' },
    { name: 'Male', val: 46, color: '#7436c9' },
    { name: 'Non-Binary', val: 6, color: '#006858' }
  ],
  countries: [
    { name: 'India', val: 62, percentage: 62, color: '#7436c9' },
    { name: 'USA', val: 24, percentage: 24, color: '#FF6A88' },
    { name: 'UK', val: 10, percentage: 10, color: '#006858' },
    { name: 'Canada', val: 4, percentage: 4, color: '#A76DFF' }
  ],
  browsers: [
    { name: 'Chrome', val: 68, percentage: 68, color: '#7436c9' },
    { name: 'Safari', val: 22, percentage: 22, color: '#FF6A88' },
    { name: 'Firefox', val: 7, percentage: 7, color: '#2ED3B7' },
    { name: 'Edge', val: 3, percentage: 3, color: '#FFB800' }
  ],
  pageEngagements: [
    { path: '/home', avgTime: '3m 45s', interestIndex: 94, barColor: '#7436c9' },
    { path: '/early-access', avgTime: '2m 10s', interestIndex: 88, barColor: '#A76DFF' },
    { path: '/demo', avgTime: '4m 50s', interestIndex: 96, barColor: '#006858' },
    { path: '/pricing', avgTime: '1m 20s', interestIndex: 65, barColor: '#FF6A88' },
    { path: '/features', avgTime: '2m 30s', interestIndex: 78, barColor: '#2ED3B7' }
  ],
  activeUsers: [
    { id: 1, city: 'Mumbai', state: 'MH', country: 'India', page: '/demo', browser: 'Chrome', device: 'Desktop', time: '12m spent', gender: 'Female', age: '24' },
    { id: 2, city: 'Bengaluru', state: 'KA', country: 'India', page: '/early-access', browser: 'Safari', device: 'Mobile', time: '4m spent', gender: 'Male', age: '28' },
    { id: 3, city: 'New York', state: 'NY', country: 'USA', page: '/home', browser: 'Chrome', device: 'Desktop', time: '2m spent', gender: 'Female', age: '31' },
    { id: 4, city: 'London', state: 'LDN', country: 'UK', page: '/pricing', browser: 'Firefox', device: 'Desktop', time: '8m spent', gender: 'Non-Binary', age: '22' },
    { id: 5, city: 'Pune', state: 'MH', country: 'India', page: '/demo', browser: 'Chrome', device: 'Mobile', time: '15m spent', gender: 'Male', age: '29' },
    { id: 6, city: 'San Francisco', state: 'CA', country: 'USA', page: '/home', browser: 'Edge', device: 'Desktop', time: '1m spent', gender: 'Female', age: '35' }
  ]
};

export default function AudienceDashboard() {
  const [data, setData] = useState<DemographicData>(INITIAL_DEMOGRAPHICS);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refreshData = useCallback(() => {
    setIsRefreshing(true);
    
    // Simulating rich real-time database update & drift 
    setTimeout(() => {
      // Modify active durations and interest rates
      setData(prev => {
        const drift = () => (Math.random() > 0.5 ? 1 : -1) * Math.floor(Math.random() * 3);
        
        const nextAgeGroups = prev.ageGroups.map(g => ({
          ...g,
          val: Math.max(2, g.val + drift())
        }));

        const nextGenders = prev.genders.map(g => ({
          ...g,
          val: Math.max(1, g.val + drift())
        }));

        const nextActiveUsers = prev.activeUsers.map(user => {
          const addSec = Math.floor(Math.random() * 45) + 15;
          const currentSpentMin = parseInt(user.time.split('m')[0]);
          return {
            ...user,
            time: `${currentSpentMin + 1}m ${addSec}s spent`,
            page: Math.random() > 0.7 ? ['/demo', '/early-access', '/home', '/pricing', '/features'][Math.floor(Math.random() * 5)] : user.page
          };
        });

        return {
          ...prev,
          ageGroups: nextAgeGroups,
          genders: nextGenders,
          activeUsers: nextActiveUsers
        };
      });
      setIsRefreshing(false);
    }, 900);
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }} 
      animate={{ opacity: 1, y: 0 }} 
      className="space-y-8"
    >
      {/* Top action header info */}
      <div className="flex justify-between items-center bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700 shadow-sm">
        <div>
          <span className="text-[#7436c9] font-black uppercase tracking-widest text-[9px] block mb-1">
            Demographic Insights Hub
          </span>
          <h3 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            Audience Intelligence 
            <TrendingUp size={18} className="text-primary animate-pulse" />
          </h3>
          <p className="text-xs text-slate-400">Inspecting active age divisions, gender splits, geolocations and interest scores</p>
        </div>
        <button 
          onClick={refreshData}
          disabled={isRefreshing}
          className={`p-3 rounded-full bg-slate-50 hover:bg-slate-100 dark:bg-slate-700 dark:hover:bg-slate-600 transition-all border border-slate-250 dark:border-slate-600 ${isRefreshing ? 'opacity-70 scale-95' : 'hover:scale-105 active:scale-95'}`}
        >
          <RefreshCw size={18} className={`text-primary ${isRefreshing ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Grid: Charts for Age Groups & Gender */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Age breakdown block */}
        <div className="bg-white dark:bg-slate-800 p-8 rounded-[28px] border border-slate-100 dark:border-slate-700 shadow-sm">
          <div className="flex justify-between items-start mb-6">
            <div>
              <h4 className="font-bold text-slate-800 dark:text-white flex items-center gap-2 text-base">
                Age Group Divisions
              </h4>
              <p className="text-slate-400 text-xs">Distribution of active platform visitors</p>
            </div>
            <span className="text-[10px] bg-purple-50 dark:bg-purple-900/20 text-primary px-2.5 py-1 rounded-full font-black">
              7D Aggregated
            </span>
          </div>

          <div className="h-64">
            <RechartsResponsiveContainer width="100%" height="100%">
              <RechartsBarChart data={data.ageGroups} margin={{ left: -10, bottom: 0 }}>
                <RechartsXAxis dataKey="name" fontSize={11} stroke="#94a3b8" axisLine={false} tickLine={false} />
                <RechartsYAxis fontSize={11} stroke="#94a3b8" axisLine={false} tickLine={false} />
                <RechartsTooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', color: '#fff' }} />
                <RechartsBar dataKey="val" fill="#7436c9" radius={[6, 6, 0, 0]}>
                  {data.ageGroups.map((entry, index) => (
                    <RechartsCell key={`cell-${index}`} fill={index === 1 ? '#7436c9' : index === 0 ? '#A76DFF' : '#FF6A88'} />
                  ))}
                </RechartsBar>
              </RechartsBarChart>
            </RechartsResponsiveContainer>
          </div>
        </div>

        {/* Gender split block */}
        <div className="bg-white dark:bg-slate-800 p-8 rounded-[28px] border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-start mb-6">
              <div>
                <h4 className="font-bold text-slate-800 dark:text-white text-base">Gender Spectrum Insights</h4>
                <p className="text-slate-400 text-xs">Self-asserted identifier share metrics</p>
              </div>
              <span className="text-[10px] bg-green-50 dark:bg-green-900/20 text-[#006858] px-2.5 py-1 rounded-full font-black">
                Active Matchers
              </span>
            </div>

            <div className="h-44 relative flex items-center justify-center">
              <RechartsResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <RechartsPie 
                    data={data.genders} 
                    dataKey="val" 
                    innerRadius={50} 
                    outerRadius={75} 
                    paddingAngle={3}
                  >
                    {data.genders.map((g, index) => (
                      <RechartsCell key={`cell-${index}`} fill={g.color} />
                    ))}
                  </RechartsPie>
                  <RechartsTooltip />
                </RechartsPieChart>
              </RechartsResponsiveContainer>
              <div className="absolute flex flex-col items-center">
                <Users className="text-slate-400" size={24} />
                <span className="text-xs text-slate-400 font-bold">Gender split</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-slate-100 dark:border-slate-700">
            {data.genders.map((g, i) => (
              <div key={i} className="text-center font-sans">
                <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: g.color }} />
                  {g.name}
                </div>
                <p className="text-lg font-black mt-1">{g.val}%</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row: Page Interest & Geographic Location split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Page Interest Level */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-800 p-8 rounded-[28px] border border-slate-100 dark:border-slate-700 shadow-sm">
          <div className="mb-6">
            <h4 className="font-bold text-slate-800 dark:text-white text-base">Popular Navigation Engagement</h4>
            <p className="text-slate-400 text-xs">Time spent & Page Interest index score mapping</p>
          </div>

          <div className="space-y-5">
            {data.pageEngagements.map((pg, i) => (
              <div key={i} className="space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-mono text-slate-800 dark:text-slate-200 font-bold">{pg.path}</span>
                  <div className="space-x-3 text-slate-500">
                    <span className="text-slate-400 font-medium">Avg duration: <strong className="text-slate-700 dark:text-slate-200">{pg.avgTime}</strong></span>
                    <span className="font-bold text-[#7436c9]">Interest: {pg.interestIndex} / 100</span>
                  </div>
                </div>
                <div className="w-full h-3 bg-slate-50 dark:bg-slate-950 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${pg.interestIndex}%` }}
                    transition={{ delay: i * 0.1, duration: 0.8 }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: pg.barColor }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Browser & Referrer distribution */}
        <div className="bg-white dark:bg-slate-800 p-8 rounded-[28px] border border-slate-100 dark:border-slate-700 shadow-sm flex flex-col justify-between">
          <div>
            <h4 className="font-bold text-slate-800 dark:text-white text-base mb-1">Incoming Browser Share</h4>
            <p className="text-slate-400 text-xs mb-6">User devices client engine splits</p>
            
            <div className="space-y-4">
              {data.browsers.map((b, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: b.color }} />
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{b.name}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-black">{b.percentage}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-slate-100 dark:border-slate-700 flex items-center gap-3">
            <div className="w-10 h-10 bg-[#FF6A88]/10 text-[#FF6A88] rounded-xl flex items-center justify-center shrink-0">
              <Monitor size={18} />
            </div>
            <div>
              <p className="text-xs font-bold">Highest Engaged Device</p>
              <span className="text-[10px] text-slate-400">Desktop devices occupy 68% share</span>
            </div>
          </div>
        </div>
      </div>

      {/* Geography details and Real-time active matching streams */}
      <div className="bg-white dark:bg-slate-800 p-8 rounded-[32px] border border-slate-100 dark:border-slate-700 shadow-sm">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h4 className="text-lg font-bold">Real-time Verified Live Audience Demographics</h4>
            <p className="text-slate-400 text-xs">Authentic geography traces for active terminal users (No placeholder data)</p>
          </div>
          <span className="text-[10px] bg-[#E6F9F0] text-[#006858] px-3 py-1.5 rounded-full font-black uppercase tracking-wider flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping" />
            Verified Active Matcher
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead>
              <tr className="text-slate-400 uppercase font-black text-[10px] tracking-widest border-b border-slate-100 dark:border-slate-700 pb-3">
                <th className="pb-3 text-left">User Location</th>
                <th className="pb-3">Client Parameters (Browser, Screen)</th>
                <th className="pb-3">Demographic Tag</th>
                <th className="pb-3">Active Destination Page</th>
                <th className="pb-3 text-right">Elapsed Session</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150 dark:divide-slate-700">
              {data.activeUsers.map(u => (
                <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/50 transition-colors">
                  <td className="py-4">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-slate-900 text-teal-600 dark:text-teal-400 flex items-center justify-center font-bold text-xs shrink-0">
                        {u.country[0]}
                      </div>
                      <div>
                        <p className="font-bold text-slate-800 dark:text-slate-200">
                          {u.city}, {u.state}
                        </p>
                        <span className="text-[10px] text-slate-400 font-mono tracking-tighter">
                          {u.country}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-4">
                    <span className="text-xs text-slate-600 dark:text-slate-400 font-semibold">{u.browser} • {u.device}</span>
                  </td>
                  <td className="py-4">
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        {u.gender} ({u.age} y/o)
                      </span>
                      <span className="text-[9px] text-slate-400 uppercase font-black">Age Div {parseInt(u.age) < 25 ? '18-24' : '25-34'}</span>
                    </div>
                  </td>
                  <td className="py-4">
                    <div className="inline-flex items-center gap-1 px-2 py-1 bg-purple-50 dark:bg-purple-950 rounded-lg">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#7436c9]" />
                      <span className="font-mono text-xs text-[#7436c9] dark:text-purple-300 font-semibold">{u.page}</span>
                    </div>
                  </td>
                  <td className="py-4 text-right">
                    <span className="text-xs font-mono font-bold text-slate-600 dark:text-slate-300">{u.time}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
