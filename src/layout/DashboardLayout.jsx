import { useState, useEffect, useContext, useCallback } from "react"
import Sidebar from "../components/Sidebar"
import Navbar from "../components/Navbar"
import { AuthContext } from "../context/AuthContext"
import { io } from "socket.io-client"

// ── Incoming Call Toast ───────────────────────────────────────────────────────
function IncomingCallToast({ call, onDismiss }) {
  useEffect(() => {
    const audio = new Audio("data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAA...")
    const t = setTimeout(onDismiss, 30000)
    return () => clearTimeout(t)
  }, [])

  return (
    <div style={{
      position: "fixed", bottom: 24, right: 24, zIndex: 9999,
      background: "#0F172A", borderRadius: 16, padding: "16px 20px",
      boxShadow: "0 20px 60px rgba(0,0,0,0.4), 0 0 0 1px rgba(59,130,246,0.3)",
      width: 320, animation: "slideInRight 0.3s ease",
      border: "1px solid rgba(59,130,246,0.2)",
    }}>
      <style>{`
        @keyframes slideInRight { from{transform:translateX(120%);opacity:0} to{transform:translateX(0);opacity:1} }
        @keyframes ringPulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.15)} }
      `}</style>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
        <div style={{
          width: 44, height: 44, borderRadius: "50%", flexShrink: 0,
          background: "linear-gradient(135deg,#10B981,#059669)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 20, animation: "ringPulse 1s ease infinite",
          boxShadow: "0 0 0 6px rgba(16,185,129,0.15)",
        }}>📞</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#10B981", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 4 }}>
            ● Incoming Call
          </div>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#F1F5F9" }}>
            {call.callerName || call.phone}
          </div>
          {call.clientName && call.clientName !== call.callerName && (
            <div style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>
              Client: {call.clientName}
            </div>
          )}
          <div style={{ fontSize: 12, color: "#475569", marginTop: 2, fontFamily: "monospace" }}>
            {call.phone}
          </div>
        </div>
        <button onClick={onDismiss} style={{
          background: "none", border: "none", color: "#475569",
          cursor: "pointer", fontSize: 18, padding: 2, flexShrink: 0,
        }}>✕</button>
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
        <a href={`tel:${call.phone}`} style={{
          flex: 1, padding: "8px", borderRadius: 8, border: "none",
          background: "#10B981", color: "#fff", fontSize: 13, fontWeight: 700,
          textAlign: "center", textDecoration: "none",
        }}>
          Answer
        </a>
        <button onClick={onDismiss} style={{
          flex: 1, padding: "8px", borderRadius: 8,
          border: "1px solid rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.05)",
          color: "#94A3B8", fontSize: 13, fontWeight: 600, cursor: "pointer",
        }}>
          Dismiss
        </button>
      </div>
    </div>
  )
}

function DashboardLayout({ children }) {
  const { user } = useContext(AuthContext)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [incomingCall, setIncomingCall] = useState(null)
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768)

  // ── Responsive ────────────────────────────────────────────────────────────
  useEffect(() => {
    const handler = () => {
      const mobile = window.innerWidth < 768
      setIsMobile(mobile)
      if (!mobile) setSidebarOpen(false)
    }
    window.addEventListener("resize", handler)
    return () => window.removeEventListener("resize", handler)
  }, [])

  // ── Socket.io ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user?._id && !user?.id) return
    const socket = io("http://localhost:5000", { transports: ["websocket"] })
    const uid = user._id || user.id
    socket.emit("join", uid)
    socket.on("incoming_call", (data) => {
      setIncomingCall(data)
      // Mobile vibration
      if (navigator.vibrate) navigator.vibrate([300, 100, 300])
    })
    return () => socket.disconnect()
  }, [user])

  const closeSidebar = useCallback(() => setSidebarOpen(false), [])

  return (
    <div style={s.shell}>
      <style>{`
        @media (max-width: 767px) {
          .sidebar-overlay { display: block !important; }
          .desktop-sidebar { transform: translateX(-100%) !important; }
          .desktop-sidebar.open { transform: translateX(0) !important; }
          .main-content { margin-left: 0 !important; }
        }
      `}</style>

      {/* Mobile overlay */}
      {sidebarOpen && isMobile && (
        <div onClick={closeSidebar} style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)",
          zIndex: 98, backdropFilter: "blur(2px)",
        }} />
      )}

      {/* Sidebar */}
      <div className={`desktop-sidebar ${sidebarOpen ? "open" : ""}`} style={{
        ...s.sidebarWrap,
        ...(isMobile ? {
          position: "fixed", top: 0, left: 0, height: "100vh", zIndex: 99,
          transform: sidebarOpen ? "translateX(0)" : "translateX(-100%)",
          transition: "transform 0.25s ease",
          boxShadow: sidebarOpen ? "4px 0 24px rgba(0,0,0,0.3)" : "none",
        } : {}),
      }}>
        <Sidebar onClose={closeSidebar} />
      </div>

      {/* Main */}
      <div style={s.main}>
        <Navbar onMenuClick={() => setSidebarOpen(p => !p)} isMobile={isMobile} />
        <div style={s.content}>
          {children}
        </div>
      </div>

      {/* Incoming call toast */}
      {incomingCall && (
        <IncomingCallToast
          call={incomingCall}
          onDismiss={() => setIncomingCall(null)}
        />
      )}
    </div>
  )
}

const s = {
  shell: {
    display: "flex", minHeight: "100vh",
    background: "#F8FAFC",
    fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
  },
  sidebarWrap: { flexShrink: 0 },
  main: {
    flex: 1, display: "flex", flexDirection: "column",
    overflow: "hidden", minWidth: 0,
  },
  content: {
    flex: 1,
    padding: "clamp(16px, 3vw, 28px) clamp(16px, 3vw, 32px)",
    overflowY: "auto",
  },
}

export default DashboardLayout