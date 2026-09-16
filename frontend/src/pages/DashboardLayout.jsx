import React, { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import {
  Heartbeat, House, Calendar, VideoCamera, Pill, ChartLineUp,
  Brain, Bell, UsersThree, ShieldCheck, FileText, ChatCircleText,
  SignOut, Stethoscope, Sparkle, ClipboardText, MapPin
} from "@phosphor-icons/react";

const ICONS = { House, Calendar, VideoCamera, Pill, ChartLineUp, Brain, Bell, UsersThree, ShieldCheck, FileText, ChatCircleText, Stethoscope, Sparkle, ClipboardText, MapPin };

const NAVS = {
  admin: [
    { to: "/admin", label: "Overview", icon: "House", end: true },
    { to: "/admin/users", label: "Users", icon: "UsersThree" },
    { to: "/admin/appointments", label: "Appointments", icon: "Calendar" },
    { to: "/admin/feedback", label: "Feedback", icon: "ChatCircleText" },
  ],
  doctor: [
    { to: "/doctor", label: "Overview", icon: "House", end: true },
    { to: "/doctor/appointments", label: "Appointments", icon: "Calendar" },
    { to: "/doctor/patients", label: "Patients", icon: "UsersThree" },
    { to: "/doctor/prescriptions", label: "Prescriptions", icon: "FileText" },
  ],
  patient: [
    { to: "/patient", label: "Overview", icon: "House", end: true },
    { to: "/patient/appointments", label: "Appointments", icon: "Calendar" },
    { to: "/patient/health", label: "Health Tracker", icon: "ChartLineUp" },
    { to: "/patient/risk", label: "Risk Calculator", icon: "Sparkle" },
    { to: "/patient/ai", label: "AI Symptom Check", icon: "Brain" },
    { to: "/patient/mental", label: "Mental Health", icon: "ChatCircleText" },
    { to: "/patient/nearby", label: "Nearby Care", icon: "MapPin" },
    { to: "/patient/prescriptions", label: "Prescriptions", icon: "FileText" },
    { to: "/patient/reminders", label: "Reminders", icon: "Bell" },
  ],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [notifs, setNotifs] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);

  useEffect(() => {
    if (!user) return;
    api.get("/notifications").then(r => setNotifs(r.data)).catch(() => {});
    const t = setInterval(() => api.get("/notifications").then(r => setNotifs(r.data)).catch(()=>{}), 15000);
    return () => clearInterval(t);
  }, [user]);

  if (!user) return null;
  const items = NAVS[user.role] || [];
  const unread = notifs.filter(n => !n.read).length;

  const markRead = async (id) => { await api.post(`/notifications/read/${id}`); setNotifs(notifs.map(n => n.id===id?{...n, read:true}:n)); };

  return (
    <div className="min-h-screen flex bg-[#F9FAFB]">
      <aside className="w-64 shrink-0 border-r border-[#E5E7EB] bg-white sticky top-0 h-screen flex flex-col" data-testid="dashboard-sidebar">
        <Link to="/" className="flex items-center gap-2 px-6 py-6 border-b border-[#E5E7EB]">
          <div className="w-9 h-9 rounded-full bg-[#2F4F4F] grid place-items-center">
            <Heartbeat size={20} color="#fff" weight="duotone"/>
          </div>
          <span className="font-display text-lg font-semibold">TeleHealth</span>
        </Link>
        <div className="px-4 py-5 border-b border-[#E5E7EB]">
          <div className="overline" style={{color:"#9CAF88"}}>{user.role}</div>
          <div className="font-display text-base font-semibold mt-1 truncate">{user.name}</div>
          <div className="text-xs text-gray-500 truncate">{user.email}</div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {items.map(it => {
            const Icon = ICONS[it.icon];
            return (
              <NavLink
                key={it.to}
                to={it.to}
                end={it.end}
                data-testid={`nav-${it.label.toLowerCase().replace(/\s+/g,'-')}`}
                className={({isActive}) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                    isActive ? "bg-[#2F4F4F] text-white" : "text-gray-700 hover:bg-[#E5E0D8]/40"
                  }`
                }
              >
                <Icon size={18} weight="duotone"/>
                {it.label}
              </NavLink>
            );
          })}
        </nav>
        <button data-testid="sidebar-logout" onClick={() => { logout(); nav("/"); }} className="flex items-center gap-3 px-6 py-4 text-sm text-gray-600 hover:bg-[#E5E0D8]/40 border-t border-[#E5E7EB]">
          <SignOut size={18}/> Sign out
        </button>
      </aside>

      <main className="flex-1 min-w-0">
        <div className="flex items-center justify-between px-8 py-5 border-b border-[#E5E7EB] bg-white sticky top-0 z-30">
          <div>
            <div className="overline">{user.role} dashboard</div>
            <h1 className="font-display text-2xl font-semibold tracking-tight">Hi, {user.name.split(" ")[0]} 👋</h1>
          </div>
          <div className="relative">
            <button data-testid="notif-toggle" onClick={()=>setShowNotifs(v=>!v)} className="relative w-10 h-10 rounded-full border border-[#E5E7EB] grid place-items-center hover:bg-[#E5E0D8]/40">
              <Bell size={18} weight="duotone"/>
              {unread > 0 && <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#E2725B] text-white text-[10px] grid place-items-center">{unread}</span>}
            </button>
            {showNotifs && (
              <div className="absolute right-0 mt-2 w-96 max-h-[28rem] overflow-y-auto bg-white border border-[#E5E7EB] rounded-2xl shadow-lg z-50" data-testid="notif-panel">
                <div className="p-4 border-b border-[#E5E7EB] font-display font-semibold">Notifications</div>
                {notifs.length === 0 && <div className="p-6 text-sm text-gray-500">No notifications yet.</div>}
                {notifs.map(n => (
                  <div key={n.id} onClick={()=>markRead(n.id)} className={`p-4 border-b border-[#E5E7EB] cursor-pointer hover:bg-[#F9FAFB] ${!n.read?'bg-[#E5E0D8]/20':''}`}>
                    <div className="font-display font-semibold text-sm">{n.title}</div>
                    <div className="text-xs text-gray-600 mt-1">{n.message}</div>
                    <div className="text-[10px] text-gray-400 mt-1">{new Date(n.created_at).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="p-8">
          <Outlet />
        </div>
        <footer className="px-8 py-6 text-xs text-gray-400 border-t border-[#E5E7EB] flex justify-between">
          <span>© {new Date().getFullYear()} TeleHealth Platform</span>
          <span>Built by <span className="text-gray-600 font-semibold">Erla Venkatesh</span></span>
        </footer>
      </main>
    </div>
  );
}
