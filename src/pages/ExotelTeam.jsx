import { useEffect, useState, useCallback } from "react"
import API from "../services/api"
import DashboardLayout from "../layout/DashboardLayout"

// ── Design Tokens ─────────────────────────────────────────────────────────────
const T = {
  bg:       "#0A0F1E",
  surface:  "#0F1629",
  card:     "#141B2D",
  border:   "#1E2D4A",
  accent:   "#3B82F6",
  accentLo: "#1D4ED8",
  green:    "#10B981",
  red:      "#EF4444",
  amber:    "#F59E0B",
  violet:   "#8B5CF6",
  text:     "#F1F5F9",
  muted:    "#64748B",
  subtle:   "#1E293B",
}

const pulse = `
  @keyframes pulse-dot { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(1.4)} }
  @keyframes fadeUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
  @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
  @keyframes spin { to{transform:rotate(360deg)} }
  @keyframes glow { 0%,100%{box-shadow:0 0 8px rgba(59,130,246,0.3)} 50%{box-shadow:0 0 20px rgba(59,130,246,0.6)} }
`

// ── Status Config ─────────────────────────────────────────────────────────────
const STATUS = {
  idle:    { label: "Idle",    color: T.green,  bg: "rgba(16,185,129,0.12)",  dot: T.green  },
  busy:    { label: "Busy",    color: T.red,    bg: "rgba(239,68,68,0.12)",   dot: T.red    },
  offline: { label: "Offline", color: T.muted,  bg: "rgba(100,116,139,0.12)", dot: T.muted  },
  ringing: { label: "Ringing", color: T.amber,  bg: "rgba(245,158,11,0.12)",  dot: T.amber  },
}

// ── Reusable Components ───────────────────────────────────────────────────────
const StatCard = ({ icon, label, value, color, delay = 0 }) => (
  <div style={{
    background: T.card, border: `1px solid ${T.border}`,
    borderRadius: 14, padding: "20px 22px",
    animation: `fadeUp 0.4s ease ${delay}s both`,
    position: "relative", overflow: "hidden",
  }}>
    <div style={{
      position: "absolute", top: 0, right: 0, width: 80, height: 80,
      background: `radial-gradient(circle at top right, ${color}22, transparent 70%)`,
      borderRadius: "0 14px 0 0",
    }} />
    <div style={{ fontSize: 22, marginBottom: 10 }}>{icon}</div>
    <div style={{ fontSize: 28, fontWeight: 800, color: color, fontFamily: "'JetBrains Mono', monospace", letterSpacing: "-1px" }}>
      {value ?? "—"}
    </div>
    <div style={{ fontSize: 12, color: T.muted, marginTop: 4, fontWeight: 500, textTransform: "uppercase", letterSpacing: "0.08em" }}>
      {label}
    </div>
  </div>
)

const StatusBadge = ({ status }) => {
  const s = STATUS[(status || "offline").toLowerCase()] || STATUS.offline
  const isLive = s.label === "Busy" || s.label === "Ringing"
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 6,
      padding: "4px 10px", borderRadius: 999,
      background: s.bg, fontSize: 12, fontWeight: 600, color: s.color,
    }}>
      <span style={{
        width: 6, height: 6, borderRadius: "50%", background: s.dot, flexShrink: 0,
        animation: isLive ? "pulse-dot 1.2s ease infinite" : "none",
      }} />
      {s.label}
    </span>
  )
}

const Skeleton = ({ h = 48, w = "100%" }) => (
  <div style={{
    height: h, width: w, borderRadius: 8,
    background: `linear-gradient(90deg, ${T.card} 25%, ${T.subtle} 50%, ${T.card} 75%)`,
    backgroundSize: "200% 100%", animation: "shimmer 1.5s infinite",
  }} />
)

