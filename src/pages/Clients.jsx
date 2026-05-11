import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import API from "../services/api"
import DashboardLayout from "../layout/DashboardLayout"

const STATUS_CONFIG = {
  new:        { label: "New",        color: "#4B5563", bg: "#F3F4F6", dot: "#9CA3AF",  ring: "#E5E7EB" },
  contacted:  { label: "Contacted",  color: "#B45309", bg: "#FEF3C7", dot: "#F59E0B",  ring: "#FDE68A" },
  interested: { label: "Interested", color: "#065F46", bg: "#D1FAE5", dot: "#10B981",  ring: "#A7F3D0" },
  followup:   { label: "Follow-up",  color: "#1E40AF", bg: "#DBEAFE", dot: "#3B82F6",  ring: "#BFDBFE" },
  closed:     { label: "Closed",     color: "#991B1B", bg: "#FEE2E2", dot: "#EF4444",  ring: "#FECACA" },
}

const AVATAR_COLORS = [
  ["#EFF6FF","#1D4ED8"], ["#D1FAE5","#065F46"], ["#FEF3C7","#92400E"],
  ["#FCE7F3","#9D174D"], ["#EDE9FE","#6D28D9"], ["#FEF2F2","#B91C1C"],
]

const StatusBadge = ({ status }) => {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.new
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 10px", borderRadius: 999, fontSize: 12, fontWeight: 600, color: cfg.color, background: cfg.bg, border: `1px solid ${cfg.ring}` }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: cfg.dot, flexShrink: 0 }} />
      {cfg.label}
    </span>
  )
}

