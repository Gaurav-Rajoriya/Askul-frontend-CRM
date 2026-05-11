import { useEffect, useState, useCallback, useRef } from "react"
import API from "../services/api"
import DashboardLayout from "../layout/DashboardLayout"

const STATUS_CONFIG = {
  new:        { label: "New",        color: "#6B7280", bg: "#F3F4F6",  dot: "#9CA3AF" },
  contacted:  { label: "Contacted",  color: "#B45309", bg: "#FEF3C7",  dot: "#F59E0B" },
  interested: { label: "Interested", color: "#065F46", bg: "#D1FAE5",  dot: "#10B981" },
  followup:   { label: "Follow-up",  color: "#1E40AF", bg: "#DBEAFE",  dot: "#3B82F6" },
  closed:     { label: "Closed",     color: "#991B1B", bg: "#FEE2E2",  dot: "#EF4444" },
}

const StatusBadge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.new
  return (
    <span style={{ display:"inline-flex", alignItems:"center", gap:5, padding:"3px 10px", borderRadius:999, fontSize:12, fontWeight:600, color:cfg.color, background:cfg.bg }}>
      <span style={{ width:6, height:6, borderRadius:"50%", background:cfg.dot }} />
      {cfg.label}
    </span>
  )
}

const fmt = (sec) => {
  if (!sec) return "0:00"
  const m = Math.floor(sec / 60), s = sec % 60
  return `${m}:${s.toString().padStart(2, "0")}`
}

