import { useContext, useState } from "react"
import { useLocation } from "react-router-dom"
import { AuthContext } from "../context/AuthContext"

const PAGE_TITLES = {
  "/admin-dashboard":  { title: "Dashboard",    sub: "Welcome back" },
  "/sales-dashboard":  { title: "Dashboard",    sub: "Welcome back" },
  "/clients":          { title: "Clients",      sub: "Manage client records" },
  "/my-clients":       { title: "My Clients",   sub: "Your assigned clients" },
  "/add-client":       { title: "Add Client",   sub: "Create new client" },
  "/edit-client":      { title: "Edit Client",  sub: "Update details" },
  "/sales-team":       { title: "Sales Team",   sub: "Manage team" },
  "/followups":        { title: "Follow-ups",   sub: "Today's tasks" },
  "/call-history":     { title: "Call History", sub: "All call logs" },
  "/client":           { title: "Client Detail",sub: "Call & manage" },
  "/incoming-calls":   { title: "Incoming",     sub: "Incoming call log" },
}

export default function Navbar({ onMenuClick, isMobile }) {
  const { user, logout } = useContext(AuthContext)
  const location = useLocation()
  const [showDropdown, setShowDropdown] = useState(false)

  const matched = Object.entries(PAGE_TITLES).find(([path]) =>
    location.pathname.startsWith(path)
  )
  const pageInfo = matched?.[1] || { title: "CRM", sub: "" }
  const initials = user?.name?.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "?"

  return (
    <div style={s.navbar}>
      {/* Left */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {isMobile && (
          <button onClick={onMenuClick} style={s.hamburger} aria-label="Menu">
            <span style={s.hamLine} />
            <span style={s.hamLine} />
            <span style={s.hamLine} />
          </button>
        )}
        <div>
          <h1 style={s.pageTitle}>{pageInfo.title}</h1>
          {!isMobile && pageInfo.sub && (
            <span style={s.pageSub}>{pageInfo.sub}</span>
          )}
        </div>
      </div>

      {/* Right */}
      <div style={s.right}>
        {!isMobile && (
          <span style={s.roleBadge}>
            {user?.role === "admin" ? "Admin" : "Sales Rep"}
          </span>
        )}
        <div style={{ position: "relative" }}>
          <button
            style={s.avatarBtn}
            onClick={() => setShowDropdown(p => !p)}
            onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
          >
            <div style={s.avatar}>{initials}</div>
            {!isMobile && (
              <>
                <div style={s.userMeta}>
                  <span style={s.userName}>{user?.name}</span>
                  <span style={s.userSub}>{user?.role}</span>
                </div>
                <span style={{ color: "#9CA3AF", fontSize: 11 }}>▾</span>
              </>
            )}
          </button>

          {showDropdown && (
            <div style={s.dropdown}>
              <div style={s.dropdownHeader}>
                <div style={{ ...s.avatar, width: 36, height: 36, fontSize: 13 }}>{initials}</div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#111827" }}>{user?.name}</div>
                  <div style={{ fontSize: 11.5, color: "#6B7280", textTransform: "capitalize" }}>{user?.role}</div>
                </div>
              </div>
              <div style={{ height: 1, background: "#F1F5F9", margin: "0 10px" }} />
              <button style={s.dropdownItem} onClick={logout}>
                🚪 Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const s = {
  navbar: {
    height: 60, background: "#fff",
    borderBottom: "1px solid #F1F5F9",
    display: "flex", alignItems: "center",
    justifyContent: "space-between",
    padding: "0 clamp(16px, 3vw, 28px)",
    fontFamily: "'DM Sans','Segoe UI',sans-serif",
    flexShrink: 0, position: "sticky", top: 0, zIndex: 50,
  },
  hamburger: {
    background: "none", border: "none", cursor: "pointer",
    display: "flex", flexDirection: "column",
    gap: 4, padding: 6, borderRadius: 6,
  },
  hamLine: {
    display: "block", width: 20, height: 2,
    background: "#374151", borderRadius: 2,
  },
  pageTitle: { margin: 0, fontSize: 16, fontWeight: 700, color: "#0F172A" },
  pageSub:   { fontSize: 12, color: "#94A3B8" },
  right:     { display: "flex", alignItems: "center", gap: 10 },
  roleBadge: {
    padding: "4px 10px", borderRadius: 6,
    background: "#EFF6FF", color: "#1D4ED8",
    fontSize: 12, fontWeight: 600, border: "1px solid #DBEAFE",
  },
  avatarBtn: {
    display: "flex", alignItems: "center", gap: 8,
    background: "none", border: "1.5px solid #E5E7EB",
    borderRadius: 10, padding: "5px 10px 5px 5px",
    cursor: "pointer", fontFamily: "inherit",
  },
  avatar: {
    width: 30, height: 30, borderRadius: 7, flexShrink: 0,
    background: "linear-gradient(135deg,#3B82F6,#8B5CF6)",
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 12, fontWeight: 700, color: "#fff",
  },
  userMeta:  { display: "flex", flexDirection: "column", alignItems: "flex-start" },
  userName:  { fontSize: 13, fontWeight: 600, color: "#111827", lineHeight: 1.3 },
  userSub:   { fontSize: 11, color: "#6B7280", textTransform: "capitalize" },
  dropdown: {
    position: "absolute", top: "calc(100% + 8px)", right: 0,
    width: 200, background: "#fff",
    border: "1px solid #E5E7EB", borderRadius: 10,
    boxShadow: "0 8px 24px rgba(0,0,0,0.1)", zIndex: 100, overflow: "hidden",
  },
  dropdownHeader: {
    display: "flex", alignItems: "center", gap: 10, padding: "12px 14px",
  },
  dropdownItem: {
    display: "flex", alignItems: "center", gap: 8,
    width: "100%", padding: "11px 14px",
    background: "none", border: "none",
    fontSize: 13.5, fontWeight: 500, color: "#DC2626",
    cursor: "pointer", fontFamily: "inherit", textAlign: "left",
  },
}