// ── Mobile Client Card ──────────────────────────────────────────────────────
function ClientCard({ client, idx, onDelete, onStatusChange, onEdit, onCalls, updatingId, deletingId, navigate }) {
  const [bg, fg] = AVATAR_COLORS[idx % AVATAR_COLORS.length]
  const isUpdating = updatingId === client._id
  const isDeleting = deletingId === client._id

  return (
    <div style={{
      background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB",
      boxShadow: "0 1px 4px rgba(0,0,0,0.05)", padding: "16px",
      opacity: isDeleting ? 0.4 : 1, transition: "opacity 0.2s",
    }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 12 }}>
        <div style={{ width: 42, height: 42, borderRadius: 10, background: `linear-gradient(135deg,${bg},${fg}22)`, border: `2px solid ${bg}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontWeight: 800, color: fg, flexShrink: 0 }}>
          {client.name?.charAt(0).toUpperCase()}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#0F172A", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{client.name}</div>
          <div style={{ fontSize: 12.5, color: "#6B7280", fontFamily: "monospace", marginTop: 2 }}>{client.phone}</div>
        </div>
        <StatusBadge status={client.status} />
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        {client.category && (
          <span style={{ background: "#F3F4F6", color: "#4B5563", padding: "3px 9px", borderRadius: 6, fontSize: 12, fontWeight: 500 }}>{client.category}</span>
        )}
        {client.assignedTo?.name && (
          <span style={{ background: "#EFF6FF", color: "#1D4ED8", padding: "3px 9px", borderRadius: 6, fontSize: 12, fontWeight: 500 }}>👤 {client.assignedTo.name}</span>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <span style={{ fontSize: 12, color: "#6B7280", fontWeight: 600 }}>Status:</span>
        <select value={client.status} onChange={e => onStatusChange(client._id, e.target.value)} disabled={isUpdating}
          style={{ flex: 1, padding: "6px 24px 6px 9px", borderRadius: 7, border: "1.5px solid #E5E7EB", fontSize: 12.5, color: "#374151", outline: "none", background: "#fff", appearance: "none", backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 12 12'%3E%3Cpath fill='%236B7280' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 8px center", opacity: isUpdating ? 0.5 : 1, fontFamily: "inherit" }}>
          <option value="new">New</option>
          <option value="contacted">Contacted</option>
          <option value="interested">Interested</option>
          <option value="followup">Follow-up</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={() => navigate(`/client/${client._id}`)} style={{ flex: 1, padding: "8px", borderRadius: 7, border: "1.5px solid #D1FAE5", background: "#F0FDF4", color: "#16A34A", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>📞 Calls</button>
        <button onClick={() => navigate(`/edit-client/${client._id}`)} style={{ flex: 1, padding: "8px", borderRadius: 7, border: "1.5px solid #DBEAFE", background: "#EFF6FF", color: "#1D4ED8", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>✏ Edit</button>
        <button onClick={() => onDelete(client._id)} style={{ flex: 1, padding: "8px", borderRadius: 7, border: "1.5px solid #FEE2E2", background: "#FEF2F2", color: "#DC2626", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>🗑 Delete</button>
      </div>
    </div>
  )
}

// ── Main Component ──────────────────────────────────────────────────────────
function Clients() {
  const navigate = useNavigate()
  const [clients, setClients]           = useState([])
  const [filteredClients, setFiltered]  = useState([])
  const [sales, setSales]               = useState([])
  const [search, setSearch]             = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [salesFilter, setSalesFilter]   = useState("")
  const [page, setPage]                 = useState(1)
  const [updatingId, setUpdatingId]     = useState(null)
  const [deletingId, setDeletingId]     = useState(null)
  const [viewMode, setViewMode]         = useState("table")  // "table" | "cards"
  const [isMobile, setIsMobile]         = useState(window.innerWidth < 768)
  const itemsPerPage                    = 10

  useEffect(() => {
    const handler = () => {
      const mobile = window.innerWidth < 768
      setIsMobile(mobile)
      if (mobile) setViewMode("cards")
    }
    window.addEventListener("resize", handler)
    handler()
    return () => window.removeEventListener("resize", handler)
  }, [])

  const fetchClients = async () => {
    const res = await API.get("/clients")
    setClients(res.data); setFiltered(res.data)
  }
  const fetchSales = async () => {
    const res = await API.get("/users")
    setSales(res.data)
  }

  const deleteClient = async (id) => {
    if (!window.confirm("Delete this client?")) return
    setDeletingId(id)
    await API.delete(`/clients/${id}`)
    setDeletingId(null)
    fetchClients()
  }

  const updateStatus = async (id, status) => {
    setUpdatingId(id)
    await API.put(`/clients/status/${id}`, { status })
    setUpdatingId(null)
    fetchClients()
  }

  useEffect(() => {
    let data = clients
    if (search) data = data.filter(c => c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search))
    if (statusFilter) data = data.filter(c => c.status === statusFilter)
    if (salesFilter) data = data.filter(c => c.assignedTo?._id === salesFilter)
    setFiltered(data); setPage(1)
  }, [search, statusFilter, salesFilter, clients])

  useEffect(() => { fetchClients(); fetchSales() }, [])

  const indexOfLast    = page * itemsPerPage
  const indexOfFirst   = indexOfLast - itemsPerPage
  const currentClients = filteredClients.slice(indexOfFirst, indexOfLast)
  const totalPages     = Math.ceil(filteredClients.length / itemsPerPage)

  // Status summary
  const statusCounts = Object.keys(STATUS_CONFIG).reduce((acc, s) => {
    acc[s] = clients.filter(c => c.status === s).length; return acc
  }, {})

  return (
    <DashboardLayout>
      <style>{`
        @keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        @keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
        .cl-fade{animation:fadeUp 0.3s ease both}
        .cl-row:hover{background:#FAFBFF !important}
        .cl-action:hover{opacity:0.85 !important}
        input:focus,select:focus{border-color:#1D4ED8 !important; outline:none !important}
        @media(max-width:768px){
          .cl-filter-bar{flex-direction:column !important}
          .cl-filter-bar .cl-search{max-width:100% !important; width:100% !important}
          .cl-filter-bar select{width:100% !important}
          .cl-header{flex-direction:column !important; align-items:flex-start !important; gap:12px !important}
          .cl-stats{grid-template-columns:repeat(3,1fr) !important}
        }
        @media(max-width:420px){
          .cl-stats{grid-template-columns:1fr 1fr !important}
        }
      `}</style>

      <div style={{ fontFamily: "'DM Sans','Segoe UI',sans-serif", color: "#111827" }}>

        {/* ── Header ── */}
        <div className="cl-header cl-fade" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
          <div>
            <h1 style={{ fontSize: "clamp(20px,4vw,26px)", fontWeight: 800, color: "#0F172A", margin: 0 }}>Clients</h1>
            <p style={{ fontSize: 13, color: "#6B7280", margin: "4px 0 0" }}>
              {filteredClients.length} client{filteredClients.length !== 1 ? "s" : ""}{search || statusFilter || salesFilter ? " found" : " total"}
            </p>
          </div>
          <button
            onClick={() => navigate("/add-client")}
            style={{ display: "inline-flex", alignItems: "center", gap: 7, background: "linear-gradient(135deg,#1D4ED8,#4F46E5)", color: "#fff", padding: "10px 20px", borderRadius: 9, border: "none", fontSize: 14, fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 14px rgba(29,78,216,0.3)", flexShrink: 0, fontFamily: "inherit" }}
          >
            <span style={{ fontSize: 18, lineHeight: 1 }}>＋</span>
            <span>Add Client</span>
          </button>
        </div>

        {/* ── Status Summary Chips ── */}
        <div className="cl-stats cl-fade" style={{ display: "grid", gridTemplateColumns: "repeat(5,1fr)", gap: 10, marginBottom: 20, animationDelay: "0.05s" }}>
          {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
            <button key={key} onClick={() => setStatusFilter(statusFilter === key ? "" : key)}
              style={{
                padding: "10px 8px", borderRadius: 10, border: `1.5px solid ${statusFilter === key ? cfg.dot : cfg.ring}`,
                background: statusFilter === key ? cfg.bg : "#fff",
                cursor: "pointer", transition: "all 0.15s", textAlign: "center", fontFamily: "inherit",
                boxShadow: statusFilter === key ? `0 2px 8px ${cfg.dot}30` : "0 1px 3px rgba(0,0,0,0.04)",
              }}>
              <div style={{ fontSize: "clamp(16px,3vw,22px)", fontWeight: 800, color: cfg.color }}>{statusCounts[key]}</div>
              <div style={{ fontSize: "clamp(10px,1.5vw,12px)", fontWeight: 600, color: cfg.color, marginTop: 2 }}>{cfg.label}</div>
            </button>
          ))}
        </div>

        {/* ── Filter Bar ── */}
        <div className="cl-filter-bar cl-fade" style={{ display: "flex", gap: 10, marginBottom: 18, alignItems: "center", flexWrap: "wrap", animationDelay: "0.1s" }}>
          <div className="cl-search" style={{ position: "relative", flex: 1, minWidth: 200, maxWidth: 300 }}>
            <span style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF", fontSize: 15, pointerEvents: "none" }}>🔍</span>
            <input type="text" placeholder="Search by name or phone..." value={search} onChange={e => setSearch(e.target.value)}
              style={{ width: "100%", padding: "9px 12px 9px 34px", borderRadius: 8, border: "1.5px solid #E5E7EB", fontSize: 13.5, color: "#111827", outline: "none", background: "#fff", boxSizing: "border-box", fontFamily: "inherit", transition: "border-color 0.15s" }} />
          </div>

          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            style={{ padding: "9px 28px 9px 12px", borderRadius: 8, border: "1.5px solid #E5E7EB", fontSize: 13.5, color: "#374151", outline: "none", background: "#fff", cursor: "pointer", appearance: "none", backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%236B7280' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 10px center", fontFamily: "inherit" }}>
            <option value="">All Statuses</option>
            {Object.entries(STATUS_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>

          <select value={salesFilter} onChange={e => setSalesFilter(e.target.value)}
            style={{ padding: "9px 28px 9px 12px", borderRadius: 8, border: "1.5px solid #E5E7EB", fontSize: 13.5, color: "#374151", outline: "none", background: "#fff", cursor: "pointer", appearance: "none", backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%236B7280' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 10px center", fontFamily: "inherit" }}>
            <option value="">All Sales Reps</option>
            {sales.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>

          {(search || statusFilter || salesFilter) && (
            <button onClick={() => { setSearch(""); setStatusFilter(""); setSalesFilter("") }}
              style={{ padding: "9px 13px", borderRadius: 8, border: "1.5px solid #FECACA", background: "#FEF2F2", color: "#DC2626", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
              ✕ Clear
            </button>
          )}

          {/* View toggle (desktop only) */}
          {!isMobile && (
            <div style={{ marginLeft: "auto", display: "flex", gap: 4, background: "#F1F5F9", borderRadius: 8, padding: 3 }}>
              {["table", "cards"].map(mode => (
                <button key={mode} onClick={() => setViewMode(mode)}
                  style={{ padding: "6px 12px", borderRadius: 6, border: "none", background: viewMode === mode ? "#fff" : "transparent", color: viewMode === mode ? "#1D4ED8" : "#6B7280", fontSize: 12.5, fontWeight: 600, cursor: "pointer", boxShadow: viewMode === mode ? "0 1px 3px rgba(0,0,0,0.1)" : "none", fontFamily: "inherit", transition: "all 0.15s" }}>
                  {mode === "table" ? "≡ Table" : "⊞ Cards"}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ══════ CARDS VIEW (mobile default / optional desktop) ══════ */}
        {(viewMode === "cards" || isMobile) && (
          <div className="cl-fade" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(290px,1fr))", gap: 12, animationDelay: "0.15s" }}>
            {currentClients.length === 0 ? (
              <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "56px 16px", background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB" }}>
                <div style={{ fontSize: 40, marginBottom: 10 }}>🔍</div>
                <div style={{ fontSize: 15, fontWeight: 600, color: "#374151" }}>No clients found</div>
                <div style={{ fontSize: 13, color: "#94A3B8", marginTop: 4 }}>Try changing your search or filters</div>
              </div>
            ) : currentClients.map((client, idx) => (
              <ClientCard
                key={client._id} client={client} idx={idx}
                onDelete={deleteClient} onStatusChange={updateStatus}
                onEdit={() => navigate(`/edit-client/${client._id}`)}
                onCalls={() => navigate(`/client/${client._id}`)}
                updatingId={updatingId} deletingId={deletingId}
                navigate={navigate}
              />
            ))}
          </div>
        )}

        {/* ══════ TABLE VIEW (desktop) ══════ */}
        {viewMode === "table" && !isMobile && (
          <div className="cl-fade" style={{ background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB", boxShadow: "0 1px 4px rgba(0,0,0,0.06)", overflow: "hidden", animationDelay: "0.15s" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 700 }}>
                <thead style={{ background: "#F8FAFC" }}>
                  <tr>
                    {["Client", "Phone", "Category", "Sales Rep", "Status", "Actions"].map(h => (
                      <th key={h} style={{ padding: "12px 16px", textAlign: "left", fontSize: 11.5, fontWeight: 700, color: "#6B7280", letterSpacing: "0.06em", textTransform: "uppercase", borderBottom: "1px solid #E5E7EB", whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {currentClients.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: "center", padding: "56px 16px", color: "#9CA3AF", fontSize: 14 }}>
                        <div style={{ fontSize: 36, marginBottom: 8 }}>🔍</div>
                        No clients found
                      </td>
                    </tr>
                  ) : currentClients.map((client, idx) => {
                    const [bg, fg] = AVATAR_COLORS[idx % AVATAR_COLORS.length]
                    return (
                      <tr key={client._id} className="cl-row"
                        style={{ opacity: deletingId === client._id ? 0.4 : 1, transition: "opacity 0.2s, background 0.1s" }}>

                        <td style={{ padding: "13px 16px", verticalAlign: "middle" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <div style={{ width: 34, height: 34, borderRadius: "50%", background: `linear-gradient(135deg,${bg},${fg}22)`, border: `2px solid ${bg}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: fg, flexShrink: 0 }}>
                              {client.name?.charAt(0).toUpperCase()}
                            </div>
                            <span style={{ fontWeight: 600, color: "#0F172A", fontSize: 14 }}>{client.name}</span>
                          </div>
                        </td>

                        <td style={{ padding: "13px 16px", fontSize: 13.5, color: "#6B7280", fontFamily: "monospace", verticalAlign: "middle" }}>{client.phone}</td>

                        <td style={{ padding: "13px 16px", verticalAlign: "middle" }}>
                          {client.category
                            ? <span style={{ background: "#F3F4F6", color: "#4B5563", padding: "2px 9px", borderRadius: 5, fontSize: 12, fontWeight: 500 }}>{client.category}</span>
                            : <span style={{ color: "#D1D5DB" }}>—</span>}
                        </td>

                        <td style={{ padding: "13px 16px", fontSize: 13.5, verticalAlign: "middle" }}>
                          {client.assignedTo?.name
                            ? <span style={{ fontWeight: 500, color: "#374151" }}>{client.assignedTo.name}</span>
                            : <span style={{ color: "#D1D5DB" }}>Unassigned</span>}
                        </td>

                        <td style={{ padding: "13px 16px", verticalAlign: "middle" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <StatusBadge status={client.status} />
                            <select value={client.status} onChange={e => updateStatus(client._id, e.target.value)}
                              disabled={updatingId === client._id}
                              style={{ padding: "5px 20px 5px 7px", borderRadius: 6, border: "1.5px solid #E5E7EB", fontSize: 12, color: "#374151", outline: "none", background: "#fff", cursor: "pointer", appearance: "none", backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 12 12'%3E%3Cpath fill='%236B7280' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 6px center", opacity: updatingId === client._id ? 0.5 : 1, fontFamily: "inherit" }}>
                              <option value="new">New</option>
                              <option value="contacted">Contacted</option>
                              <option value="interested">Interested</option>
                              <option value="followup">Follow-up</option>
                              <option value="closed">Closed</option>
                            </select>
                          </div>
                        </td>

                        <td style={{ padding: "13px 16px", verticalAlign: "middle" }}>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button className="cl-action" onClick={() => navigate(`/client/${client._id}`)}
                              style={{ padding: "6px 10px", borderRadius: 6, border: "1.5px solid #D1FAE5", background: "#F0FDF4", color: "#16A34A", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>
                              📞
                            </button>
                            <button className="cl-action" onClick={() => navigate(`/edit-client/${client._id}`)}
                              style={{ padding: "6px 12px", borderRadius: 6, border: "1.5px solid #DBEAFE", background: "#EFF6FF", color: "#1D4ED8", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>
                              Edit
                            </button>
                            <button className="cl-action" onClick={() => deleteClient(client._id)}
                              style={{ padding: "6px 12px", borderRadius: 6, border: "1.5px solid #FEE2E2", background: "#FEF2F2", color: "#DC2626", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px", borderTop: "1px solid #F1F5F9", background: "#FAFAFA", flexWrap: "wrap", gap: 10 }}>
                <span style={{ fontSize: 13, color: "#6B7280" }}>
                  Showing {indexOfFirst + 1}–{Math.min(indexOfLast, filteredClients.length)} of {filteredClients.length}
                </span>
                <div style={{ display: "flex", gap: 5 }}>
                  <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                    style={{ width: 32, height: 32, borderRadius: 7, border: "1.5px solid #E5E7EB", background: "#fff", color: "#374151", fontSize: 14, cursor: page === 1 ? "not-allowed" : "pointer", opacity: page === 1 ? 0.4 : 1, display: "flex", alignItems: "center", justifyContent: "center" }}>‹</button>
                  {Array.from({ length: totalPages }, (_, i) => (
                    <button key={i} onClick={() => setPage(i + 1)}
                      style={{ width: 32, height: 32, borderRadius: 7, border: "1.5px solid", borderColor: page === i + 1 ? "#1D4ED8" : "#E5E7EB", background: page === i + 1 ? "#1D4ED8" : "#fff", color: page === i + 1 ? "#fff" : "#374151", fontSize: 13, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      {i + 1}
                    </button>
                  ))}
                  <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                    style={{ width: 32, height: 32, borderRadius: 7, border: "1.5px solid #E5E7EB", background: "#fff", color: "#374151", fontSize: 14, cursor: page === totalPages ? "not-allowed" : "pointer", opacity: page === totalPages ? 0.4 : 1, display: "flex", alignItems: "center", justifyContent: "center" }}>›</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Mobile pagination */}
        {isMobile && totalPages > 1 && (
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 10, marginTop: 16 }}>
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              style={{ padding: "8px 16px", borderRadius: 8, border: "1.5px solid #E5E7EB", background: "#fff", color: "#374151", fontSize: 13, cursor: "pointer", opacity: page === 1 ? 0.4 : 1, fontFamily: "inherit" }}>‹ Prev</button>
            <span style={{ fontSize: 13, color: "#6B7280" }}>{page} / {totalPages}</span>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
              style={{ padding: "8px 16px", borderRadius: 8, border: "1.5px solid #E5E7EB", background: "#fff", color: "#374151", fontSize: 13, cursor: "pointer", opacity: page === totalPages ? 0.4 : 1, fontFamily: "inherit" }}>Next ›</button>
          </div>
        )}

      </div>
    </DashboardLayout>
  )
}

export default Clients