// ── Call Log Modal ────────────────────────────────────────────────────────────
function CallLogModal({ client, elapsed, calledAt, onClose, onSaved }) {
  const [form, setForm] = useState({
    feedback: "", callStatus: "connected",
    clientStatus: client.status || "contacted", nextFollowup: "",
  })
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    try {
      await API.post("/calls/add", {
        clientId:     client._id,
        duration:     elapsed,
        calledAt:     calledAt,
        feedback:     form.feedback,
        callStatus:   form.callStatus,
        clientStatus: form.clientStatus,
        nextFollowup: form.nextFollowup || undefined,
      })
      await API.put(`/clients/status/${client._id}`, {
        status:      form.clientStatus,
        feedback:    form.feedback,
        nextCallDate: form.nextFollowup || undefined,
      })
      onSaved()
    } catch (err) { console.error(err) }
    setSaving(false)
  }

  return (
    <div style={ms.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={ms.box}>
        <div style={ms.head}>
          <div>
            <div style={{ fontSize:16, fontWeight:800, color:"#0F172A" }}>📋 Log Call</div>
            <div style={{ fontSize:12, color:"#6B7280", marginTop:2 }}>{client.name}</div>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <div style={{ textAlign:"right" }}>
              <div style={{ fontSize:11, color:"#6B7280" }}>Duration</div>
              <div style={{ fontSize:20, fontWeight:800, color:"#059669", fontFamily:"monospace" }}>
                {fmt(elapsed)}
              </div>
            </div>
            <button onClick={onClose} style={ms.closeBtn}>✕</button>
          </div>
        </div>

        <div style={ms.body}>
          <div style={ms.row2}>
            <div>
              <label style={ms.label}>Call Status</label>
              <select value={form.callStatus} onChange={e => setForm({...form, callStatus:e.target.value})} style={ms.select}>
                <option value="connected">✅ Connected</option>
                <option value="not_answered">📵 Not Answered</option>
                <option value="busy">🔴 Busy</option>
                <option value="callback_requested">🔁 Callback Requested</option>
              </select>
            </div>
            <div>
              <label style={ms.label}>Update Status</label>
              <select value={form.clientStatus} onChange={e => setForm({...form, clientStatus:e.target.value})} style={ms.select}>
                {Object.entries(STATUS_CONFIG).map(([k,v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label style={ms.label}>Next Follow-up Date</label>
            <input type="date" value={form.nextFollowup}
              onChange={e => setForm({...form, nextFollowup:e.target.value})}
              min={new Date().toISOString().slice(0,10)}
              style={{...ms.inp, colorScheme:"light"}} />
          </div>

          <div>
            <label style={ms.label}>Notes / Feedback</label>
            <textarea value={form.feedback}
              onChange={e => setForm({...form, feedback:e.target.value})}
              placeholder="Is call mein kya hua... client ki response kya thi..."
              style={ms.textarea} rows={3} />
          </div>
        </div>

        <div style={ms.foot}>
          <button onClick={onClose} style={ms.cancelB}>Skip</button>
          <button onClick={handleSave} disabled={saving}
            style={{...ms.saveB, opacity:saving?0.7:1}}>
            {saving ? "Saving..." : "💾 Save Log"}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Client Card Modal ─────────────────────────────────────────────────────────
function ClientModal({ client, onClose, onUpdated }) {
  const [activeCall, setActiveCall] = useState(null) // {startTime}
  const [elapsed, setElapsed]       = useState(0)
  const [showLog, setShowLog]       = useState(false)
  const [calledAt, setCalledAt]     = useState(null)
  const [callHistory, setCallHistory] = useState([])
  const [loadingH, setLoadingH]     = useState(true)
  const [status, setStatus]         = useState(client.status || "new")
  const [feedback, setFeedback]     = useState(client.feedback || "")
  const [nextCallDate, setNextCallDate] = useState(client.nextCallDate?.slice(0,10) || "")
  const [saving, setSaving]         = useState(false)
  const [success, setSuccess]       = useState("")
  const intervalRef = useRef(null)

  useEffect(() => {
    setLoadingH(true)
    API.get(`/calls/client/${client._id}`)
      .then(r => setCallHistory(r.data || []))
      .catch(() => {})
      .finally(() => setLoadingH(false))
  }, [client._id])

  // Timer
  useEffect(() => {
    if (activeCall) {
      intervalRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - activeCall.startTime) / 1000))
      }, 1000)
    } else {
      clearInterval(intervalRef.current)
      setElapsed(0)
    }
    return () => clearInterval(intervalRef.current)
  }, [activeCall])

  const handleStartCall = () => {
    window.location.href = `tel:${client.phone}`
    const startTime = Date.now()
    setCalledAt(new Date(startTime).toISOString())
    setActiveCall({ startTime })
  }

  const handleEndCall = () => {
    clearInterval(intervalRef.current)
    setShowLog(true)
  }

  const handleSaveUpdate = async () => {
    setSaving(true)
    try {
      await API.put(`/clients/status/${client._id}`, { status, feedback, nextCallDate })
      setSuccess("Saved!")
      setTimeout(() => { setSuccess(""); onUpdated() }, 1000)
    } catch {}
    setSaving(false)
  }

  const waLink = `https://wa.me/${client.phone?.replace(/\D/g, "")}`

  return (
    <>
      <div style={ms.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
        <div style={ms.box}>
          <div style={ms.head}>
            <div>
              <div style={{ fontSize:16, fontWeight:800, color:"#0F172A" }}>{client.name}</div>
              <div style={{ fontSize:12, color:"#6B7280", fontFamily:"monospace", marginTop:2 }}>{client.phone}</div>
            </div>
            <button onClick={onClose} style={ms.closeBtn}>✕</button>
          </div>

          <div style={ms.body}>
            {success && (
              <div style={{ padding:"10px 14px", background:"#D1FAE5", color:"#065F46", borderRadius:8, fontSize:13, fontWeight:600 }}>
                ✅ {success}
              </div>
            )}

            {/* ── CALL BUTTONS ── */}
            <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
              {!activeCall ? (
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
                  <button onClick={handleStartCall} style={{
                    padding:"12px", borderRadius:10, border:"none",
                    background:"linear-gradient(135deg,#16A34A,#15803D)",
                    color:"#fff", fontSize:14, fontWeight:800, cursor:"pointer",
                    display:"flex", alignItems:"center", justifyContent:"center", gap:6,
                    boxShadow:"0 4px 12px rgba(22,163,74,0.35)",
                  }}>
                    📞 Call Now
                  </button>
                  <a href={waLink} target="_blank" rel="noreferrer" style={{
                    padding:"12px", borderRadius:10, border:"none",
                    background:"linear-gradient(135deg,#25D366,#128C7E)",
                    color:"#fff", fontSize:14, fontWeight:800, cursor:"pointer",
                    display:"flex", alignItems:"center", justifyContent:"center", gap:6,
                    textDecoration:"none", boxShadow:"0 4px 12px rgba(37,211,102,0.35)",
                  }}>
                    💬 WhatsApp
                  </a>
                </div>
              ) : (
                <div style={{
                  padding:"16px", borderRadius:12, background:"linear-gradient(135deg,#F0FDF4,#DCFCE7)",
                  border:"2px solid #86EFAC", display:"flex", justifyContent:"space-between", alignItems:"center",
                }}>
                  <div>
                    <div style={{ fontSize:11, fontWeight:700, color:"#16A34A", textTransform:"uppercase", letterSpacing:"0.08em" }}>
                      ● On Call
                    </div>
                    <div style={{ fontSize:32, fontWeight:800, color:"#15803D", fontFamily:"monospace", lineHeight:1.2 }}>
                      {fmt(elapsed)}
                    </div>
                  </div>
                  <button onClick={handleEndCall} style={{
                    padding:"10px 20px", borderRadius:9, border:"none",
                    background:"#EF4444", color:"#fff", fontSize:13, fontWeight:800,
                    cursor:"pointer", boxShadow:"0 4px 12px rgba(239,68,68,0.35)",
                  }}>
                    🔴 End Call
                  </button>
                </div>
              )}

              {/* Quick direct link */}
              <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                <a href={`tel:${client.phone}`} style={{
                  fontSize:12, color:"#1D4ED8", textDecoration:"none", fontFamily:"monospace", fontWeight:600,
                }}>📱 {client.phone}</a>
              </div>
            </div>

            <div style={{ height:1, background:"#F1F5F9" }} />

            {/* ── UPDATE STATUS ── */}
            <div>
              <div style={ms.secTitle}>✏️ Update Client</div>
              <div style={{...ms.row2, marginBottom:10}}>
                <div>
                  <label style={ms.label}>Status</label>
                  <select value={status} onChange={e => setStatus(e.target.value)} style={ms.select}>
                    {Object.entries(STATUS_CONFIG).map(([k,v]) => (
                      <option key={k} value={k}>{v.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={ms.label}>Next Call Date</label>
                  <input type="date" value={nextCallDate}
                    onChange={e => setNextCallDate(e.target.value)}
                    min={new Date().toISOString().slice(0,10)}
                    style={{...ms.inp, colorScheme:"light"}} />
                </div>
              </div>
              <label style={ms.label}>Notes</label>
              <textarea value={feedback}
                onChange={e => setFeedback(e.target.value)}
                placeholder="Client notes..."
                style={ms.textarea} rows={2} />
              <button onClick={handleSaveUpdate} disabled={saving}
                style={{...ms.saveB, marginTop:10, opacity:saving?0.7:1}}>
                {saving ? "Saving..." : "💾 Save"}
              </button>
            </div>

            <div style={{ height:1, background:"#F1F5F9" }} />

            {/* ── CALL HISTORY ── */}
            <div>
              <div style={ms.secTitle}>📋 Call History ({callHistory.length})</div>
              {loadingH ? (
                <div style={{ color:"#94A3B8", fontSize:13, textAlign:"center", padding:16 }}>Loading...</div>
              ) : callHistory.length === 0 ? (
                <div style={{ color:"#94A3B8", fontSize:13, textAlign:"center", padding:16 }}>No calls yet</div>
              ) : (
                <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                  {[...callHistory].reverse().map((c, i) => (
                    <div key={i} style={{ padding:"10px 12px", background:"#F8FAFC", borderRadius:8, border:"1px solid #F1F5F9" }}>
                      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                        <div style={{ flex:1 }}>
                          <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:4 }}>
                            {c.callStatus && (
                              <span style={{
                                padding:"2px 8px", borderRadius:999, fontSize:11, fontWeight:600,
                                background: c.callStatus==="connected"?"#D1FAE5":"#FEE2E2",
                                color: c.callStatus==="connected"?"#065F46":"#991B1B",
                              }}>{c.callStatus}</span>
                            )}
                            {c.duration > 0 && (
                              <span style={{ fontSize:11, fontWeight:600, color:"#059669", background:"#D1FAE5", padding:"2px 7px", borderRadius:4 }}>
                                ⏱ {fmt(c.duration)}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize:13, color:"#0F172A" }}>{c.feedback || "—"}</div>
                          {c.salesId?.name && <div style={{ fontSize:11, color:"#6B7280", marginTop:2 }}>by {c.salesId.name}</div>}
                        </div>
                        <div style={{ textAlign:"right", flexShrink:0, fontSize:11, color:"#94A3B8" }}>
                          {new Date(c.calledAt||c.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div style={ms.foot}>
            <button onClick={onClose} style={ms.cancelB}>Close</button>
          </div>
        </div>
      </div>

      {/* Call log modal after ending call */}
      {showLog && (
        <CallLogModal
          client={client}
          elapsed={elapsed}
          calledAt={calledAt}
          onClose={() => { setShowLog(false); setActiveCall(null) }}
          onSaved={() => { setShowLog(false); setActiveCall(null); onUpdated() }}
        />
      )}
    </>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function MyClients() {
  const [clients,        setClients]        = useState([])
  const [filtered,       setFiltered]       = useState([])
  const [search,         setSearch]         = useState("")
  const [statusFilter,   setStatusFilter]   = useState("")
  const [page,           setPage]           = useState(1)
  const [selectedClient, setSelectedClient] = useState(null)
  const [loading,        setLoading]        = useState(true)
  const itemsPerPage = 9

  const fetchClients = useCallback(async () => {
    setLoading(true)
    try {
      const res = await API.get("/clients/my")
      // Parallel call count fetch
      const withCalls = await Promise.all(
        res.data.map(async (c) => {
          try {
            const r = await API.get(`/calls/client/${c._id}`)
            return { ...c, callCount: r.data?.length || 0 }
          } catch { return { ...c, callCount: 0 } }
        })
      )
      setClients(withCalls)
    } catch {}
    setLoading(false)
  }, [])

  useEffect(() => { fetchClients() }, [fetchClients])

  useEffect(() => {
    let data = clients
    if (search) data = data.filter(c =>
      c.name.toLowerCase().includes(search.toLowerCase()) || c.phone?.includes(search)
    )
    if (statusFilter) data = data.filter(c => c.status === statusFilter)
    setFiltered(data)
    setPage(1)
  }, [search, statusFilter, clients])

  const indexOfLast  = page * itemsPerPage
  const indexOfFirst = indexOfLast - itemsPerPage
  const cur          = filtered.slice(indexOfFirst, indexOfLast)
  const totalPages   = Math.ceil(filtered.length / itemsPerPage)

  const stats = {
    total:      clients.length,
    interested: clients.filter(c => c.status === "interested").length,
    followup:   clients.filter(c => c.status === "followup").length,
    closed:     clients.filter(c => c.status === "closed").length,
    overdue:    clients.filter(c => c.nextCallDate && new Date(c.nextCallDate) < new Date()).length,
    totalCalls: clients.reduce((s, c) => s + (c.callCount || 0), 0),
  }

  const avatarColors = [
    ["#DBEAFE","#1D4ED8"],["#D1FAE5","#059669"],
    ["#FEF3C7","#D97706"],["#FCE7F3","#BE185D"],
    ["#EDE9FE","#7C3AED"],["#FEE2E2","#DC2626"],
  ]

  return (
    <DashboardLayout>
      <style>{`
        @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
        .cc:hover{transform:translateY(-2px)!important;box-shadow:0 8px 24px rgba(0,0,0,0.1)!important}
        @media(max-width:640px){
          .stats-grid{grid-template-columns:repeat(3,1fr)!important}
          .clients-grid{grid-template-columns:1fr!important}
          .filters-row{flex-direction:column!important}
          .filters-row>*{width:100%!important;max-width:100%!important}
        }
        @media(min-width:641px) and (max-width:900px){
          .clients-grid{grid-template-columns:repeat(2,1fr)!important}
        }
      `}</style>

      <div style={{ fontFamily:"'DM Sans',sans-serif", color:"#111827" }}>

        {/* Header */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:20, animation:"fadeUp 0.3s ease" }}>
          <div>
            <h1 style={{ fontSize:"clamp(20px,4vw,26px)", fontWeight:800, color:"#0F172A", margin:0 }}>My Clients</h1>
            <p style={{ fontSize:13, color:"#6B7280", marginTop:3 }}>{filtered.length} clients assigned</p>
          </div>
          <button onClick={fetchClients}
            style={{ padding:"8px 14px", borderRadius:8, border:"1.5px solid #E5E7EB", background:"#fff", color:"#374151", fontSize:13, fontWeight:600, cursor:"pointer" }}>
            ↻
          </button>
        </div>

        {/* Stats */}
        <div className="stats-grid" style={{ display:"grid", gridTemplateColumns:"repeat(6,1fr)", gap:10, marginBottom:20 }}>
          {[
            {label:"Total",      value:stats.total,      icon:"👥", bg:"#EFF6FF", color:"#1D4ED8"},
            {label:"Interested", value:stats.interested, icon:"✅", bg:"#D1FAE5", color:"#059669"},
            {label:"Follow-up",  value:stats.followup,   icon:"🔔", bg:"#DBEAFE", color:"#1E40AF"},
            {label:"Closed",     value:stats.closed,     icon:"🏆", bg:"#FEE2E2", color:"#DC2626"},
            {label:"Overdue",    value:stats.overdue,    icon:"⚠️", bg:"#FEF3C7", color:"#D97706"},
            {label:"Calls",      value:stats.totalCalls, icon:"📞", bg:"#F0FDF4", color:"#16A34A"},
          ].map(s => (
            <div key={s.label} style={{ background:s.bg, borderRadius:10, padding:"10px 12px" }}>
              <div style={{ fontSize:16 }}>{s.icon}</div>
              <div style={{ fontSize:"clamp(16px,3vw,20px)", fontWeight:800, color:s.color, lineHeight:1.1 }}>{s.value}</div>
              <div style={{ fontSize:10, color:"#6B7280", fontWeight:600, marginTop:2 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="filters-row" style={{ display:"flex", gap:10, marginBottom:18, flexWrap:"wrap" }}>
          <div style={{ position:"relative", flex:1, minWidth:180, maxWidth:280 }}>
            <span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:"#9CA3AF" }}>🔍</span>
            <input type="text" placeholder="Search..." value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width:"100%", padding:"9px 12px 9px 32px", borderRadius:8, border:"1.5px solid #E5E7EB", fontSize:13.5, outline:"none", background:"#fff", boxSizing:"border-box" }} />
          </div>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            style={{ padding:"9px 28px 9px 12px", borderRadius:8, border:"1.5px solid #E5E7EB", fontSize:13.5, color:"#374151", outline:"none", background:"#fff", cursor:"pointer", appearance:"none",
              backgroundImage:`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%236B7280' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`,
              backgroundRepeat:"no-repeat", backgroundPosition:"right 10px center" }}>
            <option value="">All Status</option>
            {Object.entries(STATUS_CONFIG).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>

        {/* Cards Grid */}
        {loading ? (
          <div className="clients-grid" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14 }}>
            {[1,2,3,4,5,6].map(i => (
              <div key={i} style={{ height:200, borderRadius:12, background:"linear-gradient(90deg,#F1F5F9 25%,#E2E8F0 50%,#F1F5F9 75%)", backgroundSize:"200% 100%", animation:"shimmer 1.5s infinite" }} />
            ))}
          </div>
        ) : cur.length === 0 ? (
          <div style={{ textAlign:"center", padding:"60px 0", color:"#94A3B8" }}>
            <div style={{ fontSize:40, marginBottom:10 }}>🔍</div>
            <div style={{ fontSize:15, fontWeight:700 }}>No clients found</div>
          </div>
        ) : (
          <div className="clients-grid" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14 }}>
            {cur.map((client, idx) => {
              const [bg, fg] = avatarColors[idx % avatarColors.length]
              const isOverdue = client.nextCallDate && new Date(client.nextCallDate) < new Date()
              const nextDate  = client.nextCallDate
                ? new Date(client.nextCallDate).toLocaleDateString("en-IN",{day:"numeric",month:"short"})
                : null
              const waLink = `https://wa.me/${client.phone?.replace(/\D/g,"")}`

              return (
                <div key={client._id} className="cc"
                  style={{
                    background:"#fff", borderRadius:14,
                    border:`1.5px solid ${isOverdue?"#FECACA":"#E5E7EB"}`,
                    boxShadow:isOverdue?"0 0 0 3px #FEE2E2":"0 2px 8px rgba(0,0,0,0.06)",
                    padding:"16px", cursor:"pointer", transition:"all 0.2s",
                    display:"flex", flexDirection:"column", gap:10,
                  }}
                  onClick={() => setSelectedClient(client)}
                >
                  {/* Top */}
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:9 }}>
                      <div style={{
                        width:38, height:38, borderRadius:"50%", flexShrink:0,
                        background:`linear-gradient(135deg,${bg},${fg}33)`,
                        border:`2px solid ${bg}`,
                        display:"flex", alignItems:"center", justifyContent:"center",
                        fontSize:14, fontWeight:800, color:fg,
                      }}>{client.name?.charAt(0).toUpperCase()}</div>
                      <div>
                        <div style={{ fontWeight:700, color:"#0F172A", fontSize:14 }}>{client.name}</div>
                        <div style={{ fontSize:11.5, color:"#6B7280", fontFamily:"monospace" }}>{client.phone}</div>
                      </div>
                    </div>
                    <StatusBadge status={client.status} />
                  </div>

                  {/* Meta */}
                  <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
                    {client.category && (
                      <span style={{ padding:"2px 8px", borderRadius:5, background:"#F3F4F6", color:"#4B5563", fontSize:11.5, fontWeight:600 }}>
                        📁 {client.category}
                      </span>
                    )}
                    {nextDate && (
                      <span style={{
                        fontSize:11.5, fontWeight:700, padding:"2px 8px", borderRadius:5,
                        background:isOverdue?"#FEE2E2":"#EFF6FF",
                        color:isOverdue?"#DC2626":"#1D4ED8",
                      }}>
                        {isOverdue?"⚠ ":"📅 "}{nextDate}
                      </span>
                    )}
                    <span style={{
                      padding:"2px 8px", borderRadius:5, fontSize:11.5, fontWeight:600,
                      background:client.callCount>0?"#EFF6FF":"#F9FAFB",
                      color:client.callCount>0?"#1D4ED8":"#9CA3AF",
                    }}>
                      📞 {client.callCount || 0}
                    </span>
                  </div>

                  {/* Actions */}
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:6, marginTop:"auto" }}
                    onClick={e => e.stopPropagation()}>
                    <button onClick={() => { window.location.href=`tel:${client.phone}`; setSelectedClient(client) }}
                      style={{ padding:"8px 6px", borderRadius:8, border:"none", background:"#16A34A", color:"#fff", fontSize:12, fontWeight:700, cursor:"pointer" }}>
                      📞 Call
                    </button>
                    <a href={waLink} target="_blank" rel="noreferrer"
                      style={{ padding:"8px 6px", borderRadius:8, border:"none", background:"#25D366", color:"#fff", fontSize:12, fontWeight:700, cursor:"pointer", textAlign:"center", textDecoration:"none" }}>
                      💬 WA
                    </a>
                    <button onClick={() => setSelectedClient(client)}
                      style={{ padding:"8px 6px", borderRadius:8, border:"1.5px solid #DBEAFE", background:"#EFF6FF", color:"#1D4ED8", fontSize:12, fontWeight:700, cursor:"pointer" }}>
                      Open
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:20 }}>
            <span style={{ fontSize:13, color:"#6B7280" }}>{indexOfFirst+1}–{Math.min(indexOfLast,filtered.length)} of {filtered.length}</span>
            <div style={{ display:"flex", gap:5 }}>
              <button onClick={() => setPage(p => Math.max(1,p-1))} disabled={page===1}
                style={{ width:32, height:32, borderRadius:7, border:"1.5px solid #E5E7EB", background:"#fff", cursor:"pointer" }}>‹</button>
              {Array.from({length:totalPages},(_,i) => (
                <button key={i} onClick={() => setPage(i+1)}
                  style={{ width:32, height:32, borderRadius:7, border:"1.5px solid", borderColor:page===i+1?"#1D4ED8":"#E5E7EB", background:page===i+1?"#1D4ED8":"#fff", color:page===i+1?"#fff":"#374151", fontWeight:700, cursor:"pointer", fontSize:13 }}>
                  {i+1}
                </button>
              ))}
              <button onClick={() => setPage(p => Math.min(totalPages,p+1))} disabled={page===totalPages}
                style={{ width:32, height:32, borderRadius:7, border:"1.5px solid #E5E7EB", background:"#fff", cursor:"pointer" }}>›</button>
            </div>
          </div>
        )}
      </div>

      {selectedClient && (
        <ClientModal
          client={selectedClient}
          onClose={() => setSelectedClient(null)}
          onUpdated={() => { fetchClients(); setSelectedClient(null) }}
        />
      )}
    </DashboardLayout>
  )
}

// ── Modal styles ──────────────────────────────────────────────────────────────
const ms = {
  overlay:  { position:"fixed", inset:0, background:"rgba(15,23,42,0.65)", backdropFilter:"blur(4px)", zIndex:300, display:"flex", alignItems:"center", justifyContent:"center", padding:16 },
  box:      { background:"#fff", borderRadius:16, width:"100%", maxWidth:520, boxShadow:"0 24px 64px rgba(0,0,0,0.2)", overflow:"hidden", maxHeight:"92vh", display:"flex", flexDirection:"column" },
  head:     { display:"flex", alignItems:"center", justifyContent:"space-between", padding:"18px 22px", borderBottom:"1px solid #F1F5F9", background:"#FAFBFF", flexShrink:0 },
  closeBtn: { background:"none", border:"none", fontSize:20, cursor:"pointer", color:"#9CA3AF", padding:4 },
  body:     { padding:"18px 22px", overflowY:"auto", display:"flex", flexDirection:"column", gap:14 },
  foot:     { padding:"14px 22px", borderTop:"1px solid #F1F5F9", display:"flex", justifyContent:"flex-end", gap:10, flexShrink:0 },
  label:    { fontSize:11.5, fontWeight:700, color:"#374151", marginBottom:5, display:"block", textTransform:"uppercase", letterSpacing:"0.06em" },
  inp:      { width:"100%", padding:"9px 12px", borderRadius:8, border:"1.5px solid #E5E7EB", fontSize:13.5, color:"#111827", outline:"none", boxSizing:"border-box", fontFamily:"inherit" },
  textarea: { width:"100%", padding:"9px 12px", borderRadius:8, border:"1.5px solid #E5E7EB", fontSize:13.5, color:"#111827", outline:"none", boxSizing:"border-box", fontFamily:"inherit", resize:"vertical" },
  select:   { width:"100%", padding:"9px 28px 9px 12px", borderRadius:8, border:"1.5px solid #E5E7EB", fontSize:13.5, color:"#374151", outline:"none", background:"#fff", appearance:"none", boxSizing:"border-box", fontFamily:"inherit",
    backgroundImage:`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%236B7280' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`,
    backgroundRepeat:"no-repeat", backgroundPosition:"right 10px center" },
  row2:     { display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 },
  secTitle: { fontSize:11, fontWeight:800, color:"#94A3B8", textTransform:"uppercase", letterSpacing:"0.1em", marginBottom:10 },
  cancelB:  { padding:"9px 18px", borderRadius:8, border:"1.5px solid #E5E7EB", background:"#fff", color:"#374151", fontSize:13.5, fontWeight:600, cursor:"pointer", fontFamily:"inherit" },
  saveB:    { padding:"9px 20px", borderRadius:8, border:"none", background:"#1D4ED8", color:"#fff", fontSize:13.5, fontWeight:700, cursor:"pointer", fontFamily:"inherit" },
}