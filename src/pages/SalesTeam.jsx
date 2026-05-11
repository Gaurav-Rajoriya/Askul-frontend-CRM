import { useEffect, useState } from "react"
import API from "../services/api"
import DashboardLayout from "../layout/DashboardLayout"

// ── Shared style tokens (mirrors Clients.jsx) ──────────────────────────────
const S = {
  page:       { fontFamily: "'DM Sans', 'Segoe UI', sans-serif", color: "#111827" },
  header:     { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28 },
  title:      { fontSize: 26, fontWeight: 700, color: "#0F172A", margin: 0, lineHeight: 1.2 },
  subtitle:   { fontSize: 13.5, color: "#6B7280", marginTop: 4 },
  addBtn:     {
    display: "inline-flex", alignItems: "center", gap: 7,
    background: "#1D4ED8", color: "#fff", padding: "10px 20px",
    borderRadius: 8, border: "none", fontSize: 14, fontWeight: 600,
    cursor: "pointer", boxShadow: "0 1px 3px rgba(29,78,216,0.3)", letterSpacing: "0.01em",
  },
  filterBar:  { display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" },
  searchWrap: { position: "relative", flex: 1, minWidth: 200, maxWidth: 280 },
  searchIcon: { position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "#9CA3AF", fontSize: 15, pointerEvents: "none" },
  input:      { width: "100%", padding: "9px 12px 9px 34px", borderRadius: 8, border: "1.5px solid #E5E7EB", fontSize: 13.5, color: "#111827", outline: "none", background: "#fff", boxSizing: "border-box" },
  tableCard:  { background: "#fff", borderRadius: 12, border: "1px solid #E5E7EB", boxShadow: "0 1px 4px rgba(0,0,0,0.06)", overflow: "hidden" },
  table:      { width: "100%", borderCollapse: "collapse" },
  thead:      { background: "#F8FAFC" },
  th:         { padding: "12px 16px", textAlign: "left", fontSize: 11.5, fontWeight: 700, color: "#6B7280", letterSpacing: "0.06em", textTransform: "uppercase", borderBottom: "1px solid #E5E7EB" },
  td:         { padding: "14px 16px", fontSize: 14, color: "#374151", borderBottom: "1px solid #F1F5F9", verticalAlign: "middle" },
  avatarCell: { display: "flex", alignItems: "center", gap: 10 },
  avatar:     (seed) => {
    const colors = [
      ["#DBEAFE","#4338CA"], ["#D1FAE5","#065F46"], ["#FEF3C7","#92400E"],
      ["#FCE7F3","#9D174D"], ["#EDE9FE","#5B21B6"],
    ]
    const [bg, fg] = colors[seed % colors.length]
    return { width: 34, height: 34, borderRadius: "50%", background: `linear-gradient(135deg, ${bg}, ${fg}22)`, border: `2px solid ${bg}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: fg, flexShrink: 0 }
  },
  actionEdit:   { padding: "6px 12px", borderRadius: 6, border: "1.5px solid #DBEAFE", background: "#EFF6FF", color: "#1D4ED8", fontSize: 12.5, fontWeight: 600, cursor: "pointer" },
  actionDelete: { padding: "6px 12px", borderRadius: 6, border: "1.5px solid #FEE2E2", background: "#FEF2F2", color: "#DC2626", fontSize: 12.5, fontWeight: 600, cursor: "pointer" },
  emptyRow:   { textAlign: "center", padding: "56px 16px", color: "#9CA3AF", fontSize: 14 },
  pagination: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 20px", borderTop: "1px solid #F1F5F9", background: "#FAFAFA" },
  pageInfo:   { fontSize: 13, color: "#6B7280" },
  pageBtn:    (active) => ({
    width: 32, height: 32, borderRadius: 7, border: "1.5px solid",
    borderColor: active ? "#1D4ED8" : "#E5E7EB",
    background: active ? "#1D4ED8" : "#fff",
    color: active ? "#fff" : "#374151",
    fontSize: 13, fontWeight: 600, cursor: "pointer",
    display: "flex", alignItems: "center", justifyContent: "center",
  }),
}

// ── Role badge ─────────────────────────────────────────────────────────────
const RoleBadge = ({ role }) => {
  const cfg = role === "admin"
    ? { color: "#5B21B6", bg: "#EDE9FE", dot: "#8B5CF6", label: "Admin" }
    : { color: "#065F46", bg: "#D1FAE5", dot: "#10B981", label: "Sales" }
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 10px", borderRadius: 999, fontSize: 12, fontWeight: 600, color: cfg.color, background: cfg.bg }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: cfg.dot }} />
      {cfg.label}
    </span>
  )
}


// ── Modal styles — OUTSIDE component so object is never recreated on render ──
const ms = {
  overlay: { position: "fixed", inset: 0, background: "rgba(15,23,42,0.55)", backdropFilter: "blur(3px)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 },
  box:     { background: "#fff", borderRadius: 14, width: "100%", maxWidth: 460, boxShadow: "0 20px 60px rgba(0,0,0,0.18)", overflow: "hidden" },
  head:    { display: "flex", alignItems: "center", gap: 12, padding: "20px 24px", borderBottom: "1px solid #F1F5F9", background: "#FAFBFF" },
  icon:    { width: 40, height: 40, borderRadius: 9, background: "#EFF6FF", border: "1px solid #DBEAFE", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 },
  hTitle:  { margin: 0, fontSize: 17, fontWeight: 700, color: "#0F172A" },
  hSub:    { margin: "2px 0 0", fontSize: 12.5, color: "#6B7280" },
  body:    { padding: "20px 24px", display: "flex", flexDirection: "column", gap: 16 },
  row:     { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 },
  fw:      { gridColumn: "1 / -1" },
  label:   { fontSize: 12.5, fontWeight: 600, color: "#374151", marginBottom: 5, display: "block" },
  inp:     { width: "100%", padding: "9px 12px", borderRadius: 8, border: "1.5px solid #E5E7EB", fontSize: 13.5, color: "#111827", outline: "none", boxSizing: "border-box" },
  inpErr:  { borderColor: "#EF4444" },
  errTxt:  { fontSize: 11.5, color: "#EF4444", marginTop: 3 },
  select:  { width: "100%", padding: "9px 30px 9px 12px", borderRadius: 8, border: "1.5px solid #E5E7EB", fontSize: 13.5, color: "#374151", outline: "none", background: "#fff", appearance: "none", boxSizing: "border-box", backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%236B7280' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 10px center" },
  foot:    { display: "flex", justifyContent: "flex-end", gap: 10, padding: "14px 24px", borderTop: "1px solid #F1F5F9" },
  cancelB: { padding: "9px 18px", borderRadius: 8, border: "1.5px solid #E5E7EB", background: "#fff", color: "#374151", fontSize: 13.5, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" },
  saveB:   { padding: "9px 22px", borderRadius: 8, border: "none", background: "#1D4ED8", color: "#fff", fontSize: 13.5, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" },
  pwWrap:  { position: "relative" },
  eyeBtn:  { position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", fontSize: 14, color: "#9CA3AF" },
}

// ── Field — OUTSIDE modal so React never unmounts/remounts it on re-render ──
// ⚠️ ROOT CAUSE FIX: defining Field inside SalesMemberModal caused it to be
// treated as a NEW component type on every render → input lost focus after
// each keystroke. Moving it outside gives it a stable identity.
const Field = ({ label, children, error, fullWidth }) => (
  <div style={fullWidth ? ms.fw : {}}>
    <label style={ms.label}>{label}</label>
    {children}
    {error && <div style={ms.errTxt}>{error}</div>}
  </div>
)

// ── Modal ──────────────────────────────────────────────────────────────────
const EMPTY_FORM = { name: "", phone: "", username: "", password: "", role: "sales" }

function SalesMemberModal({ member, onClose, onSaved }) {
  const isEdit = !!member?._id
  const [form, setForm] = useState(isEdit
    ? { name: member.name, phone: member.phone, username: member.username, password: "", role: member.role || "sales" }
    : EMPTY_FORM
  )
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [showPw, setShowPw] = useState(false)

  const validate = () => {
    const e = {}
    if (!form.name.trim())     e.name = "Name is required"
    if (!form.phone.trim())    e.phone = "Phone is required"
    if (!form.username.trim()) e.username = "Username is required"
    if (!isEdit && !form.password.trim()) e.password = "Password is required"
    return e
  }

  const handleSubmit = async (ev) => {
    ev.preventDefault()
    const e = validate()
    if (Object.keys(e).length) { setErrors(e); return }
    setSaving(true)
    try {
      const payload = { ...form }
      if (isEdit && !payload.password) delete payload.password
      if (isEdit) await API.put(`/users/${member._id}`, payload)
      else        await API.post("/users/add", payload)
      onSaved()
    } catch {
      setErrors({ submit: "Something went wrong. Please try again." })
    }
    setSaving(false)
  }

  return (
    <div style={ms.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={ms.box}>
        <div style={ms.head}>
          <div style={ms.icon}>{isEdit ? "✏️" : "👤"}</div>
          <div>
            <h3 style={ms.hTitle}>{isEdit ? "Edit Member" : "Add Sales Member"}</h3>
            <p style={ms.hSub}>{isEdit ? "Update this team member's details" : "Add a new member to your sales team"}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={ms.body}>
            {errors.submit && (
              <div style={{ padding: "10px 14px", background: "#FEE2E2", color: "#991B1B", borderRadius: 8, fontSize: 13 }}>
                ⚠️ {errors.submit}
              </div>
            )}

            <div style={ms.row}>
              <Field label="Full Name" error={errors.name}>
                <input name="name" value={form.name} onChange={e => { setForm({ ...form, name: e.target.value }); setErrors({ ...errors, name: "" }) }}
                  placeholder="e.g. Rahul Sharma" style={{ ...ms.inp, ...(errors.name ? ms.inpErr : {}) }}
                  onFocus={e => e.target.style.borderColor = "#1D4ED8"} onBlur={e => e.target.style.borderColor = errors.name ? "#EF4444" : "#E5E7EB"} />
              </Field>

              <Field label="Phone" error={errors.phone}>
                <input name="phone" value={form.phone} onChange={e => { setForm({ ...form, phone: e.target.value }); setErrors({ ...errors, phone: "" }) }}
                  placeholder="+91 98765 43210" style={{ ...ms.inp, ...(errors.phone ? ms.inpErr : {}), fontFamily: "monospace" }}
                  onFocus={e => e.target.style.borderColor = "#1D4ED8"} onBlur={e => e.target.style.borderColor = errors.phone ? "#EF4444" : "#E5E7EB"} />
              </Field>

              <Field label="Username" error={errors.username}>
                <input name="username" value={form.username} onChange={e => { setForm({ ...form, username: e.target.value }); setErrors({ ...errors, username: "" }) }}
                  placeholder="e.g. rahul_s" style={{ ...ms.inp, ...(errors.username ? ms.inpErr : {}) }}
                  onFocus={e => e.target.style.borderColor = "#1D4ED8"} onBlur={e => e.target.style.borderColor = errors.username ? "#EF4444" : "#E5E7EB"} />
              </Field>

              <Field label="Role">
                <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} style={ms.select}>
                  <option value="sales">Sales</option>
                  <option value="admin">Admin</option>
                </select>
              </Field>

              <Field label={isEdit ? "New Password (optional)" : "Password"} error={errors.password} fullWidth>
                <div style={ms.pwWrap}>
                  <input type={showPw ? "text" : "password"} value={form.password}
                    onChange={e => { setForm({ ...form, password: e.target.value }); setErrors({ ...errors, password: "" }) }}
                    placeholder={isEdit ? "Leave blank to keep current" : "Set a password"}
                    style={{ ...ms.inp, ...(errors.password ? ms.inpErr : {}), paddingRight: 36 }}
                    onFocus={e => e.target.style.borderColor = "#1D4ED8"} onBlur={e => e.target.style.borderColor = errors.password ? "#EF4444" : "#E5E7EB"} />
                  <button type="button" style={ms.eyeBtn} onClick={() => setShowPw(p => !p)}>
                    {showPw ? "🙈" : "👁"}
                  </button>
                </div>
              </Field>
            </div>
          </div>

          <div style={ms.foot}>
            <button type="button" onClick={onClose} style={ms.cancelB}>Cancel</button>
            <button type="submit" disabled={saving} style={{ ...ms.saveB, opacity: saving ? 0.7 : 1 }}>
              {saving ? "Saving..." : isEdit ? "Save Changes" : "Add Member"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Main Component ─────────────────────────────────────────────────────────
function SalesTeam() {
  const [sales, setSales]               = useState([])
  const [filtered, setFiltered]         = useState([])
  const [search, setSearch]             = useState("")
  const [roleFilter, setRoleFilter]     = useState("")
  const [page, setPage]                 = useState(1)
  const [deletingId, setDeletingId]     = useState(null)
  const [modalOpen, setModalOpen]       = useState(false)
  const [editMember, setEditMember]     = useState(null)
  const itemsPerPage = 10

  const fetchSales = async () => {
    const res = await API.get("/users")
    setSales(res.data)
  }

  const deleteMember = async (id) => {
    if (!window.confirm("Are you sure you want to remove this team member?")) return
    setDeletingId(id)
    await API.delete(`/users/${id}`)
    setDeletingId(null)
    fetchSales()
  }

  const openAdd  = ()            => { setEditMember(null); setModalOpen(true) }
  const openEdit = (member)      => { setEditMember(member); setModalOpen(true) }
  const onSaved  = ()            => { setModalOpen(false); fetchSales() }

  // filter
  useEffect(() => {
    let data = sales
    if (search)     data = data.filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || s.phone?.includes(search) || s.username?.toLowerCase().includes(search.toLowerCase()))
    if (roleFilter) data = data.filter(s => s.role === roleFilter)
    setFiltered(data)
    setPage(1)
  }, [search, roleFilter, sales])

  useEffect(() => { fetchSales() }, [])

  const indexOfLast    = page * itemsPerPage
  const indexOfFirst   = indexOfLast - itemsPerPage
  const currentMembers = filtered.slice(indexOfFirst, indexOfLast)
  const totalPages     = Math.ceil(filtered.length / itemsPerPage)

  // stats
  const totalAdmins = sales.filter(s => s.role === "admin").length
  const totalSales  = sales.filter(s => s.role === "sales").length

  return (
    <DashboardLayout>
      <div style={S.page}>

        {/* Header */}
        <div style={S.header}>
          <div>
            <h1 style={S.title}>Sales Team</h1>
            <p style={S.subtitle}>{filtered.length} member{filtered.length !== 1 ? "s" : ""} total</p>
          </div>
          <button style={S.addBtn} onClick={openAdd}
            onMouseEnter={e => e.currentTarget.style.background = "#1E40AF"}
            onMouseLeave={e => e.currentTarget.style.background = "#1D4ED8"}>
            <span style={{ fontSize: 18, lineHeight: 1 }}>＋</span> Add Member
          </button>
        </div>

        {/* Stat cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 24 }}>
          {[
            { label: "Total Members", value: sales.length,  icon: "👥", color: "#1D4ED8", bg: "#EFF6FF", border: "#DBEAFE" },
            { label: "Sales Reps",    value: totalSales,     icon: "🏆", color: "#065F46", bg: "#D1FAE5", border: "#A7F3D0" },
            { label: "Admins",        value: totalAdmins,    icon: "⚙️",  color: "#5B21B6", bg: "#EDE9FE", border: "#DDD6FE" },
          ].map(card => (
            <div key={card.label} style={{ background: card.bg, border: `1px solid ${card.border}`, borderRadius: 10, padding: "16px 20px", display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ fontSize: 24 }}>{card.icon}</div>
              <div>
                <div style={{ fontSize: 22, fontWeight: 700, color: card.color }}>{card.value}</div>
                <div style={{ fontSize: 12.5, color: "#6B7280", fontWeight: 500 }}>{card.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div style={S.filterBar}>
          <div style={S.searchWrap}>
            <span style={S.searchIcon}>🔍</span>
            <input type="text" placeholder="Search by name, phone, username..."
              value={search} onChange={e => setSearch(e.target.value)}
              style={S.input}
              onFocus={e => e.target.style.borderColor = "#1D4ED8"}
              onBlur={e => e.target.style.borderColor = "#E5E7EB"} />
          </div>

          <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} style={{
            padding: "9px 32px 9px 12px", borderRadius: 8, border: "1.5px solid #E5E7EB",
            fontSize: 13.5, color: "#374151", outline: "none", background: "#fff", cursor: "pointer",
            appearance: "none",
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%236B7280' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`,
            backgroundRepeat: "no-repeat", backgroundPosition: "right 10px center",
          }}>
            <option value="">All Roles</option>
            <option value="sales">Sales</option>
            <option value="admin">Admin</option>
          </select>

          {(search || roleFilter) && (
            <button onClick={() => { setSearch(""); setRoleFilter("") }}
              style={{ padding: "9px 14px", borderRadius: 8, border: "1.5px solid #E5E7EB", background: "#fff", color: "#6B7280", fontSize: 13, cursor: "pointer" }}>
              ✕ Clear
            </button>
          )}
        </div>

        {/* Table */}
        <div style={S.tableCard}>
          <table style={S.table}>
            <thead style={S.thead}>
              <tr>
                <th style={S.th}>Member</th>
                <th style={S.th}>Phone</th>
                <th style={S.th}>Username</th>
                <th style={S.th}>Role</th>
                <th style={S.th}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {currentMembers.length === 0 ? (
                <tr>
                  <td colSpan={5} style={S.emptyRow}>
                    <div style={{ fontSize: 32, marginBottom: 8 }}>👥</div>
                    No team members found
                  </td>
                </tr>
              ) : currentMembers.map((member, idx) => (
                <tr key={member._id}
                  style={{ opacity: deletingId === member._id ? 0.4 : 1, transition: "opacity 0.2s" }}
                  onMouseEnter={e => e.currentTarget.style.background = "#FAFBFF"}
                  onMouseLeave={e => e.currentTarget.style.background = ""}>

                  {/* Avatar + Name */}
                  <td style={S.td}>
                    <div style={S.avatarCell}>
                      <div style={S.avatar(idx)}>
                        {member.name?.charAt(0).toUpperCase()}
                      </div>
                      <span style={{ fontWeight: 600, color: "#0F172A" }}>{member.name}</span>
                    </div>
                  </td>

                  <td style={{ ...S.td, fontFamily: "monospace", fontSize: 13.5, color: "#6B7280" }}>
                    {member.phone || <span style={{ color: "#D1D5DB" }}>—</span>}
                  </td>

                  <td style={S.td}>
                    <span style={{ background: "#F3F4F6", color: "#374151", padding: "2px 9px", borderRadius: 5, fontSize: 13, fontWeight: 500 }}>
                      @{member.username}
                    </span>
                  </td>

                  <td style={S.td}>
                    <RoleBadge role={member.role} />
                  </td>

                  <td style={S.td}>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button style={S.actionEdit} onClick={() => openEdit(member)}
                        onMouseEnter={e => e.currentTarget.style.background = "#DBEAFE"}
                        onMouseLeave={e => e.currentTarget.style.background = "#EFF6FF"}>
                        Edit
                      </button>
                      <button style={S.actionDelete} onClick={() => deleteMember(member._id)}
                        onMouseEnter={e => e.currentTarget.style.background = "#FEE2E2"}
                        onMouseLeave={e => e.currentTarget.style.background = "#FEF2F2"}>
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={S.pagination}>
              <span style={S.pageInfo}>
                Showing {indexOfFirst + 1}–{Math.min(indexOfLast, filtered.length)} of {filtered.length}
              </span>
              <div style={{ display: "flex", gap: 6 }}>
                <button style={S.pageBtn(false)} onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>‹</button>
                {Array.from({ length: totalPages }, (_, i) => (
                  <button key={i} style={S.pageBtn(page === i + 1)} onClick={() => setPage(i + 1)}>{i + 1}</button>
                ))}
                <button style={S.pageBtn(false)} onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>›</button>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* Modal */}
      {modalOpen && (
        <SalesMemberModal
          member={editMember}
          onClose={() => setModalOpen(false)}
          onSaved={onSaved}
        />
      )}

    </DashboardLayout>
  )
}

export default SalesTeam