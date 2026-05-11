import { useEffect, useState, useContext } from "react"
import API from "../services/api"
import DashboardLayout from "../layout/DashboardLayout"
import { AuthContext } from "../context/AuthContext"

const fmt = (sec) => {
  if (!sec || sec === 0) return null
  const m = Math.floor(sec/60), s = sec%60
  return m > 0 ? `${m}m ${s}s` : `${s}s`
}

const CALL_STATUS_CFG = {
  connected:          { bg:"#D1FAE5", color:"#065F46", label:"Connected" },
  not_answered:       { bg:"#FEE2E2", color:"#991B1B", label:"Not Answered" },
  busy:               { bg:"#FEF3C7", color:"#B45309", label:"Busy" },
  callback_requested: { bg:"#EDE9FE", color:"#5B21B6", label:"Callback" },
}

const SkeletonRow = ({ cols }) => (
  <tr>
    {Array.from({length:cols}).map((_,i) => (
      <td key={i} style={{ padding:"14px 16px", borderBottom:"1px solid #F1F5F9" }}>
        <div style={{ height:14, borderRadius:6, background:"linear-gradient(90deg,#F1F5F9 25%,#E2E8F0 50%,#F1F5F9 75%)", backgroundSize:"200% 100%", animation:"shimmer 1.5s infinite", width:`${50+(i*17)%40}%` }} />
      </td>
    ))}
  </tr>
)

