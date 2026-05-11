import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import API from "../services/api"
import DashboardLayout from "../layout/DashboardLayout"
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Cell,
  RadialBarChart, RadialBar,
} from "recharts"

const C = {
  blue:   "#1D4ED8",
  green:  "#10B981",
  amber:  "#F59E0B",
  red:    "#EF4444",
  violet: "#8B5CF6",
  slate:  "#64748B",
}

const STATUS_COLORS = {
  new:        "#9CA3AF",
  contacted:  "#F59E0B",
  interested: "#10B981",
  followup:   "#3B82F6",
  closed:     "#EF4444",
}

const Card = ({ children, style = {} }) => (
  <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB", boxShadow: "0 1px 4px rgba(0,0,0,0.06)", overflow: "hidden", ...style }}>
    {children}
  </div>
)

const CardHeader = ({ title, subtitle, action }) => (
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "16px 18px 0", gap: 8, flexWrap: "wrap" }}>
    <div>
      <div style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>{title}</div>
      {subtitle && <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 2 }}>{subtitle}</div>}
    </div>
    {action}
  </div>
)

const StatCard = ({ title, value, icon, bg, border, delta, deltaLabel, onClick }) => (
  <Card style={{ cursor: onClick ? "pointer" : "default" }}>
    <div style={{ padding: "16px 18px" }} onClick={onClick}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: "#6B7280", textTransform: "uppercase", letterSpacing: "0.07em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{title}</div>
          <div style={{ fontSize: "clamp(22px,4vw,32px)", fontWeight: 800, color: "#0F172A", marginTop: 6, lineHeight: 1 }}>
            {value ?? <span style={{ fontSize: 18, color: "#D1D5DB" }}>—</span>}
          </div>
          {delta !== undefined && (
            <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 6 }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: delta >= 0 ? "#10B981" : "#EF4444" }}>
                {delta >= 0 ? "↑" : "↓"} {Math.abs(delta)}%
              </span>
              <span style={{ fontSize: 10.5, color: "#94A3B8" }}>{deltaLabel}</span>
            </div>
          )}
        </div>
        <div style={{ width: 42, height: 42, borderRadius: 10, background: bg, border: `1.5px solid ${border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0, marginLeft: 8 }}>
          {icon}
        </div>
      </div>
    </div>
  </Card>
)

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background: "#0F172A", border: "1px solid #1E293B", borderRadius: 8, padding: "8px 12px" }}>
      {label && <div style={{ fontSize: 11, color: "#94A3B8", marginBottom: 4 }}>{label}</div>}
      {payload.map((p, i) => (
        <div key={i} style={{ fontSize: 13, fontWeight: 600, color: p.color || "#fff" }}>
          {p.name}: {p.value}
        </div>
      ))}
    </div>
  )
}

const Skeleton = ({ h = 200 }) => (
  <div style={{ height: h, borderRadius: 8, background: "linear-gradient(90deg,#F1F5F9 25%,#E2E8F0 50%,#F1F5F9 75%)", backgroundSize: "200% 100%", animation: "shimmer 1.5s infinite" }} />
)

function SalesDashboard() {
  const navigate = useNavigate()
  const [stats, setStats]           = useState(null)
  const [loading, setLoading]       = useState(true)
  const [lastUpdated, setLastUpdated] = useState(null)

  const fetchStats = async () => {
    try {
      const res = await API.get("/dashboard/sales")
      setStats(res.data)
      setLastUpdated(new Date())
    } catch (err) {
      console.error(err)
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchStats()
    const iv = setInterval(fetchStats, 60000)
    return () => clearInterval(iv)
  }, [])

  const statusPieData = stats?.statusBreakdown?.map(d => ({
    name: d.status.charAt(0).toUpperCase() + d.status.slice(1),
    value: d.count,
    color: STATUS_COLORS[d.status] || "#9CA3AF",
  })) || []

  const totalStatus  = statusPieData.reduce((a, b) => a + b.value, 0)
  const conversionVal = stats?.conversionRate ?? 0
  const callsData    = stats?.callsPerDay      || []
  const monthlyData  = stats?.clientsPerMonth  || []
  const recentCalls  = stats?.recentCalls      || []
  const upcomingFups = stats?.upcomingFollowups || []

  return (
    <DashboardLayout>
      <style>{`
        @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        .s-sec{animation:fadeUp 0.3s ease both}
        @media(max-width:640px){
          .stat-grid-4{grid-template-columns:1fr 1fr !important}
          .stat-grid-3{grid-template-columns:1fr 1fr !important}
          .chart-2col{grid-template-columns:1fr !important}
          .chart-2col-rev{grid-template-columns:1fr !important}
          .bottom-2col{grid-template-columns:1fr !important}
          .dash-actions{flex-wrap:wrap !important}
        }
        @media(max-width:400px){
          .stat-grid-4{grid-template-columns:1fr !important}
          .stat-grid-3{grid-template-columns:1fr !important}
        }
      `}</style>

      <div style={{ fontFamily: "'DM Sans','Segoe UI',sans-serif", color: "#111827" }}>

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, gap: 12, flexWrap: "wrap" }}>
          <div>
            <h1 style={{ fontSize: "clamp(20px,4vw,26px)", fontWeight: 800, color: "#0F172A", margin: 0 }}>My Dashboard</h1>
            <p style={{ fontSize: 12.5, color: "#94A3B8", marginTop: 4 }}>
              {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()}` : "Loading..."}
            </p>
          </div>
          <div className="dash-actions" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button onClick={fetchStats} style={{ padding: "8px 14px", borderRadius: 8, border: "1.5px solid #E5E7EB", background: "#fff", color: "#374151", fontSize: 13, fontWeight: 600, cursor: "pointer", touchAction: "manipulation" }}>
              ↻ Refresh
            </button>
            <button onClick={() => navigate("/my-clients")} style={{ padding: "8px 16px", borderRadius: 8, border: "none", background: C.blue, color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer", touchAction: "manipulation" }}>
              My Clients →
            </button>
            {(stats?.todayFollowups ?? 0) > 0 && (
              <button onClick={() => navigate("/followups")} style={{ padding: "8px 14px", borderRadius: 8, border: "none", background: "#F59E0B", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 5, touchAction: "manipulation" }}>
                🔔 {stats.todayFollowups} Today
              </button>
            )}
          </div>
        </div>

        {/* Stats row 1 */}
        <div className="stat-grid-4 s-sec" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 12 }}>
          <StatCard title="My Clients"       value={stats?.myClients}       icon="👥" bg="#EFF6FF" border="#DBEAFE" delta={stats?.clientsDelta}  deltaLabel="vs last mo" onClick={() => navigate("/my-clients")} />
          <StatCard title="Total Calls"      value={stats?.myCalls}         icon="📞" bg="#D1FAE5" border="#A7F3D0" delta={stats?.callsDelta}    deltaLabel="vs last mo" />
          <StatCard title="Interested"       value={stats?.interested}      icon="✅" bg="#EDE9FE" border="#DDD6FE" />
          <StatCard title="Follow-ups Today" value={stats?.todayFollowups}  icon="🔔" bg="#FEF3C7" border="#FDE68A" onClick={() => navigate("/followups")} />
        </div>

        {/* Stats row 2 */}
        <div className="stat-grid-3 s-sec" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, marginBottom: 22, animationDelay: "0.05s" }}>
          <StatCard title="Closed Deals"    value={stats?.closed}          icon="🏆" bg="#D1FAE5" border="#A7F3D0" />
          <StatCard title="Conversion Rate" value={stats?.conversionRate != null ? `${stats.conversionRate}%` : undefined} icon="📈" bg="#EFF6FF" border="#DBEAFE" />
          <StatCard title="Calls This Week" value={stats?.callsThisWeek}   icon="📊" bg="#F1F5F9" border="#E2E8F0" />
        </div>

        {/* Charts row 1 */}
        <div className="chart-2col s-sec" style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 14, marginBottom: 14, animationDelay: "0.1s" }}>
          <Card>
            <CardHeader title="My Call Activity" subtitle="Last 14 days" />
            <div style={{ padding: "10px 16px 18px" }}>
              {loading ? <Skeleton /> : callsData.length === 0 ? (
                <div style={{ height: 180, display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", fontSize: 13 }}>No call data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height={180}>
                  <AreaChart data={callsData}>
                    <defs>
                      <linearGradient id="greenG" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={C.green} stopOpacity={0.15} />
                        <stop offset="95%" stopColor={C.green} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis dataKey="day"  tick={{ fontSize: 10, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#94A3B8" }} axisLine={false} tickLine={false} width={28} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="calls" name="Calls" stroke={C.green} strokeWidth={2.5} fill="url(#greenG)" dot={{ r: 3, fill: C.green }} activeDot={{ r: 5 }} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Conversion" subtitle="Closed vs total" />
            <div style={{ padding: "10px 16px 8px" }}>
              {loading ? <Skeleton h={90} /> : (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
                  <ResponsiveContainer width="100%" height={100}>
                    <RadialBarChart cx="50%" cy="100%" innerRadius="60%" outerRadius="100%" barSize={14} startAngle={180} endAngle={0}
                      data={[{ value: conversionVal, fill: C.green }, { value: 100 - conversionVal, fill: "#F1F5F9" }]}>
                      <RadialBar dataKey="value" cornerRadius={6} />
                    </RadialBarChart>
                  </ResponsiveContainer>
                  <div style={{ fontSize: 26, fontWeight: 800, color: C.green, marginTop: -8 }}>{conversionVal}%</div>
                  <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 2 }}>{stats?.closed ?? 0} / {stats?.myClients ?? 0}</div>
                </div>
              )}
            </div>
            <div style={{ padding: "8px 16px 14px", display: "flex", flexDirection: "column", gap: 5 }}>
              {statusPieData.map((d, i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: d.color }} />
                    <span style={{ fontSize: 11.5, color: "#374151" }}>{d.name}</span>
                  </div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: "#0F172A" }}>{d.value}</span>
                    <span style={{ fontSize: 10.5, color: "#94A3B8", width: 28, textAlign: "right" }}>
                      {totalStatus ? Math.round((d.value / totalStatus) * 100) : 0}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Charts row 2 */}
        <div className="chart-2col-rev s-sec" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14, animationDelay: "0.15s" }}>
          <Card>
            <CardHeader title="Client Growth" subtitle="Per month" />
            <div style={{ padding: "10px 16px 18px" }}>
              {loading ? <Skeleton h={160} /> : monthlyData.length === 0 ? (
                <div style={{ height: 160, display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", fontSize: 13 }}>No data</div>
              ) : (
                <ResponsiveContainer width="100%" height={160}>
                  <AreaChart data={monthlyData}>
                    <defs>
                      <linearGradient id="blueG" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={C.blue} stopOpacity={0.15} />
                        <stop offset="95%" stopColor={C.blue} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#94A3B8" }} axisLine={false} tickLine={false} width={28} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="count" name="Clients" stroke={C.blue} strokeWidth={2.5} fill="url(#blueG)" dot={{ r: 3, fill: C.blue }} activeDot={{ r: 5 }} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Pipeline Status" subtitle="By status" />
            <div style={{ padding: "10px 16px 18px" }}>
              {loading ? <Skeleton h={160} /> : statusPieData.length === 0 ? (
                <div style={{ height: 160, display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", fontSize: 13 }}>No data</div>
              ) : (
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={statusPieData} barSize={24}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#94A3B8" }} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#94A3B8" }} axisLine={false} tickLine={false} width={28} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="value" name="Clients" radius={[5, 5, 0, 0]}>
                      {statusPieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </Card>
        </div>

        {/* Bottom row */}
        <div className="bottom-2col s-sec" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, animationDelay: "0.2s" }}>

          {/* Recent calls */}
          <Card>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 18px 0", flexWrap: "wrap", gap: 8 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>Recent Calls</div>
                <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 2 }}>Your latest</div>
              </div>
              <button onClick={() => navigate("/my-clients")} style={{ padding: "5px 10px", borderRadius: 7, border: "1.5px solid #DBEAFE", background: "#EFF6FF", color: C.blue, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                View all →
              </button>
            </div>
            <div style={{ paddingTop: 8 }}>
              {loading ? (
                <div style={{ padding: "0 18px 14px", display: "flex", flexDirection: "column", gap: 8 }}>
                  {[1,2,3].map(i => <Skeleton key={i} h={38} />)}
                </div>
              ) : recentCalls.length === 0 ? (
                <div style={{ textAlign: "center", padding: "28px 0", color: "#94A3B8", fontSize: 13 }}>No calls logged yet</div>
              ) : recentCalls.slice(0, 5).map((call, i) => (
                <div key={i} style={{ padding: "10px 18px", borderBottom: "1px solid #F8FAFC", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}
                  onMouseEnter={e => e.currentTarget.style.background = "#FAFBFF"}
                  onMouseLeave={e => e.currentTarget.style.background = ""}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#0F172A", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{call.clientId?.name || "—"}</div>
                    <div style={{ fontSize: 11.5, color: "#6B7280", marginTop: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {call.feedback?.slice(0, 35)}{call.feedback?.length > 35 ? "..." : ""}
                    </div>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: "#374151" }}>
                      {call.createdAt ? new Date(call.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : ""}
                    </div>
                    {call.duration && (
                      <span style={{ fontSize: 10, fontWeight: 700, color: C.green, background: "#D1FAE5", padding: "1px 6px", borderRadius: 4 }}>
                        {Math.floor(call.duration / 60) > 0 ? `${Math.floor(call.duration / 60)}m ` : ""}{call.duration % 60}s
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Upcoming follow-ups */}
          <Card>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 18px 0", flexWrap: "wrap", gap: 8 }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>Upcoming Follow-ups</div>
                <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 2 }}>Next 7 days</div>
              </div>
              <button onClick={() => navigate("/followups")} style={{ padding: "5px 10px", borderRadius: 7, border: "1.5px solid #FDE68A", background: "#FEF3C7", color: "#B45309", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                Today's →
              </button>
            </div>
            <div style={{ paddingTop: 8 }}>
              {loading ? (
                <div style={{ padding: "0 18px 14px", display: "flex", flexDirection: "column", gap: 8 }}>
                  {[1,2,3].map(i => <Skeleton key={i} h={38} />)}
                </div>
              ) : upcomingFups.length === 0 ? (
                <div style={{ textAlign: "center", padding: "28px 0", color: "#94A3B8", fontSize: 13 }}>🎉 No upcoming follow-ups</div>
              ) : upcomingFups.slice(0, 5).map((client, i) => {
                const isToday = new Date(client.nextCallDate).toDateString() === new Date().toDateString()
                const isPast  = new Date(client.nextCallDate) < new Date() && !isToday
                return (
                  <div key={i} style={{ padding: "10px 18px", borderBottom: "1px solid #F8FAFC", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}
                    onMouseEnter={e => e.currentTarget.style.background = "#FFFBEB"}
                    onMouseLeave={e => e.currentTarget.style.background = ""}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "#0F172A", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{client.name}</div>
                      <div style={{ fontSize: 11.5, color: "#6B7280", fontFamily: "monospace", marginTop: 1 }}>{client.phone}</div>
                    </div>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 8px", borderRadius: 6, flexShrink: 0, background: isPast ? "#FEE2E2" : isToday ? "#FEF3C7" : "#EFF6FF", color: isPast ? "#DC2626" : isToday ? "#B45309" : C.blue }}>
                      {isPast ? "⚠ Overdue" : isToday ? "🔔 Today" : `📅 ${new Date(client.nextCallDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}
                    </span>
                  </div>
                )
              })}
            </div>
          </Card>
        </div>

      </div>
    </DashboardLayout>
  )
}

export default SalesDashboard