// ── Main Page ─────────────────────────────────────────────────────────────────
 function ExotelTeam() {
  const [agents,      setAgents]      = useState([])
  const [groups,      setGroups]      = useState([])
  const [liveCalls,   setLiveCalls]   = useState([])
  const [loading,     setLoading]     = useState(true)
  const [liveLoading, setLiveLoading] = useState(false)
  const [showForm,    setShowForm]    = useState(false)
  const [saving,      setSaving]      = useState(false)
  const [deleting,    setDeleting]    = useState(null)
  const [msg,         setMsg]         = useState({ text: "", type: "" })
  const [activeTab,   setActiveTab]   = useState("agents")

  const [form, setForm] = useState({ name: "", phone: "", email: "", role: "user" })

  const showMsg = (text, type = "success") => {
    setMsg({ text, type })
    setTimeout(() => setMsg({ text: "", type: "" }), 3000)
  }

  const fetchAll = useCallback(async () => {
    setLoading(true)
    try {
      const [agRes, grRes] = await Promise.all([
        API.get("/exotel/agents"),
        API.get("/exotel/groups"),
      ])
      setAgents(agRes.data || [])
      setGroups(grRes.data || [])
    } catch (err) {
      showMsg("❌ Exotel se data load nahi hua — API credentials check karo", "error")
    }
    setLoading(false)
  }, [])

  const fetchLive = async () => {
    setLiveLoading(true)
    try {
      const res = await API.get("/exotel/live")
      setLiveCalls(res.data || [])
    } catch {
      setLiveCalls([])
    }
    setLiveLoading(false)
  }

  useEffect(() => {
    fetchAll()
    fetchLive()
    const liveInterval = setInterval(fetchLive, 15000)
    return () => clearInterval(liveInterval)
  }, [fetchAll])

  const handleAdd = async () => {
    if (!form.name || !form.phone) return showMsg("❌ Name aur Phone zaroori hai!", "error")
    setSaving(true)
    try {
      await API.post("/exotel/agents", form)
      showMsg("✅ Agent successfully add ho gaya!")
      setForm({ name: "", phone: "", email: "", role: "user" })
      setShowForm(false)
      fetchAll()
    } catch (err) {
      showMsg("❌ " + (err.response?.data?.message || err.message), "error")
    }
    setSaving(false)
  }

  const handleDelete = async (agentId, name) => {
    if (!window.confirm(`"${name}" ko Exotel se remove karna chahte ho?`)) return
    setDeleting(agentId)
    try {
      await API.delete(`/exotel/agents/${agentId}`)
      showMsg(`✅ ${name} remove ho gaya!`)
      fetchAll()
    } catch (err) {
      showMsg("❌ " + (err.response?.data?.message || err.message), "error")
    }
    setDeleting(null)
  }

  const idleCount  = agents.filter(a => (a.Status || "").toLowerCase() === "idle").length
  const busyCount  = agents.filter(a => (a.Status || "").toLowerCase() === "busy").length

  const tabs = [
    { id: "agents", label: "Agents", count: agents.length },
    { id: "groups", label: "Groups", count: groups.length },
    { id: "live",   label: "Live Calls", count: liveCalls.length, live: true },
  ]

  return (
    <DashboardLayout>
      <style>{pulse}</style>
      <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&family=Sora:wght@400;600;700;800&display=swap" rel="stylesheet" />

      <div style={{ fontFamily: "'Sora', sans-serif", color: T.text, minHeight: "100vh" }}>

        {/* ── Header ── */}
        <div style={{
          display: "flex", justifyContent: "space-between", alignItems: "flex-start",
          marginBottom: 28, animation: "fadeUp 0.3s ease both",
        }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6 }}>
              <div style={{
                width: 42, height: 42, borderRadius: 10,
                background: "linear-gradient(135deg, #3B82F6, #8B5CF6)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 20, boxShadow: "0 4px 14px rgba(59,130,246,0.4)",
              }}>🎯</div>
              <div>
                <h1 style={{ fontSize: 24, fontWeight: 800, color: T.text, margin: 0, letterSpacing: "-0.5px" }}>
                  Exotel Team
                </h1>
                <p style={{ fontSize: 12, color: T.muted, margin: 0 }}>
                  Manage agents, groups & live calls
                </p>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button
              onClick={() => { fetchAll(); fetchLive() }}
              style={{
                padding: "9px 16px", borderRadius: 8,
                border: `1px solid ${T.border}`, background: T.card,
                color: T.text, fontSize: 13, fontWeight: 600,
                cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
              }}
            >
              ↻ Refresh
            </button>
            <button
              onClick={() => { setShowForm(true); setMsg({ text: "", type: "" }) }}
              style={{
                padding: "9px 18px", borderRadius: 8, border: "none",
                background: "linear-gradient(135deg, #3B82F6, #1D4ED8)",
                color: "#fff", fontSize: 13, fontWeight: 700,
                cursor: "pointer", boxShadow: "0 4px 14px rgba(59,130,246,0.35)",
                display: "flex", alignItems: "center", gap: 6,
              }}
            >
              + Add Agent
            </button>
          </div>
        </div>

        {/* ── Alert Message ── */}
        {msg.text && (
          <div style={{
            padding: "12px 16px", borderRadius: 10, marginBottom: 20,
            fontSize: 13, fontWeight: 500,
            background: msg.type === "error" ? "rgba(239,68,68,0.12)" : "rgba(16,185,129,0.12)",
            border: `1px solid ${msg.type === "error" ? "rgba(239,68,68,0.3)" : "rgba(16,185,129,0.3)"}`,
            color: msg.type === "error" ? T.red : T.green,
            animation: "fadeUp 0.2s ease both",
          }}>
            {msg.text}
          </div>
        )}

        {/* ── Stat Cards ── */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 24 }}>
          <StatCard icon="👥" label="Total Agents" value={agents.length} color={T.accent}  delay={0}    />
          <StatCard icon="🟢" label="Idle"         value={idleCount}     color={T.green}  delay={0.05} />
          <StatCard icon="🔴" label="On Call"      value={busyCount}     color={T.red}    delay={0.1}  />
          <StatCard icon="📡" label="Live Now"     value={liveCalls.length} color={T.amber} delay={0.15} />
        </div>

        {/* ── Tabs ── */}
        <div style={{
          display: "flex", gap: 4, marginBottom: 20,
          background: T.card, padding: 4, borderRadius: 10,
          border: `1px solid ${T.border}`, width: "fit-content",
        }}>
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: "8px 18px", borderRadius: 7, border: "none",
                background: activeTab === tab.id
                  ? "linear-gradient(135deg, #3B82F6, #1D4ED8)"
                  : "transparent",
                color: activeTab === tab.id ? "#fff" : T.muted,
                fontSize: 13, fontWeight: 600, cursor: "pointer",
                display: "flex", alignItems: "center", gap: 8,
                transition: "all 0.2s",
              }}
            >
              {tab.label}
              {tab.count > 0 && (
                <span style={{
                  padding: "1px 7px", borderRadius: 999, fontSize: 11, fontWeight: 700,
                  background: activeTab === tab.id ? "rgba(255,255,255,0.2)" : T.subtle,
                  color: activeTab === tab.id ? "#fff" : T.muted,
                }}>
                  {tab.count}
                </span>
              )}
              {tab.live && liveCalls.length > 0 && (
                <span style={{ width: 7, height: 7, borderRadius: "50%", background: T.red, animation: "pulse-dot 1s ease infinite" }} />
              )}
            </button>
          ))}
        </div>

        {/* ── AGENTS TAB ── */}
        {activeTab === "agents" && (
          <div style={{
            background: T.card, borderRadius: 14, border: `1px solid ${T.border}`,
            overflow: "hidden", animation: "fadeUp 0.3s ease both",
          }}>
            <div style={{ padding: "16px 20px", borderBottom: `1px solid ${T.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: 14, fontWeight: 700 }}>Exotel Agents</div>
              <div style={{ fontSize: 12, color: T.muted }}>Har 15s mein live status update hota hai</div>
            </div>

            {loading ? (
              <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 12 }}>
                {[1,2,3].map(i => <Skeleton key={i} h={56} />)}
              </div>
            ) : agents.length === 0 ? (
              <div style={{ padding: "60px 20px", textAlign: "center" }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>👥</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: T.text }}>Koi agent nahi</div>
                <div style={{ fontSize: 13, color: T.muted, marginTop: 4 }}>
                  "+ Add Agent" se pehla agent banao
                </div>
              </div>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "rgba(255,255,255,0.02)" }}>
                    {["Agent", "Phone", "Email", "Role", "Status", "Action"].map(h => (
                      <th key={h} style={{
                        padding: "10px 20px", textAlign: "left",
                        fontSize: 11, fontWeight: 700, color: T.muted,
                        textTransform: "uppercase", letterSpacing: "0.08em",
                        borderBottom: `1px solid ${T.border}`,
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {agents.map((agent, i) => {
                    const name   = agent.FirstName || agent.Name || "—"
                    const email  = agent.Email  || "—"
                    const phone  = agent.Phone  || "—"
                    const role   = agent.Role   || "user"
                    const status = agent.Status || "offline"
                    const agId   = agent.Email  || agent.Sid || i

                    return (
                      <tr key={agId}
                        style={{ borderBottom: `1px solid ${T.border}`, transition: "background 0.15s" }}
                        onMouseEnter={e => e.currentTarget.style.background = "rgba(59,130,246,0.04)"}
                        onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                      >
                        {/* Name */}
                        <td style={{ padding: "14px 20px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <div style={{
                              width: 34, height: 34, borderRadius: "50%",
                              background: "linear-gradient(135deg, #3B82F622, #8B5CF622)",
                              border: "1px solid rgba(59,130,246,0.3)",
                              display: "flex", alignItems: "center", justifyContent: "center",
                              fontSize: 13, fontWeight: 800, color: T.accent,
                            }}>
                              {name.charAt(0).toUpperCase()}
                            </div>
                            <span style={{ fontWeight: 600, fontSize: 14 }}>{name}</span>
                          </div>
                        </td>

                        {/* Phone */}
                        <td style={{ padding: "14px 20px", fontSize: 13, fontFamily: "'JetBrains Mono', monospace", color: T.muted }}>
                          {phone}
                        </td>

                        {/* Email */}
                        <td style={{ padding: "14px 20px", fontSize: 13, color: T.muted }}>
                          {email}
                        </td>

                        {/* Role */}
                        <td style={{ padding: "14px 20px" }}>
                          <span style={{
                            padding: "3px 10px", borderRadius: 999, fontSize: 11.5, fontWeight: 600,
                            background: role === "admin" ? "rgba(139,92,246,0.15)" : "rgba(59,130,246,0.15)",
                            color: role === "admin" ? T.violet : T.accent,
                          }}>
                            {role === "admin" ? "👑 Admin" : "🧑 Agent"}
                          </span>
                        </td>

                        {/* Status */}
                        <td style={{ padding: "14px 20px" }}>
                          <StatusBadge status={status} />
                        </td>

                        {/* Action */}
                        <td style={{ padding: "14px 20px" }}>
                          <button
                            onClick={() => handleDelete(agId, name)}
                            disabled={deleting === agId}
                            style={{
                              padding: "6px 12px", borderRadius: 7,
                              border: "1px solid rgba(239,68,68,0.3)",
                              background: "rgba(239,68,68,0.08)",
                              color: T.red, fontSize: 12, fontWeight: 600,
                              cursor: deleting === agId ? "not-allowed" : "pointer",
                              opacity: deleting === agId ? 0.5 : 1,
                            }}
                          >
                            {deleting === agId ? "⏳" : "🗑 Remove"}
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* ── GROUPS TAB ── */}
        {activeTab === "groups" && (
          <div style={{ animation: "fadeUp 0.3s ease both" }}>
            {loading ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
                {[1,2,3].map(i => <Skeleton key={i} h={120} />)}
              </div>
            ) : groups.length === 0 ? (
              <div style={{
                background: T.card, borderRadius: 14, border: `1px solid ${T.border}`,
                padding: "60px 20px", textAlign: "center",
              }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>📁</div>
                <div style={{ fontSize: 15, fontWeight: 700 }}>Koi group nahi</div>
                <div style={{ fontSize: 13, color: T.muted, marginTop: 4 }}>
                  Exotel dashboard se groups banao
                </div>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14 }}>
                {groups.map((g, i) => {
                  const gName    = g.Name || g.GroupName || g.name || "Group"
                  const members  = g.TotalUsers || g.Users?.length || 0
                  const gColors  = ["#3B82F6","#10B981","#8B5CF6","#F59E0B","#EF4444"]
                  const gc       = gColors[i % gColors.length]

                  return (
                    <div key={i} style={{
                      background: T.card, borderRadius: 14,
                      border: `1px solid ${T.border}`,
                      padding: "22px 24px", position: "relative", overflow: "hidden",
                    }}>
                      <div style={{
                        position: "absolute", top: 0, right: 0, width: 80, height: 80,
                        background: `radial-gradient(circle at top right, ${gc}22, transparent 70%)`,
                      }} />
                      <div style={{
                        width: 40, height: 40, borderRadius: 10,
                        background: `${gc}22`, border: `1px solid ${gc}44`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 18, marginBottom: 12,
                      }}>📁</div>
                      <div style={{ fontWeight: 700, fontSize: 15, color: T.text, marginBottom: 4 }}>
                        {gName}
                      </div>
                      <div style={{ fontSize: 12, color: T.muted }}>
                        {members} member{members !== 1 ? "s" : ""}
                      </div>
                      <div style={{
                        marginTop: 14, paddingTop: 12, borderTop: `1px solid ${T.border}`,
                        display: "flex", justifyContent: "space-between", alignItems: "center",
                      }}>
                        <span style={{
                          padding: "3px 10px", borderRadius: 999, fontSize: 11, fontWeight: 600,
                          background: `${gc}22`, color: gc,
                        }}>
                          Active
                        </span>
                        <span style={{ fontSize: 11, color: T.muted }}>
                          Exotel Group
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* ── LIVE CALLS TAB ── */}
        {activeTab === "live" && (
          <div style={{ animation: "fadeUp 0.3s ease both" }}>
            <div style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              marginBottom: 14,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: T.red, animation: "pulse-dot 1s ease infinite" }} />
                <span style={{ fontSize: 13, fontWeight: 600, color: T.red }}>LIVE</span>
                <span style={{ fontSize: 12, color: T.muted }}>— auto refresh har 15 sec</span>
              </div>
              <button
                onClick={fetchLive}
                style={{
                  padding: "6px 14px", borderRadius: 7,
                  border: `1px solid ${T.border}`, background: T.card,
                  color: T.muted, fontSize: 12, fontWeight: 600, cursor: "pointer",
                }}
              >
                {liveLoading ? "⏳ Loading..." : "↻ Refresh"}
              </button>
            </div>

            {liveLoading ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {[1,2].map(i => <Skeleton key={i} h={72} />)}
              </div>
            ) : liveCalls.length === 0 ? (
              <div style={{
                background: T.card, borderRadius: 14, border: `1px solid ${T.border}`,
                padding: "60px 20px", textAlign: "center",
              }}>
                <div style={{ fontSize: 40, marginBottom: 12 }}>📵</div>
                <div style={{ fontSize: 15, fontWeight: 700 }}>Abhi koi live call nahi</div>
                <div style={{ fontSize: 13, color: T.muted, marginTop: 4 }}>
                  Jab call aayegi yahan automatically dikhegi
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {liveCalls.map((call, i) => (
                  <div key={i} style={{
                    background: T.card, borderRadius: 12,
                    border: "1px solid rgba(239,68,68,0.3)",
                    padding: "16px 20px",
                    boxShadow: "0 0 20px rgba(239,68,68,0.08)",
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                      <div style={{
                        width: 38, height: 38, borderRadius: "50%",
                        background: "rgba(239,68,68,0.12)",
                        border: "1px solid rgba(239,68,68,0.3)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 16, animation: "glow 2s ease infinite",
                      }}>📞</div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>
                          {call.From || call.CallFrom || "Unknown"}
                        </div>
                        <div style={{ fontSize: 12, color: T.muted, marginTop: 2 }}>
                          → {call.To || call.CallTo || "—"}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 11, color: T.muted, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                          Duration
                        </div>
                        <div style={{ fontSize: 16, fontWeight: 700, color: T.red, fontFamily: "'JetBrains Mono', monospace" }}>
                          {call.Duration || "0"}s
                        </div>
                      </div>
                      <span style={{
                        display: "inline-flex", alignItems: "center", gap: 5,
                        padding: "5px 12px", borderRadius: 999,
                        background: "rgba(239,68,68,0.12)",
                        border: "1px solid rgba(239,68,68,0.3)",
                        fontSize: 12, fontWeight: 700, color: T.red,
                      }}>
                        <span style={{ width: 6, height: 6, borderRadius: "50%", background: T.red, animation: "pulse-dot 1s ease infinite" }} />
                        LIVE
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>

      {/* ── Add Agent Modal ── */}
      {showForm && (
        <div style={{
          position: "fixed", inset: 0,
          background: "rgba(0,0,0,0.7)", backdropFilter: "blur(8px)",
          display: "flex", alignItems: "center", justifyContent: "center",
          zIndex: 1000, padding: 16,
        }}
          onClick={e => e.target === e.currentTarget && setShowForm(false)}
        >
          <div style={{
            background: T.card, borderRadius: 16, padding: "28px 32px", width: 440,
            border: `1px solid ${T.border}`,
            boxShadow: "0 24px 80px rgba(0,0,0,0.6)",
            animation: "fadeUp 0.25s ease both",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 22 }}>
              <div style={{
                width: 36, height: 36, borderRadius: 8,
                background: "linear-gradient(135deg, #3B82F6, #1D4ED8)",
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16,
              }}>➕</div>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: T.text }}>
                Add Exotel Agent
              </h3>
            </div>

            {[
              { label: "Full Name *",    key: "name",  type: "text",  placeholder: "Agent ka naam" },
              { label: "Phone Number *", key: "phone", type: "text",  placeholder: "09XXXXXXXXX" },
              { label: "Email",          key: "email", type: "email", placeholder: "agent@company.com" },
            ].map(f => (
              <div key={f.key} style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: T.muted, display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  {f.label}
                </label>
                <input
                  type={f.type}
                  placeholder={f.placeholder}
                  value={form[f.key]}
                  onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                  style={{
                    width: "100%", padding: "10px 14px", borderRadius: 8,
                    border: `1.5px solid ${T.border}`, background: T.surface,
                    fontSize: 14, color: T.text, outline: "none",
                    boxSizing: "border-box", fontFamily: "inherit",
                    transition: "border-color 0.2s",
                  }}
                  onFocus={e => e.target.style.borderColor = T.accent}
                  onBlur={e => e.target.style.borderColor = T.border}
                />
              </div>
            ))}

            <div style={{ marginBottom: 22 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: T.muted, display: "block", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Role
              </label>
              <select
                value={form.role}
                onChange={e => setForm(p => ({ ...p, role: e.target.value }))}
                style={{
                  width: "100%", padding: "10px 14px", borderRadius: 8,
                  border: `1.5px solid ${T.border}`, background: T.surface,
                  fontSize: 14, color: T.text, outline: "none",
                  boxSizing: "border-box", fontFamily: "inherit", cursor: "pointer",
                }}
              >
                <option value="user">🧑 Sales Agent</option>
                <option value="admin">👑 Admin</option>
              </select>
            </div>

            {msg.text && (
              <div style={{
                padding: "10px 14px", borderRadius: 8, marginBottom: 14, fontSize: 13,
                background: msg.type === "error" ? "rgba(239,68,68,0.12)" : "rgba(16,185,129,0.12)",
                color: msg.type === "error" ? T.red : T.green,
              }}>
                {msg.text}
              </div>
            )}

            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={handleAdd}
                disabled={saving}
                style={{
                  flex: 1, padding: "11px", borderRadius: 8, border: "none",
                  background: saving ? T.muted : "linear-gradient(135deg, #3B82F6, #1D4ED8)",
                  color: "#fff", fontSize: 14, fontWeight: 700,
                  cursor: saving ? "not-allowed" : "pointer",
                  boxShadow: saving ? "none" : "0 4px 14px rgba(59,130,246,0.35)",
                }}
              >
                {saving ? "⏳ Adding..." : "✅ Add Agent"}
              </button>
              <button
                onClick={() => { setShowForm(false); setMsg({ text: "", type: "" }) }}
                style={{
                  padding: "11px 20px", borderRadius: 8,
                  border: `1px solid ${T.border}`, background: "transparent",
                  color: T.muted, fontSize: 14, fontWeight: 600, cursor: "pointer",
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}

export default ExotelTeam



