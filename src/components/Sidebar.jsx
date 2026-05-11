import { useContext, useEffect, useState } from "react"
import { NavLink } from "react-router-dom"
import { AuthContext } from "../context/AuthContext"
import API from "../services/api"

const ADMIN_LINKS = [
  { to: "/admin-dashboard", label: "Dashboard",    icon: "⊞" },
  { to: "/clients",         label: "Clients",      icon: "👥" },
  { to: "/add-client",      label: "Add Client",   icon: "➕" },
  { to: "/call-history",    label: "Call History", icon: "📞" },
  { to: "/sales-team",      label: "Sales Team",   icon: "🏆" },
  { to: "/followups",       label: "Follow-ups",   icon: "🔔", badge: true },
  { to: "/incoming-calls",  label: "Incoming",     icon: "📲" },
]

const SALES_LINKS = [
  { to: "/sales-dashboard", label: "Dashboard",    icon: "⊞" },
  { to: "/my-clients",      label: "My Clients",   icon: "👥" },
  { to: "/call-history",    label: "Call History", icon: "📞" },
  { to: "/followups",       label: "Follow-ups",   icon: "🔔", badge: true },
  { to: "/incoming-calls",  label: "Incoming",     icon: "📲", badge: "incoming" },
]

export default function Sidebar({ onClose }) {
  const { user } = useContext(AuthContext)
  const links    = user?.role === "admin" ? ADMIN_LINKS : SALES_LINKS
  const initials = user?.name?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "?"
  const [followupCount, setFollowupCount] = useState(0)

  useEffect(() => {
    if (!user?.role) return
    const load = async () => {
      try {
        const res = await API.get("/followups/today")
        setFollowupCount(res.data.length)
      } catch {}
    }
    load()
    const iv = setInterval(load, 5 * 60 * 1000)
    return () => clearInterval(iv)
  }, [user?.role])

  return (
    <div style={s.sidebar}>
      <style>{`
        @keyframes badgePulse{0%,100%{transform:scale(1)}50%{transform:scale(1.2)}}
        @keyframes reminderPulse{0%,100%{opacity:1}50%{opacity:0.7}}
        .sidebar-link:hover { background: rgba(148,163,184,0.08) !important; color: #CBD5E1 !important; }
      `}</style>

      {/* Logo + mobile close */}
      <div style={s.logoWrap}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={s.logoMark}>C</div>
          <span style={s.logoText}>CRM</span>
        </div>
        {onClose && (
          <button onClick={onClose} style={s.closeBtn} aria-label="Close sidebar">✕</button>
        )}
      </div>

      {/* Role label */}
      <div style={s.roleSection}>
        <span style={s.roleLabel}>
          {user?.role === "admin" ? "Admin Panel" : "Sales Panel"}
        </span>
      </div>

      {/* Nav */}
      <nav style={s.nav}>
        {links.map(({ to, label, icon, badge }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onClose}
            className="sidebar-link"
            style={({ isActive }) => ({ ...s.link, ...(isActive ? s.linkActive : {}) })}
          >
            <span style={s.icon}>{icon}</span>
            <span style={{ flex: 1 }}>{label}</span>
            {badge === true && followupCount > 0 && (
              <span style={s.badge}>{followupCount > 9 ? "9+" : followupCount}</span>
            )}
            {badge === "incoming" && (
              <span style={s.liveDot} />
            )}
          </NavLink>
        ))}
      </nav>

      {/* Reminder strip for sales */}
      {user?.role === "sales" && followupCount > 0 && (
        <NavLink to="/followups" onClick={onClose} style={{ textDecoration: "none" }}>
          <div style={s.reminderStrip}>
            <span style={{ fontSize: 16 }}>🔔</span>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#FEF3C7" }}>
                {followupCount} follow-up{followupCount !== 1 ? "s" : ""} today
              </div>
              <div style={{ fontSize: 10.5, color: "#FDE68A", marginTop: 1 }}>Tap to view →</div>
            </div>
          </div>
        </NavLink>
      )}

      {/* User card */}
      <div style={s.userCard}>
        <div style={s.avatar}>{initials}</div>
        <div style={s.userInfo}>
          <span style={s.userName}>{user?.name || "User"}</span>
          <span style={s.userRole}>{user?.role}</span>
        </div>
      </div>
    </div>
  )
}

