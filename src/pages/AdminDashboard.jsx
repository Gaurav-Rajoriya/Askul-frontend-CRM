import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import API from "../services/api"
import DashboardLayout from "../layout/DashboardLayout"
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts"

const COLORS = { blue:"#1D4ED8", green:"#10B981", amber:"#F59E0B", red:"#EF4444", violet:"#8B5CF6", slate:"#64748B" }

const STATUS_COLORS = {
  new:"#9CA3AF", contacted:"#F59E0B", interested:"#10B981", followup:"#3B82F6", closed:"#EF4444",
}

const Card = ({ children, style={} }) => (
  <div style={{ background:"#fff", borderRadius:12, border:"1px solid #E5E7EB", boxShadow:"0 1px 4px rgba(0,0,0,0.06)", overflow:"hidden", ...style }}>
    {children}
  </div>
)

const StatCard = ({ title, value, icon, bg, border, delta, deltaLabel }) => (
  <Card>
    <div style={{ padding:"clamp(14px,2vw,20px)" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
        <div>
          <div style={{ fontSize:11, fontWeight:600, color:"#6B7280", textTransform:"uppercase", letterSpacing:"0.06em" }}>{title}</div>
          <div style={{ fontSize:"clamp(22px,3vw,30px)", fontWeight:800, color:"#0F172A", marginTop:6, lineHeight:1 }}>
            {value ?? <span style={{ fontSize:18, color:"#D1D5DB" }}>—</span>}
          </div>
          {delta !== undefined && (
            <div style={{ display:"flex", alignItems:"center", gap:4, marginTop:8 }}>
              <span style={{ fontSize:11.5, fontWeight:700, color:delta>=0?"#10B981":"#EF4444" }}>
                {delta>=0?"↑":"↓"} {Math.abs(delta)}%
              </span>
              <span style={{ fontSize:11, color:"#94A3B8" }}>{deltaLabel}</span>
            </div>
          )}
        </div>
        <div style={{ width:42, height:42, borderRadius:10, background:bg, border:`1px solid ${border}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:19 }}>
          {icon}
        </div>
      </div>
    </div>
  </Card>
)

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background:"#0F172A", border:"1px solid #1E293B", borderRadius:8, padding:"9px 13px" }}>
      {label && <div style={{ fontSize:11, color:"#94A3B8", marginBottom:5 }}>{label}</div>}
      {payload.map((p,i) => <div key={i} style={{ fontSize:13, fontWeight:600, color:p.color||"#fff" }}>{p.name}: {p.value}</div>)}
    </div>
  )
}

const Skeleton = ({ h=200 }) => (
  <div style={{ height:h, borderRadius:8, background:"linear-gradient(90deg,#F1F5F9 25%,#E2E8F0 50%,#F1F5F9 75%)", backgroundSize:"200% 100%", animation:"shimmer 1.5s infinite" }} />
)

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [stats,   setStats]   = useState(null)
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState(null)

  const fetchStats = async () => {
    try {
      const res = await API.get("/dashboard/admin")
      setStats(res.data)
      setLastUpdated(new Date())
    } catch {}
    setLoading(false)
  }

  useEffect(() => {
    fetchStats()
    const iv = setInterval(fetchStats, 60000)
    return () => clearInterval(iv)
  }, [])

  const statusPieData = (stats?.statusBreakdown || []).map(d => ({
    name: d.status.charAt(0).toUpperCase() + d.status.slice(1),
    value: d.count, color: STATUS_COLORS[d.status],
  }))
  const totalStatusCount = statusPieData.reduce((a,b) => a+b.value, 0)
  const monthlyData   = stats?.clientsPerMonth  || []
  const salesPerfData = stats?.salesPerformance || []
  const callsData     = stats?.callsPerDay      || []
  const recentClients = stats?.recentClients    || []

  return (
    <DashboardLayout>
      <style>{`
        @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
        .dash-section{animation:fadeUp 0.35s ease both}
        @media(max-width:640px){
          .stat-row-1{grid-template-columns:repeat(2,1fr)!important}
          .stat-row-2{grid-template-columns:repeat(2,1fr)!important}
          .chart-row-1{grid-template-columns:1fr!important}
          .chart-row-2{grid-template-columns:1fr!important}
          .recent-table{font-size:12px!important}
        }
        @media(min-width:641px) and (max-width:900px){
          .stat-row-1{grid-template-columns:repeat(2,1fr)!important}
          .chart-row-1{grid-template-columns:1fr!important}
        }
      `}</style>

      <div style={{ fontFamily:"'DM Sans',sans-serif", color:"#111827" }}>

        {/* Header */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:20 }}>
          <div>
            <h1 style={{ fontSize:"clamp(20px,4vw,26px)", fontWeight:800, color:"#0F172A", margin:0 }}>Admin Dashboard</h1>
            <p style={{ fontSize:13, color:"#94A3B8", marginTop:3 }}>
              {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Loading..."}
            </p>
          </div>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={fetchStats} style={{ padding:"8px 14px", borderRadius:8, border:"1.5px solid #E5E7EB", background:"#fff", color:"#374151", fontSize:13, fontWeight:600, cursor:"pointer" }}>
              ↻
            </button>
            <button onClick={()=>navigate("/clients")} style={{ padding:"8px 16px", borderRadius:8, border:"none", background:COLORS.blue, color:"#fff", fontSize:13, fontWeight:600, cursor:"pointer" }}>
              Clients →
            </button>
          </div>
        </div>

        {/* Stats Row 1 */}
        <div className="dash-section stat-row-1" style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, marginBottom:14 }}>
          <StatCard title="Total Clients"  value={stats?.totalClients} icon="👥" bg="#EFF6FF" border="#DBEAFE" delta={stats?.clientsDelta}  deltaLabel="vs last month" />
          <StatCard title="Total Sales"    value={stats?.totalSales}   icon="🏆" bg="#D1FAE5" border="#A7F3D0" />
          <StatCard title="Total Calls"    value={stats?.totalCalls}   icon="📞" bg="#FEF3C7" border="#FDE68A" delta={stats?.callsDelta}    deltaLabel="vs last month" />
          <StatCard title="Follow-ups Due" value={stats?.followups}    icon="🔔" bg="#FEE2E2" border="#FECACA" />
        </div>

        {/* Stats Row 2 */}
        <div className="dash-section stat-row-2" style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12, marginBottom:20, animationDelay:"0.05s" }}>
          <StatCard title="Conversion Rate"  value={stats?.conversionRate!=null?`${stats.conversionRate}%`:undefined} icon="📈" bg="#EDE9FE" border="#DDD6FE" />
          <StatCard title="Avg Calls/Client" value={stats?.avgCallsPerClient} icon="📊" bg="#F1F5F9" border="#E2E8F0" />
          <StatCard title="New Clients"      value={stats?.newClients}         icon="🔥" bg="#FEF3C7" border="#FDE68A" />
        </div>

        {/* Charts Row 1 */}
        <div className="dash-section chart-row-1" style={{ display:"grid", gridTemplateColumns:"2fr 1fr", gap:14, marginBottom:14, animationDelay:"0.1s" }}>
          <Card>
            <div style={{ padding:"16px 18px 0" }}>
              <div style={{ fontSize:14, fontWeight:700, color:"#0F172A" }}>Client Growth</div>
              <div style={{ fontSize:12, color:"#94A3B8", marginTop:2 }}>New clients per month</div>
            </div>
            <div style={{ padding:"10px 18px 18px" }}>
              {loading ? <Skeleton h={200}/> : monthlyData.length===0 ? (
                <div style={{ height:200, display:"flex", alignItems:"center", justifyContent:"center", color:"#94A3B8", fontSize:13 }}>No data</div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={monthlyData}>
                    <defs>
                      <linearGradient id="blueGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor={COLORS.blue} stopOpacity={0.15} />
                        <stop offset="95%" stopColor={COLORS.blue} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize:11, fill:"#94A3B8" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize:11, fill:"#94A3B8" }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="count" name="Clients" stroke={COLORS.blue} strokeWidth={2.5} fill="url(#blueGrad)" dot={{ r:3, fill:COLORS.blue }} activeDot={{ r:5 }} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          <Card>
            <div style={{ padding:"16px 18px 0" }}>
              <div style={{ fontSize:14, fontWeight:700, color:"#0F172A" }}>Pipeline Status</div>
            </div>
            <div style={{ padding:"10px 18px 18px" }}>
              {loading ? <Skeleton h={200}/> : (
                <>
                  <ResponsiveContainer width="100%" height={140}>
                    <PieChart>
                      <Pie data={statusPieData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3} dataKey="value">
                        {statusPieData.map((entry,i) => <Cell key={i} fill={entry.color} stroke="none" />)}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ display:"flex", flexDirection:"column", gap:5, marginTop:4 }}>
                    {statusPieData.map((d,i) => (
                      <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                        <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                          <div style={{ width:7, height:7, borderRadius:"50%", background:d.color }} />
                          <span style={{ fontSize:12, color:"#374151" }}>{d.name}</span>
                        </div>
                        <div style={{ display:"flex", gap:7, alignItems:"center" }}>
                          <span style={{ fontSize:12, fontWeight:600, color:"#0F172A" }}>{d.value}</span>
                          <span style={{ fontSize:11, color:"#94A3B8", width:28, textAlign:"right" }}>
                            {totalStatusCount ? Math.round((d.value/totalStatusCount)*100) : 0}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </Card>
        </div>

        {/* Charts Row 2 */}
        <div className="dash-section chart-row-2" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:14, animationDelay:"0.15s" }}>
          <Card>
            <div style={{ padding:"16px 18px 0" }}>
              <div style={{ fontSize:14, fontWeight:700, color:"#0F172A" }}>Sales Performance</div>
              <div style={{ fontSize:12, color:"#94A3B8", marginTop:2 }}>Assigned vs Closed</div>
            </div>
            <div style={{ padding:"10px 18px 18px" }}>
              {loading ? <Skeleton /> : salesPerfData.length===0 ? (
                <div style={{ height:200, display:"flex", alignItems:"center", justifyContent:"center", color:"#94A3B8", fontSize:13 }}>No data</div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={salesPerfData} barGap={4}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize:11, fill:"#94A3B8" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize:11, fill:"#94A3B8" }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="clients" name="Assigned" fill="#BFDBFE" radius={[4,4,0,0]} />
                    <Bar dataKey="closed"  name="Closed"   fill={COLORS.blue} radius={[4,4,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          <Card>
            <div style={{ padding:"16px 18px 0" }}>
              <div style={{ fontSize:14, fontWeight:700, color:"#0F172A" }}>Daily Calls</div>
              <div style={{ fontSize:12, color:"#94A3B8", marginTop:2 }}>Last 14 days</div>
            </div>
            <div style={{ padding:"10px 18px 18px" }}>
              {loading ? <Skeleton /> : callsData.length===0 ? (
                <div style={{ height:200, display:"flex", alignItems:"center", justifyContent:"center", color:"#94A3B8", fontSize:13 }}>No data</div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart data={callsData}>
                    <defs>
                      <linearGradient id="greenGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor={COLORS.green} stopOpacity={0.15} />
                        <stop offset="95%" stopColor={COLORS.green} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize:11, fill:"#94A3B8" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize:11, fill:"#94A3B8" }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="calls" name="Calls" stroke={COLORS.green} strokeWidth={2.5} fill="url(#greenGrad)" dot={{ r:3, fill:COLORS.green }} activeDot={{ r:5 }} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>
        </div>

        {/* Recent Clients */}
        <div className="dash-section" style={{ animationDelay:"0.2s" }}>
          <Card>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"16px 18px 0" }}>
              <div style={{ fontSize:14, fontWeight:700, color:"#0F172A" }}>Recent Clients</div>
              <button onClick={()=>navigate("/clients")}
                style={{ padding:"5px 12px", borderRadius:7, border:"1.5px solid #DBEAFE", background:"#EFF6FF", color:COLORS.blue, fontSize:12, fontWeight:600, cursor:"pointer" }}>
                View all →
              </button>
            </div>
            <div style={{ padding:"10px 0 0", overflowX:"auto" }}>
              {loading ? (
                <div style={{ padding:"0 18px 18px", display:"flex", flexDirection:"column", gap:10 }}>
                  {[1,2,3].map(i => <Skeleton key={i} h={44} />)}
                </div>
              ) : recentClients.length===0 ? (
                <div style={{ textAlign:"center", padding:"40px 0", color:"#94A3B8", fontSize:13 }}>No recent clients</div>
              ) : (
                <table className="recent-table" style={{ width:"100%", borderCollapse:"collapse", minWidth:400 }}>
                  <thead>
                    <tr style={{ background:"#F8FAFC" }}>
                      {["Client","Assigned To","Status","Added"].map(h => (
                        <th key={h} style={{ padding:"10px 18px", textAlign:"left", fontSize:11, fontWeight:700, color:"#6B7280", textTransform:"uppercase", letterSpacing:"0.06em", borderBottom:"1px solid #E5E7EB" }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {recentClients.slice(0,6).map((c,i) => (
                      <tr key={i} style={{ cursor:"pointer" }}
                        onClick={()=>navigate(`/client/${c._id}`)}
                        onMouseEnter={e=>e.currentTarget.style.background="#FAFBFF"}
                        onMouseLeave={e=>e.currentTarget.style.background=""}>
                        <td style={{ padding:"11px 18px" }}>
                          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                            <div style={{ width:28, height:28, borderRadius:"50%", background:"linear-gradient(135deg,#DBEAFE,#EDE9FE)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:700, color:"#4338CA", flexShrink:0 }}>
                              {c.name?.charAt(0).toUpperCase()}
                            </div>
                            <span style={{ fontWeight:600, color:"#0F172A", fontSize:13.5 }}>{c.name}</span>
                          </div>
                        </td>
                        <td style={{ padding:"11px 18px", fontSize:13, color:"#6B7280" }}>
                          {c.assignedTo?.name || <span style={{ color:"#D1D5DB" }}>—</span>}
                        </td>
                        <td style={{ padding:"11px 18px" }}>
                          <span style={{ display:"inline-flex", alignItems:"center", gap:5, padding:"3px 9px", borderRadius:999, fontSize:11.5, fontWeight:600, color:"#374151", background:"#F3F4F6" }}>
                            <span style={{ width:6, height:6, borderRadius:"50%", background:STATUS_COLORS[c.status]||"#9CA3AF" }} />
                            {c.status||"new"}
                          </span>
                        </td>
                        <td style={{ padding:"11px 18px", fontSize:12.5, color:"#94A3B8" }}>
                          {c.createdAt ? new Date(c.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short"}) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  )
}