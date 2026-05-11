import { useEffect, useState, useRef } from "react"
import { useParams, useNavigate } from "react-router-dom"
import API from "../services/api"
import DashboardLayout from "../layout/DashboardLayout"

const STATUS_CONFIG = {
  new:        { label:"New",        color:"#6B7280", bg:"#F3F4F6" },
  contacted:  { label:"Contacted",  color:"#B45309", bg:"#FEF3C7" },
  interested: { label:"Interested", color:"#065F46", bg:"#D1FAE5" },
  followup:   { label:"Follow-up",  color:"#1E40AF", bg:"#DBEAFE" },
  closed:     { label:"Closed",     color:"#991B1B", bg:"#FEE2E2" },
}

const fmt = sec => {
  if (!sec) return "—"
  const m = Math.floor(sec/60), s = sec%60
  return m > 0 ? `${m}m ${s}s` : `${s}s`
}

const fmtTimer = sec => {
  if (!sec) return "0:00"
  return `${Math.floor(sec/60)}:${(sec%60).toString().padStart(2,"0")}`
}

export default function ClientDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [client, setClient] = useState(null)
  const [calls,  setCalls]  = useState([])
  const [loading, setLoading] = useState(true)

  // Call timer
  const [activeCall,  setActiveCall]  = useState(null)
  const [elapsed,     setElapsed]     = useState(0)
  const [calledAt,    setCalledAt]    = useState(null)
  const [showLogForm, setShowLogForm] = useState(false)
  const [logForm,     setLogForm]     = useState({ feedback:"", callStatus:"connected", clientStatus:"contacted", nextFollowup:"" })
  const [saving,      setSaving]      = useState(false)
  const [saveMsg,     setSaveMsg]     = useState("")
  const intervalRef = useRef(null)

  const fetchData = async () => {
    setLoading(true)
    try {
      const [cRes, hRes] = await Promise.all([
        API.get(`/clients/${id}`),
        API.get(`/calls/client/${id}`),
      ])
      setClient(cRes.data)
      setCalls(hRes.data)
      setLogForm(f => ({...f, clientStatus: cRes.data.status || "contacted"}))
    } catch {}
    setLoading(false)
  }

  useEffect(() => { fetchData() }, [id])

  // Timer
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

  const handleStartCall = () => {
    window.location.href = `tel:${client.phone}`
    const startTime = Date.now()
    setCalledAt(new Date(startTime).toISOString())
    setActiveCall({ startTime })
  }

  const handleEndCall = () => {
    clearInterval(intervalRef.current)
    setShowLogForm(true)
  }

  const handleSaveLog = async () => {
    setSaving(true)
    try {
      await API.post("/calls/add", {
        clientId:     id,
        duration:     elapsed,
        calledAt,
        feedback:     logForm.feedback,
        callStatus:   logForm.callStatus,
        clientStatus: logForm.clientStatus,
        nextFollowup: logForm.nextFollowup || undefined,
      })
      await API.put(`/clients/status/${id}`, {
        status:      logForm.clientStatus,
        feedback:    logForm.feedback,
        nextCallDate: logForm.nextFollowup || undefined,
      })
      setSaveMsg("✅ Call logged!")
      setActiveCall(null)
      setShowLogForm(false)
      setElapsed(0)
      setTimeout(() => setSaveMsg(""), 2000)
      fetchData()
    } catch {}
    setSaving(false)
  }

  if (loading) return (
    <DashboardLayout>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"center", padding:60, color:"#6B7280" }}>
        Loading...
      </div>
    </DashboardLayout>
  )

  if (!client) return (
    <DashboardLayout>
      <div style={{ padding:40, color:"#EF4444" }}>Client not found</div>
    </DashboardLayout>
  )

  const cfg    = STATUS_CONFIG[client.status] || STATUS_CONFIG.new
  const waLink = `https://wa.me/${client.phone?.replace(/\D/g,"")}`

  return (
    <DashboardLayout>
      <style>{`
        @media(max-width:640px){
          .cd-top{flex-direction:column!important}
          .cd-info{grid-template-columns:repeat(2,1fr)!important}
          .cd-btns{flex-direction:column!important}
          .cd-table{font-size:12px!important}
          .cd-table th,.cd-table td{padding:9px 10px!important}
        }
      `}</style>

      <div style={{ fontFamily:"'DM Sans',sans-serif", color:"#111827" }}>

        {/* Back */}
        <button onClick={() => navigate(-1)}
          style={{ display:"inline-flex", alignItems:"center", gap:6, background:"none", border:"none", color:"#6B7280", fontSize:13.5, fontWeight:500, cursor:"pointer", padding:"0 0 16px 0" }}>
          ← Back
        </button>

        {/* Top Card */}
        <div className="cd-top" style={{
          background:"#fff", borderRadius:14, border:"1px solid #E5E7EB",
          padding:"clamp(16px,3vw,24px)", marginBottom:20,
          display:"flex", justifyContent:"space-between", alignItems:"flex-start",
          gap:16, boxShadow:"0 2px 8px rgba(0,0,0,0.06)",
        }}>
          <div style={{ flex:1 }}>
            <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:6 }}>
              <div style={{
                width:46, height:46, borderRadius:"50%", flexShrink:0,
                background:"linear-gradient(135deg,#DBEAFE,#EDE9FE)",
                display:"flex", alignItems:"center", justifyContent:"center",
                fontSize:18, fontWeight:800, color:"#4338CA",
              }}>{client.name?.charAt(0).toUpperCase()}</div>
              <div>
                <h1 style={{ margin:0, fontSize:"clamp(18px,3vw,22px)", fontWeight:800, color:"#0F172A" }}>{client.name}</h1>
                <div style={{ fontSize:14, color:"#6B7280", fontFamily:"monospace" }}>📞 {client.phone}</div>
              </div>
            </div>

            <div className="cd-info" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginTop:14 }}>
              {[
                {label:"Status",    value:<span style={{ color:cfg.color, fontWeight:700 }}>{client.status?.toUpperCase()}</span>},
                {label:"Category",  value:client.category || "—"},
                {label:"Assigned",  value:client.assignedTo?.name || "—"},
                {label:"Next Call", value:client.nextCallDate ? new Date(client.nextCallDate).toLocaleDateString("en-IN") : "—"},
                {label:"Total Calls",value:calls.length},
                {label:"Feedback",  value:client.feedback || "—"},
              ].map(({label,value},i) => (
                <div key={i} style={{ background:"#F8FAFC", borderRadius:8, padding:"10px 14px" }}>
                  <div style={{ fontSize:10, color:"#9CA3AF", fontWeight:700, textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:3 }}>{label}</div>
                  <div style={{ fontSize:13, color:"#111827", fontWeight:600 }}>{value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Call actions */}
          <div style={{ display:"flex", flexDirection:"column", gap:10, minWidth:160, alignItems:"flex-end" }}>
            {saveMsg && (
              <div style={{ fontSize:13, fontWeight:600, color:"#16A34A" }}>{saveMsg}</div>
            )}

            {!activeCall && !showLogForm && (
              <>
                <button onClick={handleStartCall} style={{
                  width:"100%", padding:"11px 20px", borderRadius:9, border:"none",
                  background:"linear-gradient(135deg,#16A34A,#15803D)",
                  color:"#fff", fontSize:14, fontWeight:800, cursor:"pointer",
                  boxShadow:"0 4px 12px rgba(22,163,74,0.3)",
                  display:"flex", alignItems:"center", justifyContent:"center", gap:6,
                }}>📞 Call Now</button>
                <a href={waLink} target="_blank" rel="noreferrer" style={{
                  width:"100%", padding:"11px 20px", borderRadius:9, border:"none",
                  background:"linear-gradient(135deg,#25D366,#128C7E)",
                  color:"#fff", fontSize:14, fontWeight:800, cursor:"pointer",
                  textAlign:"center", textDecoration:"none",
                  boxShadow:"0 4px 12px rgba(37,211,102,0.3)",
                  display:"flex", alignItems:"center", justifyContent:"center", gap:6,
                }}>💬 WhatsApp</a>
                <button onClick={() => navigate(`/edit-client/${id}`)} style={{
                  width:"100%", padding:"9px 20px", borderRadius:9, border:"1.5px solid #DBEAFE",
                  background:"#EFF6FF", color:"#1D4ED8", fontSize:13, fontWeight:700, cursor:"pointer",
                }}>✏️ Edit</button>
              </>
            )}

            {activeCall && !showLogForm && (
              <div style={{
                padding:"14px 16px", borderRadius:12,
                background:"linear-gradient(135deg,#F0FDF4,#DCFCE7)",
                border:"2px solid #86EFAC", textAlign:"center", minWidth:160,
              }}>
                <div style={{ fontSize:10, fontWeight:700, color:"#16A34A", textTransform:"uppercase", letterSpacing:"0.08em" }}>● On Call</div>
                <div style={{ fontSize:34, fontWeight:800, color:"#15803D", fontFamily:"monospace" }}>{fmtTimer(elapsed)}</div>
                <button onClick={handleEndCall} style={{
                  width:"100%", marginTop:10, padding:"9px", borderRadius:8, border:"none",
                  background:"#EF4444", color:"#fff", fontSize:13, fontWeight:800, cursor:"pointer",
                }}>🔴 End Call</button>
              </div>
            )}
          </div>
        </div>

        {/* Log Form (after ending call) */}
        {showLogForm && (
          <div style={{
            background:"#fff", borderRadius:14, border:"1.5px solid #86EFAC",
            padding:"20px 24px", marginBottom:20,
            boxShadow:"0 2px 8px rgba(0,0,0,0.06)",
          }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
              <div>
                <div style={{ fontSize:15, fontWeight:800, color:"#0F172A" }}>📋 Log This Call</div>
                <div style={{ fontSize:13, color:"#6B7280", marginTop:2 }}>
                  Duration: <b style={{ color:"#059669", fontFamily:"monospace" }}>{fmtTimer(elapsed)}</b>
                </div>
              </div>
            </div>

            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))", gap:12, marginBottom:12 }}>
              <div>
                <label style={ls.label}>Call Status</label>
                <select value={logForm.callStatus} onChange={e=>setLogForm({...logForm,callStatus:e.target.value})} style={ls.select}>
                  <option value="connected">✅ Connected</option>
                  <option value="not_answered">📵 Not Answered</option>
                  <option value="busy">🔴 Busy</option>
                  <option value="callback_requested">🔁 Callback</option>
                </select>
              </div>
              <div>
                <label style={ls.label}>Client Status</label>
                <select value={logForm.clientStatus} onChange={e=>setLogForm({...logForm,clientStatus:e.target.value})} style={ls.select}>
                  {Object.entries(STATUS_CONFIG).map(([k,v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </div>
              <div>
                <label style={ls.label}>Next Follow-up</label>
                <input type="date" value={logForm.nextFollowup}
                  onChange={e=>setLogForm({...logForm,nextFollowup:e.target.value})}
                  min={new Date().toISOString().slice(0,10)}
                  style={{...ls.inp,colorScheme:"light"}} />
              </div>
            </div>
            <div style={{ marginBottom:12 }}>
              <label style={ls.label}>Notes</label>
              <textarea value={logForm.feedback}
                onChange={e=>setLogForm({...logForm,feedback:e.target.value})}
                placeholder="Call mein kya hua..."
                style={ls.textarea} rows={3} />
            </div>
            <div style={{ display:"flex", gap:10, justifyContent:"flex-end" }}>
              <button onClick={() => { setShowLogForm(false); setActiveCall(null); setElapsed(0) }}
                style={ls.cancelB}>Skip</button>
              <button onClick={handleSaveLog} disabled={saving}
                style={{...ls.saveB, opacity:saving?0.7:1}}>
                {saving?"Saving...":"💾 Save Log"}
              </button>
            </div>
          </div>
        )}

        {/* Call History */}
        <div style={{ fontSize:16, fontWeight:700, color:"#0F172A", marginBottom:14 }}>
          📋 Call History ({calls.length})
        </div>
        <div style={{ background:"#fff", borderRadius:14, border:"1px solid #E5E7EB", overflow:"auto", boxShadow:"0 2px 8px rgba(0,0,0,0.06)" }}>
          {calls.length === 0 ? (
            <div style={{ textAlign:"center", padding:48, color:"#9CA3AF" }}>
              <div style={{ fontSize:32, marginBottom:8 }}>📭</div>
              <div style={{ fontWeight:600 }}>No calls yet</div>
            </div>
          ) : (
            <table className="cd-table" style={{ width:"100%", borderCollapse:"collapse", minWidth:500 }}>
              <thead>
                <tr style={{ background:"#F8FAFC" }}>
                  {["Date & Time","Call Status","Duration","Client Status","Notes"].map(h => (
                    <th key={h} style={ts.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...calls].sort((a,b) => new Date(b.calledAt||b.createdAt)-new Date(a.calledAt||a.createdAt)).map((call,i) => (
                  <tr key={call._id}
                    onMouseEnter={e=>e.currentTarget.style.background="#FAFBFF"}
                    onMouseLeave={e=>e.currentTarget.style.background=""}>
                    <td style={ts.td}>
                      <div style={{ fontWeight:600, fontSize:13 }}>
                        {new Date(call.calledAt||call.createdAt).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})}
                      </div>
                      <div style={{ fontSize:11, color:"#94A3B8" }}>
                        {new Date(call.calledAt||call.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}
                      </div>
                    </td>
                    <td style={ts.td}>
                      <span style={{
                        padding:"3px 9px", borderRadius:999, fontSize:11.5, fontWeight:600,
                        background:call.callStatus==="connected"?"#D1FAE5":"#FEE2E2",
                        color:call.callStatus==="connected"?"#065F46":"#991B1B",
                      }}>{call.callStatus || "—"}</span>
                    </td>
                    <td style={ts.td}>
                      {call.duration > 0 ? (
                        <span style={{ fontWeight:600, color:"#059669", background:"#D1FAE5", padding:"2px 8px", borderRadius:5, fontSize:12.5 }}>
                          ⏱ {fmt(call.duration)}
                        </span>
                      ) : "—"}
                    </td>
                    <td style={ts.td}>
                      {call.clientStatus && (
                        <span style={{
                          padding:"2px 8px", borderRadius:5, fontSize:11.5, fontWeight:600,
                          background:STATUS_CONFIG[call.clientStatus]?.bg||"#F3F4F6",
                          color:STATUS_CONFIG[call.clientStatus]?.color||"#374151",
                        }}>{STATUS_CONFIG[call.clientStatus]?.label||call.clientStatus}</span>
                      )}
                    </td>
                    <td style={{...ts.td, maxWidth:200, color:"#6B7280", fontSize:13}}>
                      {call.feedback || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}

const ls = {
  label:   { fontSize:11.5, fontWeight:700, color:"#374151", marginBottom:5, display:"block", textTransform:"uppercase", letterSpacing:"0.06em" },
  inp:     { width:"100%", padding:"9px 12px", borderRadius:8, border:"1.5px solid #E5E7EB", fontSize:13.5, outline:"none", boxSizing:"border-box", fontFamily:"inherit" },
  textarea:{ width:"100%", padding:"9px 12px", borderRadius:8, border:"1.5px solid #E5E7EB", fontSize:13.5, outline:"none", boxSizing:"border-box", fontFamily:"inherit", resize:"vertical" },
  select:  { width:"100%", padding:"9px 28px 9px 12px", borderRadius:8, border:"1.5px solid #E5E7EB", fontSize:13.5, color:"#374151", outline:"none", background:"#fff", appearance:"none", boxSizing:"border-box", fontFamily:"inherit",
    backgroundImage:`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%236B7280' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`,
    backgroundRepeat:"no-repeat", backgroundPosition:"right 10px center" },
  cancelB: { padding:"9px 18px", borderRadius:8, border:"1.5px solid #E5E7EB", background:"#fff", color:"#374151", fontSize:13.5, fontWeight:600, cursor:"pointer" },
  saveB:   { padding:"9px 20px", borderRadius:8, border:"none", background:"#1D4ED8", color:"#fff", fontSize:13.5, fontWeight:700, cursor:"pointer" },
}
const ts = {
  th: { padding:"11px 16px", textAlign:"left", fontSize:11, fontWeight:700, color:"#6B7280", textTransform:"uppercase", letterSpacing:"0.06em", borderBottom:"1px solid #E5E7EB" },
  td: { padding:"12px 16px", fontSize:13.5, color:"#374151", borderBottom:"1px solid #F1F5F9", verticalAlign:"middle" },
}