export default function CallHistory() {
  const { user }   = useContext(AuthContext)
  const isAdmin    = user?.role === "admin"

  const [calls,        setCalls]        = useState([])
  const [filtered,     setFiltered]     = useState([])
  const [salesList,    setSalesList]    = useState([])
  const [search,       setSearch]       = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [salesFilter,  setSalesFilter]  = useState("")
  const [page,         setPage]         = useState(1)
  const [loading,      setLoading]      = useState(true)
  const itemsPerPage = 15

  const fetchCalls = async () => {
    setLoading(true)
    try {
      if (isAdmin) {
        const res = await API.get("/calls")
        const sorted = (res.data||[]).sort((a,b) =>
          new Date(b.calledAt||b.createdAt) - new Date(a.calledAt||a.createdAt)
        )
        setCalls(sorted)
        setFiltered(sorted)
      } else {
        const res = await API.get("/calls/my")
        const sorted = (res.data||[]).sort((a,b) =>
          new Date(b.calledAt||b.createdAt) - new Date(a.calledAt||a.createdAt)
        )
        setCalls(sorted)
        setFiltered(sorted)
      }
    } catch {}
    setLoading(false)
  }

  const fetchSales = async () => {
    if (!isAdmin) return
    try {
      const res = await API.get("/users")
      setSalesList((res.data||[]).filter(u => u.role==="sales"))
    } catch {}
  }

  useEffect(() => { fetchCalls(); fetchSales() }, [])

  useEffect(() => {
    let data = calls
    if (search) {
      const s = search.toLowerCase()
      data = data.filter(c =>
        c.clientId?.name?.toLowerCase().includes(s) ||
        c.clientId?.phone?.includes(search) ||
        c.feedback?.toLowerCase().includes(s) ||
        c.salesId?.name?.toLowerCase().includes(s)
      )
    }
    if (statusFilter) data = data.filter(c => c.callStatus === statusFilter)
    if (salesFilter)  data = data.filter(c => c.salesId?._id === salesFilter)
    setFiltered(data)
    setPage(1)
  }, [search, statusFilter, salesFilter, calls])

  const indexOfLast  = page * itemsPerPage
  const indexOfFirst = indexOfLast - itemsPerPage
  const current      = filtered.slice(indexOfFirst, indexOfLast)
  const totalPages   = Math.ceil(filtered.length / itemsPerPage)

  // Stats
  const totalCalls     = calls.length
  const connectedCount = calls.filter(c => c.callStatus==="connected").length
  const missedCount    = calls.filter(c => c.callStatus==="not_answered"||c.callStatus==="busy").length
  const durCalls       = calls.filter(c => c.duration > 0)
  const avgDuration    = durCalls.length > 0
    ? Math.round(durCalls.reduce((a,b)=>a+b.duration,0) / durCalls.length) : 0

  const colCount = isAdmin ? 7 : 6

  const sel = {
    padding:"9px 28px 9px 12px", borderRadius:8, border:"1.5px solid #E5E7EB",
    fontSize:13.5, color:"#374151", outline:"none", background:"#fff", cursor:"pointer", appearance:"none",
    backgroundImage:`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%236B7280' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`,
    backgroundRepeat:"no-repeat", backgroundPosition:"right 10px center",
  }

  return (
    <DashboardLayout>
      <style>{`
        @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
        @media(max-width:640px){
          .ch-stats{grid-template-columns:repeat(2,1fr)!important}
          .ch-filters{flex-direction:column!important}
          .ch-filters>*{width:100%!important}
          .ch-table-wrap{overflow-x:auto!important}
        }
      `}</style>

      <div style={{ fontFamily:"'DM Sans',sans-serif", color:"#111827" }}>

        {/* Header */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:20, animation:"fadeUp 0.3s ease" }}>
          <div>
            <h1 style={{ fontSize:"clamp(20px,4vw,26px)", fontWeight:800, color:"#0F172A", margin:0 }}>
              📞 {isAdmin ? "All Calls" : "My Calls"}
            </h1>
            <p style={{ fontSize:13, color:"#6B7280", marginTop:3 }}>{totalCalls} calls total</p>
          </div>
          <button onClick={fetchCalls}
            style={{ padding:"8px 14px", borderRadius:8, border:"1.5px solid #E5E7EB", background:"#fff", color:"#374151", fontSize:13, fontWeight:600, cursor:"pointer" }}>
            ↻
          </button>
        </div>

        {/* Stats */}
        <div className="ch-stats" style={{ display:"grid", gridTemplateColumns:`repeat(${isAdmin?4:3},1fr)`, gap:12, marginBottom:20 }}>
          {[
            {label:"Total",      value:totalCalls,    color:"#3B82F6", icon:"📞"},
            {label:"Connected",  value:connectedCount, color:"#10B981", icon:"✅"},
            {label:"Missed",     value:missedCount,   color:"#EF4444", icon:"❌"},
            ...(isAdmin ? [{label:"Avg Duration", value:fmt(avgDuration)||"—", color:"#64748B", icon:"⏱"}] : []),
          ].map((s,i) => (
            <div key={i} style={{
              background:"#fff", borderRadius:10, border:"1px solid #E5E7EB",
              borderTop:`3px solid ${s.color}`, padding:"14px 16px",
            }}>
              <div style={{ fontSize:18, marginBottom:6 }}>{s.icon}</div>
              <div style={{ fontSize:"clamp(20px,3vw,26px)", fontWeight:800, color:s.color, lineHeight:1 }}>{s.value}</div>
              <div style={{ fontSize:11, color:"#6B7280", marginTop:4, fontWeight:600, textTransform:"uppercase", letterSpacing:"0.06em" }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="ch-filters" style={{ display:"flex", gap:10, marginBottom:18, flexWrap:"wrap" }}>
          <div style={{ position:"relative", flex:1, minWidth:180, maxWidth:280 }}>
            <span style={{ position:"absolute", left:10, top:"50%", transform:"translateY(-50%)", color:"#9CA3AF" }}>🔍</span>
            <input type="text" placeholder="Search client, notes..."
              value={search} onChange={e=>setSearch(e.target.value)}
              style={{ width:"100%", padding:"9px 12px 9px 32px", borderRadius:8, border:"1.5px solid #E5E7EB", fontSize:13.5, outline:"none", background:"#fff", boxSizing:"border-box" }}
              onFocus={e=>e.target.style.borderColor="#1D4ED8"}
              onBlur={e=>e.target.style.borderColor="#E5E7EB"} />
          </div>

          <select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)} style={sel}>
            <option value="">All Status</option>
            <option value="connected">✅ Connected</option>
            <option value="not_answered">📵 Not Answered</option>
            <option value="busy">🔴 Busy</option>
            <option value="callback_requested">🔁 Callback</option>
          </select>

          {isAdmin && (
            <select value={salesFilter} onChange={e=>setSalesFilter(e.target.value)} style={sel}>
              <option value="">All Sales</option>
              {salesList.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
            </select>
          )}

          {(search||statusFilter||salesFilter) && (
            <button onClick={()=>{setSearch("");setStatusFilter("");setSalesFilter("")}}
              style={{ padding:"9px 14px", borderRadius:8, border:"1.5px solid #E5E7EB", background:"#fff", color:"#6B7280", fontSize:13, cursor:"pointer" }}>
              ✕ Clear
            </button>
          )}

          <span style={{ marginLeft:"auto", display:"flex", alignItems:"center", fontSize:13, color:"#6B7280" }}>
            {filtered.length} results
          </span>
        </div>

        {/* Table */}
        <div className="ch-table-wrap" style={{ background:"#fff", borderRadius:12, border:"1px solid #E5E7EB", boxShadow:"0 1px 4px rgba(0,0,0,0.06)", overflow:"auto" }}>
          <table style={{ width:"100%", borderCollapse:"collapse", minWidth:500 }}>
            <thead>
              <tr style={{ background:"#F8FAFC" }}>
                <th style={th}>Client</th>
                <th style={th}>Date & Time</th>
                {isAdmin && <th style={th}>Sales</th>}
                <th style={th}>Status</th>
                <th style={th}>Duration</th>
                <th style={th}>Notes</th>
                <th style={th}>Next F/U</th>
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({length:6}).map((_,i) => <SkeletonRow key={i} cols={colCount} />)
                : current.length === 0
                  ? (
                    <tr>
                      <td colSpan={colCount} style={{ textAlign:"center", padding:48, color:"#9CA3AF" }}>
                        <div style={{ fontSize:32, marginBottom:8 }}>📭</div>
                        <div style={{ fontWeight:600 }}>Koi call nahi mili</div>
                      </td>
                    </tr>
                  )
                  : current.map((call, idx) => {
                    const cfg = CALL_STATUS_CFG[call.callStatus] || { bg:"#F3F4F6", color:"#6B7280", label:call.callStatus||"—" }
                    return (
                      <tr key={call._id}
                        onMouseEnter={e=>e.currentTarget.style.background="#FAFBFF"}
                        onMouseLeave={e=>e.currentTarget.style.background=""}>

                        <td style={td}>
                          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                            <div style={{
                              width:30, height:30, borderRadius:"50%", flexShrink:0,
                              background:"linear-gradient(135deg,#DBEAFE,#EDE9FE)",
                              display:"flex", alignItems:"center", justifyContent:"center",
                              fontSize:11, fontWeight:700, color:"#4338CA",
                            }}>{call.clientId?.name?.charAt(0)?.toUpperCase()||"?"}</div>
                            <div>
                              <div style={{ fontWeight:600, color:"#0F172A", fontSize:13.5 }}>
                                {call.clientId?.name || "—"}
                              </div>
                              <div style={{ fontSize:11.5, color:"#6B7280", fontFamily:"monospace" }}>
                                {call.clientId?.phone || ""}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td style={{ ...td, fontSize:12.5, color:"#6B7280" }}>
                          <div style={{ fontWeight:600, color:"#374151" }}>
                            {new Date(call.calledAt||call.createdAt).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})}
                          </div>
                          {new Date(call.calledAt||call.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}
                        </td>

                        {isAdmin && (
                          <td style={td}>
                            {call.salesId?.name ? (
                              <span style={{ padding:"2px 8px", borderRadius:5, background:"#EFF6FF", color:"#1D4ED8", fontSize:12, fontWeight:600 }}>
                                👤 {call.salesId.name}
                              </span>
                            ) : "—"}
                          </td>
                        )}

                        <td style={td}>
                          <span style={{ padding:"3px 9px", borderRadius:999, fontSize:11.5, fontWeight:600, background:cfg.bg, color:cfg.color }}>
                            {cfg.label}
                          </span>
                        </td>

                        <td style={td}>
                          {fmt(call.duration) ? (
                            <span style={{ fontWeight:600, color:"#059669", background:"#D1FAE5", padding:"2px 8px", borderRadius:5, fontSize:12.5 }}>
                              ⏱ {fmt(call.duration)}
                            </span>
                          ) : <span style={{ color:"#D1D5DB" }}>—</span>}
                        </td>

                        <td style={{ ...td, maxWidth:160 }}>
                          <span style={{ color:"#6B7280", fontSize:12.5, display:"-webkit-box", WebkitLineClamp:2, WebkitBoxOrient:"vertical", overflow:"hidden" }}>
                            {call.feedback || <span style={{ color:"#D1D5DB" }}>—</span>}
                          </span>
                        </td>

                        <td style={td}>
                          {call.nextFollowup ? (
                            <span style={{ fontSize:12, fontWeight:600, color:"#1D4ED8", background:"#EFF6FF", padding:"2px 8px", borderRadius:5 }}>
                              📅 {new Date(call.nextFollowup).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}
                            </span>
                          ) : <span style={{ color:"#D1D5DB" }}>—</span>}
                        </td>
                      </tr>
                    )
                  })
              }
            </tbody>
          </table>

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"14px 20px", borderTop:"1px solid #F1F5F9", background:"#FAFAFA" }}>
              <span style={{ fontSize:13, color:"#6B7280" }}>
                {indexOfFirst+1}–{Math.min(indexOfLast,filtered.length)} of {filtered.length}
              </span>
              <div style={{ display:"flex", gap:5 }}>
                <button onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1}
                  style={{ width:32, height:32, borderRadius:7, border:"1.5px solid #E5E7EB", background:"#fff", cursor:"pointer" }}>‹</button>
                {Array.from({length:Math.min(totalPages,7)},(_,i)=>{
                  const p = totalPages<=7 ? i+1 : page<=4 ? i+1 : page>=totalPages-3 ? totalPages-6+i : page-3+i
                  return (
                    <button key={p} onClick={()=>setPage(p)}
                      style={{ width:32, height:32, borderRadius:7, border:"1.5px solid", borderColor:page===p?"#1D4ED8":"#E5E7EB", background:page===p?"#1D4ED8":"#fff", color:page===p?"#fff":"#374151", fontWeight:600, cursor:"pointer", fontSize:13 }}>
                      {p}
                    </button>
                  )
                })}
                <button onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages}
                  style={{ width:32, height:32, borderRadius:7, border:"1.5px solid #E5E7EB", background:"#fff", cursor:"pointer" }}>›</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}

const th = { padding:"11px 16px", textAlign:"left", fontSize:11, fontWeight:700, color:"#6B7280", letterSpacing:"0.06em", textTransform:"uppercase", borderBottom:"1px solid #E5E7EB", background:"#F8FAFC" }
const td = { padding:"13px 16px", fontSize:13.5, color:"#374151", borderBottom:"1px solid #F1F5F9", verticalAlign:"middle" }