const s = {
  sidebar: {
    width: 230,
    height: "100%",
    minHeight: "100vh",
    background: "#0F172A",
    display: "flex",
    flexDirection: "column",
    fontFamily: "'DM Sans','Segoe UI',sans-serif",
    overflowY: "auto",
    overflowX: "hidden",
  },
  logoWrap: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "20px 16px 16px",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
    flexShrink: 0,
  },
  logoMark: {
    width: 32, height: 32, borderRadius: 8,
    background: "linear-gradient(135deg,#3B82F6,#6366F1)",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 16, fontWeight: 800, color: "#fff", flexShrink: 0,
  },
  logoText: { fontSize: 18, fontWeight: 700, color: "#F8FAFC", letterSpacing: "0.04em" },
  closeBtn: {
    background: "rgba(255,255,255,0.06)",
    border: "none",
    color: "#64748B",
    fontSize: 16,
    cursor: "pointer",
    width: 32, height: 32,
    borderRadius: 6,
    display: "flex", alignItems: "center", justifyContent: "center",
    flexShrink: 0,
    touchAction: "manipulation",
  },
  roleSection: { padding: "10px 18px 6px", flexShrink: 0 },
  roleLabel: {
    fontSize: 10, fontWeight: 700, color: "#475569",
    letterSpacing: "0.1em", textTransform: "uppercase",
  },
  nav: {
    display: "flex", flexDirection: "column", gap: 2,
    padding: "4px 10px", flex: 1,
  },
  link: {
    display: "flex", alignItems: "center", gap: 10,
    padding: "11px 12px", borderRadius: 8,
    fontSize: 14, fontWeight: 500, color: "#94A3B8",
    textDecoration: "none", transition: "all 0.15s",
    minHeight: 44, // touch target
  },
  linkActive: {
    background: "rgba(59,130,246,0.15)",
    color: "#60A5FA",
    fontWeight: 600,
  },
  icon: { fontSize: 15, width: 20, textAlign: "center", flexShrink: 0 },
  badge: {
    minWidth: 18, height: 18, borderRadius: 999,
    background: "#EF4444", color: "#fff",
    fontSize: 10, fontWeight: 800,
    display: "flex", alignItems: "center", justifyContent: "center",
    padding: "0 5px", boxShadow: "0 0 0 2px #0F172A",
    animation: "badgePulse 2s ease-in-out infinite",
    flexShrink: 0,
  },
  liveDot: {
    width: 7, height: 7, borderRadius: "50%",
    background: "#10B981",
    boxShadow: "0 0 0 2px rgba(16,185,129,0.3)",
    flexShrink: 0,
    animation: "badgePulse 2s ease-in-out infinite",
  },
  reminderStrip: {
    margin: "0 10px 10px",
    padding: "10px 12px",
    borderRadius: 8,
    background: "rgba(245,158,11,0.15)",
    border: "1px solid rgba(245,158,11,0.25)",
    display: "flex", alignItems: "center", gap: 10,
    cursor: "pointer",
    flexShrink: 0,
  },
  userCard: {
    display: "flex", alignItems: "center", gap: 10,
    margin: "10px",
    padding: "12px",
    borderRadius: 10,
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.06)",
    flexShrink: 0,
  },
  avatar: {
    width: 34, height: 34, borderRadius: 8,
    background: "linear-gradient(135deg,#3B82F6,#8B5CF6)",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 12, fontWeight: 700, color: "#fff", flexShrink: 0,
  },
  userInfo: { display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 },
  userName: {
    fontSize: 13, fontWeight: 600, color: "#E2E8F0",
    whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
  },
  userRole: { fontSize: 11, color: "#475569", textTransform: "capitalize" },
}