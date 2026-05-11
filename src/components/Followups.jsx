import { useEffect, useState, useRef } from "react"
import API from "../services/api"
import DashboardLayout from "../layout/DashboardLayout"

const STATUS_CONFIG = {
  new:        { label:"New",        color:"#6B7280", bg:"#F3F4F6", dot:"#9CA3AF" },
  contacted:  { label:"Contacted",  color:"#B45309", bg:"#FEF3C7", dot:"#F59E0B" },
  interested: { label:"Interested", color:"#065F46", bg:"#D1FAE5", dot:"#10B981" },
  followup:   { label:"Follow-up",  color:"#1E40AF", bg:"#DBEAFE", dot:"#3B82F6" },
  closed:     { label:"Closed",     color:"#991B1B", bg:"#FEE2E2", dot:"#EF4444" },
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

const fmt = sec => {
  if (!sec) return "0:00"
  return `${Math.floor(sec/60)}:${(sec%60).toString().padStart(2,"0")}`
}

// ── Call Log Modal ─────────────────────────────────────────────────────────
function CallLogModal({ client, elapsed, calledAt, onClose, onSaved }) {
  const [form, setForm] = useState({
    feedback:"", callStatus:"connected",
    clientStatus: client.status || "contacted", nextFollowup:"",
  })
  const [saving, setSaving] = useState(false)

  const save = async () => {
    setSaving(true)
    try {
      await API.post("/calls/add", {
        clientId:     client._id,
        duration:     elapsed,
        calledAt,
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
    } catch {}
    setSaving(false)
  }

  return (
    <div style={ms.overlay} onClick={e => e.target===e.currentTarget && onClose()}>
      <div style={ms.box}>
        <div style={ms.head}>
          <div>
            <div style={{ fontSize:15, fontWeight:800, color:"#0F172A" }}>📋 Log Call — {client.name}</div>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <div style={{ textAlign:"right" }}>
              <div style={{ fontSize:10, color:"#6B7280" }}>DURATION</div>
              <div style={{ fontSize:22, fontWeight:800, color:"#059669", fontFamily:"monospace" }}>{fmt(elapsed)}</div>
            </div>
            <button onClick={onClose} style={ms.closeBtn}>✕</button>
          </div>
        </div>
        <div style={ms.body}>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
            <div>
              <label style={ms.label}>Call Status</label>
              <select value={form.callStatus} onChange={e=>setForm({...form,callStatus:e.target.value})} style={ms.select}>
                <option value="connected">✅ Connected</option>
                <option value="not_answered">📵 Not Answered</option>
                <option value="busy">🔴 Busy</option>
                <option value="callback_requested">🔁 Callback</option>
              </select>
            </div>
            <div>
              <label style={ms.label}>Client Status</label>
              <select value={form.clientStatus} onChange={e=>setForm({...form,clientStatus:e.target.value})} style={ms.select}>
                {Object.entries(STATUS_CONFIG).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label style={ms.label}>Next Follow-up</label>
            <input type="date" value={form.nextFollowup}
              onChange={e=>setForm({...form,nextFollowup:e.target.value})}
              min={new Date().toISOString().slice(0,10)}
              style={{...ms.inp,colorScheme:"light"}} />
          </div>
          <div>
            <label style={ms.label}>Notes</label>
            <textarea value={form.feedback} onChange={e=>setForm({...form,feedback:e.target.value})}
              placeholder="Call notes..." style={ms.textarea} rows={3} />
          </div>
        </div>
        <div style={ms.foot}>
          <button onClick={onClose} style={ms.cancelB}>Skip</button>
          <button onClick={save} disabled={saving} style={{...ms.saveB,opacity:saving?0.7:1}}>
            {saving?"Saving...":"💾 Save"}
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Followup Card ─────────────────────────────────────────────────────────
function FollowupCard({ client, idx, isDone, onOpenModal }) {
  const [activeCall, setActiveCall] = useState(null)
  const [elapsed, setElapsed]       = useState(0)
  const [showLog, setShowLog]       = useState(false)
  const [calledAt, setCalledAt]     = useState(null)
  const intervalRef = useRef(null)

  const colors = [
    ["#DBEAFE","#4338CA"],["#D1FAE5","#065F46"],
    ["#FEF3C7","#92400E"],["#FCE7F3","#9D174D"],["#EDE9FE","#5B21B6"],
  ]
  const [bg, fg] = colors[idx % colors.length]
  const isOverdue = client.nextCallDate && new Date(client.nextCallDate) < new Date()
  const nextDate  = client.nextCallDate
    ? new Date(client.nextCallDate).toLocaleDateString("en-IN",{day:"numeric",month:"short"})
    : null

  useEffect(() => {
    if (activeCall) {
      intervalRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now()-activeCall.startTime)/1000))
      }, 1000)
    } else {
      clearInterval(intervalRef.current)
    }
    return () => clearInterval(intervalRef.current)
  }, [activeCall])

  const handleCall = () => {
    window.location.href = `tel:${client.phone}`
    const startTime = Date.now()
    setCalledAt(new Date(startTime).toISOString())
    setActiveCall({ startTime })
  }

  const handleEndCall = () => {
    clearInterval(intervalRef.current)
    setShowLog(true)
  }

  const waLink = `https://wa.me/${client.phone?.replace(/\D/g,"")}`

  return (
    <>
      <div style={{
        background:"#fff", borderRadius:12, padding:"14px 16px",
        border:`1px solid ${isDone?"#A7F3D0":isOverdue?"#FECACA":"#E5E7EB"}`,
        boxShadow:isDone?"none":isOverdue?"0 0 0 2px #FEE2E2":"0 1px 4px rgba(0,0,0,0.06)",
        opacity:isDone?0.6:1, transition:"all 0.2s",
        display:"flex", flexDirection:"column", gap:10,
      }}>
        {/* Top */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
          <div style={{ display:"flex", alignItems:"center", gap:9 }}>
            <div style={{
              width:36, height:36, borderRadius:"50%", flexShrink:0,
              background:`linear-gradient(135deg,${bg},${fg}22)`,
              border:`2px solid ${bg}`,
              display:"flex", alignItems:"center", justifyContent:"center",
              fontSize:13, fontWeight:700, color:fg,
            }}>{client.name?.charAt(0).toUpperCase()}</div>
            <div>
              <div style={{ fontWeight:700, color:"#0F172A", fontSize:14 }}>{client.name}</div>
              <div style={{ fontSize:12, color:"#6B7280", fontFamily:"monospace" }}>{client.phone}</div>
            </div>
          </div>
          {isDone
            ? <span style={{ fontSize:11.5, fontWeight:700, color:"#059669", background:"#D1FAE5", padding:"3px 9px", borderRadius:6 }}>✓ Done</span>
            : <StatusBadge status={client.status} />
          }
        </div>

        {/* Meta */}
        <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
          {client.category && (
            <span style={{ fontSize:11.5, color:"#4B5563", background:"#F3F4F6", padding:"2px 8px", borderRadius:5 }}>📁 {client.category}</span>
          )}
          {nextDate && (
            <span style={{ fontSize:11.5, fontWeight:600, color:isOverdue?"#DC2626":"#1D4ED8", background:isOverdue?"#FEE2E2":"#EFF6FF", padding:"2px 8px", borderRadius:5 }}>
              {isOverdue?"⚠ ":"📅 "}{nextDate}
            </span>
          )}
        </div>

        {/* Feedback */}
        {client.feedback && (
          <p style={{ margin:0, fontSize:12, color:"#6B7280", lineHeight:1.5, display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden" }}>
            "{client.feedback}"
          </p>
        )}

        {/* Active call timer */}
        {activeCall && (
          <div style={{ padding:"10px 14px", borderRadius:9, background:"linear-gradient(135deg,#F0FDF4,#DCFCE7)", border:"1.5px solid #86EFAC", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <div>
              <div style={{ fontSize:10, fontWeight:700, color:"#16A34A", textTransform:"uppercase" }}>● On Call</div>
              <div style={{ fontSize:26, fontWeight:800, color:"#15803D", fontFamily:"monospace" }}>{fmt(elapsed)}</div>
            </div>
            <button onClick={handleEndCall} style={{ padding:"8px 16px", borderRadius:8, border:"none", background:"#EF4444", color:"#fff", fontSize:13, fontWeight:700, cursor:"pointer" }}>
              🔴 End
            </button>
          </div>
        )}

        {/* Actions */}
        {!isDone && !activeCall && (
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:7 }}>
            <button onClick={handleCall} style={{
              padding:"9px 6px", borderRadius:8, border:"none",
              background:"linear-gradient(135deg,#16A34A,#15803D)",
              color:"#fff", fontSize:12.5, fontWeight:700, cursor:"pointer",
            }}>📞 Call</button>
            <a href={waLink} target="_blank" rel="noreferrer" style={{
              padding:"9px 6px", borderRadius:8, border:"none",
              background:"linear-gradient(135deg,#25D366,#128C7E)",
              color:"#fff", fontSize:12.5, fontWeight:700, cursor:"pointer",
              textAlign:"center", textDecoration:"none",
            }}>💬 WA</a>
            <button onClick={() => onOpenModal(client)} style={{
              padding:"9px 6px", borderRadius:8, border:"1.5px solid #DBEAFE",
              background:"#EFF6FF", color:"#1D4ED8", fontSize:12.5, fontWeight:700, cursor:"pointer",
            }}>Open</button>
          </div>
        )}
      </div>

      {showLog && (
        <CallLogModal
          client={client}
          elapsed={elapsed}
          calledAt={calledAt}
          onClose={() => { setShowLog(false); setActiveCall(null) }}
          onSaved={() => { setShowLog(false); setActiveCall(null) }}
        />
      )}
    </>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────
export default function Followups() {
  const [followups,      setFollowups]      = useState([])
  const [loading,        setLoading]        = useState(true)
  const [selectedClient, setSelectedClient] = useState(null)
  const [search,         setSearch]         = useState("")
  const [doneIds,        setDoneIds]        = useState(new Set())

  const fetchFollowups = async () => {
    setLoading(true)
    try {
      const res = await API.get("/followups/today")
      setFollowups(res.data)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetchFollowups() }, [])

  const filtered  = followups.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) || c.phone?.includes(search)
  )
  const pending   = filtered.filter(c => !doneIds.has(c._id))
  const completed = filtered.filter(c =>  doneIds.has(c._id))

  return (
    <DashboardLayout>
      <style>{`
        @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
        @media(max-width:640px){
          .fp-grid{grid-template-columns:1fr!important}
          .fp-stats{grid-template-columns:repeat(3,1fr)!important}
        }
        @media(min-width:641px) and (max-width:900px){
          .fp-grid{grid-template-columns:repeat(2,1fr)!important}
        }
      `}</style>

      <div style={{ fontFamily:"'DM Sans',sans-serif", color:"#111827" }}>

        {/* Header */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:20 }}>
          <div>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <h1 style={{ fontSize:"clamp(18px,4vw,24px)", fontWeight:800, color:"#0F172A", margin:0 }}>Today's Follow-ups</h1>
              {(followups.length - doneIds.size) > 0 && (
                <span style={{ padding:"3px 10px", borderRadius:999, background:"#FEF3C7", color:"#B45309", fontSize:12, fontWeight:700, border:"1px solid #FDE68A" }}>
                  🔔 {followups.length - doneIds.size}
                </span>
              )}
            </div>
            <p style={{ fontSize:12, color:"#6B7280", marginTop:3 }}>
              {new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"})}
            </p>
          </div>
          <button onClick={fetchFollowups}
            style={{ padding:"8px 14px", borderRadius:8, border:"1.5px solid #E5E7EB", background:"#fff", color:"#374151", fontSize:13, fontWeight:600, cursor:"pointer" }}>
            ↻
          </button>
        </div>

        {/* Stats */}
        <div className="fp-stats" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:20 }}>
          {[
            {label:"Total Today", value:followups.length,                icon:"📋", bg:"#EFF6FF", color:"#1D4ED8"},
            {label:"Pending",     value:followups.length-doneIds.size,   icon:"⏳", bg:"#FEF3C7", color:"#B45309"},
            {label:"Completed",   value:doneIds.size,                    icon:"✅", bg:"#D1FAE5", color:"#065F46"},
          ].map(s => (
            <div key={s.label} style={{ background:s.bg, borderRadius:10, padding:"14px 16px", display:"flex", alignItems:"center", gap:12 }}>
              <div style={{ fontSize:20 }}>{s.icon}</div>
              <div>
                <div style={{ fontSize:"clamp(20px,4vw,26px)", fontWeight:800, color:s.color }}>{s.value}</div>
                <div style={{ fontSize:11, color:"#6B7280", fontWeight:500 }}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Search */}
        <div style={{ position:"relative", maxWidth:300, marginBottom:16 }}>
          <span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:"#9CA3AF" }}>🔍</span>
          <input type="text" placeholder="Search client..." value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ width:"100%", padding:"9px 12px 9px 32px", borderRadius:8, border:"1.5px solid #E5E7EB", fontSize:13.5, outline:"none", background:"#fff", boxSizing:"border-box" }} />
        </div>

        {/* Content */}
        {loading ? (
          <div className="fp-grid" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14 }}>
            {[1,2,3,4,5,6].map(i => (
              <div key={i} style={{ height:200, borderRadius:12, background:"linear-gradient(90deg,#F1F5F9 25%,#E2E8F0 50%,#F1F5F9 75%)", backgroundSize:"200% 100%", animation:"shimmer 1.5s infinite" }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign:"center", padding:"60px 0", color:"#94A3B8" }}>
            <div style={{ fontSize:42, marginBottom:10 }}>🎉</div>
            <div style={{ fontSize:15, fontWeight:700, color:"#0F172A" }}>Koi follow-up nahi aaj!</div>
            <div style={{ fontSize:13, marginTop:4 }}>All caught up!</div>
          </div>
        ) : (
          <>
            {pending.length > 0 && (
              <div style={{ marginBottom:24 }}>
                <div style={{ fontSize:11, fontWeight:700, color:"#94A3B8", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:12 }}>
                  Pending — {pending.length}
                </div>
                <div className="fp-grid" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14 }}>
                  {pending.map((c, idx) => (
                    <FollowupCard key={c._id} client={c} idx={idx} isDone={false}
                      onOpenModal={cl => { setSelectedClient(cl) }} />
                  ))}
                </div>
              </div>
            )}
            {completed.length > 0 && (
              <div>
                <div style={{ fontSize:11, fontWeight:700, color:"#94A3B8", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:12 }}>
                  Completed — {completed.length}
                </div>
                <div className="fp-grid" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14 }}>
                  {completed.map((c, idx) => (
                    <FollowupCard key={c._id} client={c} idx={idx} isDone={true}
                      onOpenModal={cl => setSelectedClient(cl)} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  )
}

const ms = {
  overlay:  { position:"fixed", inset:0, background:"rgba(15,23,42,0.65)", backdropFilter:"blur(4px)", zIndex:300, display:"flex", alignItems:"center", justifyContent:"center", padding:16 },
  box:      { background:"#fff", borderRadius:16, width:"100%", maxWidth:480, boxShadow:"0 24px 64px rgba(0,0,0,0.2)", overflow:"hidden", maxHeight:"90vh", display:"flex", flexDirection:"column" },
  head:     { display:"flex", alignItems:"center", justifyContent:"space-between", padding:"16px 20px", borderBottom:"1px solid #F1F5F9", background:"#FAFBFF", flexShrink:0 },
  closeBtn: { background:"none", border:"none", fontSize:20, cursor:"pointer", color:"#9CA3AF", padding:4 },
  body:     { padding:"18px 20px", overflowY:"auto", display:"flex", flexDirection:"column", gap:14 },
  foot:     { padding:"14px 20px", borderTop:"1px solid #F1F5F9", display:"flex", justifyContent:"flex-end", gap:10, flexShrink:0 },
  label:    { fontSize:11.5, fontWeight:700, color:"#374151", marginBottom:5, display:"block", textTransform:"uppercase", letterSpacing:"0.06em" },
  inp:      { width:"100%", padding:"9px 12px", borderRadius:8, border:"1.5px solid #E5E7EB", fontSize:13.5, outline:"none", boxSizing:"border-box", fontFamily:"inherit" },
  textarea: { width:"100%", padding:"9px 12px", borderRadius:8, border:"1.5px solid #E5E7EB", fontSize:13.5, outline:"none", boxSizing:"border-box", fontFamily:"inherit", resize:"vertical" },
  select:   { width:"100%", padding:"9px 28px 9px 12px", borderRadius:8, border:"1.5px solid #E5E7EB", fontSize:13.5, color:"#374151", outline:"none", background:"#fff", appearance:"none", boxSizing:"border-box", fontFamily:"inherit",
    backgroundImage:`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%236B7280' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`,
    backgroundRepeat:"no-repeat", backgroundPosition:"right 10px center" },
  cancelB:  { padding:"9px 18px", borderRadius:8, border:"1.5px solid #E5E7EB", background:"#fff", color:"#374151", fontSize:13.5, fontWeight:600, cursor:"pointer", fontFamily:"inherit" },
  saveB:    { padding:"9px 20px", borderRadius:8, border:"none", background:"#1D4ED8", color:"#fff", fontSize:13.5, fontWeight:700, cursor:"pointer", fontFamily:"inherit" },
}