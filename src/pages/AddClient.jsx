import { useEffect, useState, useRef } from "react"
import { useNavigate } from "react-router-dom"
import API from "../services/api"
import DashboardLayout from "../layout/DashboardLayout"
import * as XLSX from "xlsx"

const CATEGORIES = ["Retail", "Enterprise", "SMB", "Startup", "Government", "Education", "Other"]

// ── Tab Button ──────────────────────────────────────────────────────────────
const TabBtn = ({ active, onClick, icon, label, desc }) => (
  <button onClick={onClick} style={{
    flex: 1, padding: "16px 12px", borderRadius: 12,
    border: `2px solid ${active ? "#1D4ED8" : "#E5E7EB"}`,
    background: active ? "linear-gradient(135deg,#EFF6FF,#EDE9FE)" : "#fff",
    cursor: "pointer", textAlign: "left", transition: "all 0.2s",
    boxShadow: active ? "0 4px 16px rgba(29,78,216,0.12)" : "0 1px 3px rgba(0,0,0,0.04)",
    fontFamily: "inherit",
  }}>
    <div style={{ fontSize: 24, marginBottom: 6 }}>{icon}</div>
    <div style={{ fontSize: 14, fontWeight: 700, color: active ? "#1D4ED8" : "#0F172A" }}>{label}</div>
    <div style={{ fontSize: 12, color: "#6B7280", marginTop: 3, lineHeight: 1.4 }}>{desc}</div>
  </button>
)

// ── Field Component ─────────────────────────────────────────────────────────
const Field = ({ label, required, error, hint, children }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
    <label style={{ fontSize: 12.5, fontWeight: 700, color: "#374151", letterSpacing: "0.02em", display: "flex", alignItems: "center", gap: 4 }}>
      {label} {required && <span style={{ color: "#EF4444" }}>*</span>}
    </label>
    {children}
    {hint && !error && <span style={{ fontSize: 11.5, color: "#94A3B8" }}>{hint}</span>}
    {error && <span style={{ fontSize: 11.5, color: "#EF4444", display: "flex", alignItems: "center", gap: 4 }}>⚠ {error}</span>}
  </div>
)

// ── Excel Preview Table ─────────────────────────────────────────────────────
function ExcelPreview({ rows, sales, onMappingChange, mapping, onRemoveRow }) {
  const headers = ["name", "phone", "category", "assignedTo"]
  const excelHeaders = rows[0] ? Object.keys(rows[0]) : []

  return (
    <div>
      {/* Column mapping */}
      <div style={{ background: "#F8FAFC", border: "1px solid #E5E7EB", borderRadius: 10, padding: "16px 18px", marginBottom: 16 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: "#374151", marginBottom: 12 }}>🗂 Column Mapping (Excel → CRM)</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))", gap: 10 }}>
          {headers.map(field => (
            <div key={field}>
              <label style={{ fontSize: 11.5, fontWeight: 700, color: "#6B7280", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 4 }}>
                {field} {field !== "category" && field !== "assignedTo" && <span style={{ color: "#EF4444" }}>*</span>}
              </label>
              <select
                value={mapping[field] || ""}
                onChange={e => onMappingChange(field, e.target.value)}
                style={selStyle}
              >
                <option value="">— skip —</option>
                {excelHeaders.map(h => <option key={h} value={h}>{h}</option>)}
              </select>
            </div>
          ))}
        </div>
      </div>

      {/* Preview */}
      <div style={{ overflowX: "auto", borderRadius: 10, border: "1px solid #E5E7EB", background: "#fff" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid #F1F5F9", background: "#F8FAFC" }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: "#374151" }}>
            📋 Preview — {rows.length} row{rows.length !== 1 ? "s" : ""}
          </span>
          <span style={{ fontSize: 12, color: "#94A3B8" }}>Showing first 10 rows</span>
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 520 }}>
          <thead>
            <tr style={{ background: "#F8FAFC" }}>
              <th style={th}>#</th>
              <th style={th}>Name</th>
              <th style={th}>Phone</th>
              <th style={th}>Category</th>
              <th style={th}>Assigned To</th>
              <th style={th}>Remove</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 10).map((row, i) => {
              const name     = mapping.name     ? row[mapping.name]     : ""
              const phone    = mapping.phone    ? row[mapping.phone]    : ""
              const category = mapping.category ? row[mapping.category] : ""
              const assignee = mapping.assignedTo ? row[mapping.assignedTo] : ""
              const hasError = !name || !phone
              return (
                <tr key={i} style={{ borderBottom: "1px solid #F1F5F9", background: hasError ? "#FFF5F5" : "" }}>
                  <td style={{ ...td, color: "#9CA3AF", fontSize: 12 }}>{i + 1}</td>
                  <td style={{ ...td, fontWeight: 600, color: name ? "#0F172A" : "#EF4444" }}>{name || "⚠ Missing"}</td>
                  <td style={{ ...td, fontFamily: "monospace", color: phone ? "#374151" : "#EF4444" }}>{phone || "⚠ Missing"}</td>
                  <td style={td}>{category || <span style={{ color: "#D1D5DB" }}>—</span>}</td>
                  <td style={td}>
                    {assignee ? (
                      <span style={{ background: "#EFF6FF", color: "#1D4ED8", padding: "2px 8px", borderRadius: 4, fontSize: 12 }}>{assignee}</span>
                    ) : <span style={{ color: "#D1D5DB" }}>Auto-assign</span>}
                  </td>
                  <td style={td}>
                    <button onClick={() => onRemoveRow(i)} style={{ background: "#FEF2F2", border: "1px solid #FECACA", color: "#DC2626", borderRadius: 5, padding: "3px 8px", fontSize: 11, cursor: "pointer" }}>✕</button>
                  </td>
                </tr>
              )
            })}
            {rows.length > 10 && (
              <tr>
                <td colSpan={6} style={{ ...td, textAlign: "center", color: "#94A3B8", fontSize: 12 }}>
                  +{rows.length - 10} more rows not shown
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const selStyle = { width: "100%", padding: "8px 10px", borderRadius: 7, border: "1.5px solid #E5E7EB", fontSize: 13, color: "#374151", outline: "none", background: "#fff", appearance: "none", backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%236B7280' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`, backgroundRepeat: "no-repeat", backgroundPosition: "right 10px center", backgroundSize: "10px", paddingRight: 28, fontFamily: "inherit" }
const th = { padding: "10px 14px", textAlign: "left", fontSize: 11, fontWeight: 700, color: "#6B7280", letterSpacing: "0.06em", textTransform: "uppercase", borderBottom: "1px solid #E5E7EB", whiteSpace: "nowrap" }
const td = { padding: "11px 14px", fontSize: 13.5, color: "#374151", verticalAlign: "middle" }

// ── Main Component ──────────────────────────────────────────────────────────
function AddClient() {
  const navigate  = useNavigate()
  const fileRef   = useRef()
  const dropRef   = useRef()
  const [sales, setSales]               = useState([])
  const [tab, setTab]                   = useState("single")   // "single" | "bulk"

  // Single form
  const [form, setForm]                 = useState({ name: "", phone: "", category: "", assignedTo: "" })
  const [errors, setErrors]             = useState({})
  const [submitting, setSubmitting]     = useState(false)
  const [successMsg, setSuccessMsg]     = useState("")

  // Bulk import
  const [excelRows, setExcelRows]       = useState([])
  const [mapping, setMapping]           = useState({ name: "", phone: "", category: "", assignedTo: "" })
  const [bulkStatus, setBulkStatus]     = useState(null)  // null | "processing" | "done" | "error"
  const [bulkResult, setBulkResult]     = useState(null)
  const [dragOver, setDragOver]         = useState(false)
  const [fileName, setFileName]         = useState("")
  const [bulkDefaultSales, setBulkDefaultSales] = useState("")

  useEffect(() => {
    API.get("/users").then(r => setSales(r.data)).catch(() => {})
  }, [])

  // ── Single form handlers ──
  const handleChange = e => {
    setForm({ ...form, [e.target.name]: e.target.value })
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: "" })
  }

  const validate = () => {
    const errs = {}
    if (!form.name.trim()) errs.name = "Client name is required"
    if (!form.phone.trim()) errs.phone = "Phone number is required"
    if (!form.assignedTo) errs.assignedTo = "Please assign a sales rep"
    return errs
  }

  const handleSubmit = async e => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setSubmitting(true)
    try {
      await API.post("/clients/add", form)
      setSuccessMsg("Client added successfully!")
      setTimeout(() => navigate("/clients"), 1400)
    } catch {
      setErrors({ submit: "Failed to add client. Please try again." })
    }
    setSubmitting(false)
  }

  // ── Excel handlers ──
  const parseExcel = (file) => {
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = e => {
      try {
        const wb   = XLSX.read(e.target.result, { type: "array" })
        const ws   = wb.Sheets[wb.SheetNames[0]]
        const data = XLSX.utils.sheet_to_json(ws, { defval: "" })
        setExcelRows(data)
        // Auto-detect column mapping
        const keys = data[0] ? Object.keys(data[0]) : []
        const find = (...candidates) => keys.find(k => candidates.some(c => k.toLowerCase().includes(c))) || ""
        setMapping({
          name:       find("name", "client", "company"),
          phone:      find("phone", "mobile", "contact", "number"),
          category:   find("category", "type", "segment"),
          assignedTo: find("assign", "sales", "rep", "owner"),
        })
        setBulkStatus(null)
        setBulkResult(null)
      } catch {
        setBulkStatus("error")
        setBulkResult({ message: "Could not parse Excel file. Make sure it's a valid .xlsx or .xls file." })
      }
    }
    reader.readAsArrayBuffer(file)
  }

  const handleFileInput = e => {
    const file = e.target.files[0]
    if (file) parseExcel(file)
  }

  const handleDrop = e => {
    e.preventDefault(); setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file && (file.name.endsWith(".xlsx") || file.name.endsWith(".xls") || file.name.endsWith(".csv"))) {
      parseExcel(file)
    }
  }

  const handleBulkImport = async () => {
    if (!mapping.name || !mapping.phone) {
      setBulkStatus("error")
      setBulkResult({ message: "Please map the Name and Phone columns before importing." })
      return
    }
    setBulkStatus("processing")
    try {
      const payload = excelRows.map(row => ({
        name:       String(row[mapping.name] || "").trim(),
        phone:      String(row[mapping.phone] || "").trim(),
        category:   mapping.category ? String(row[mapping.category] || "").trim() : "",
        assignedTo: bulkDefaultSales || "",
      })).filter(r => r.name && r.phone)

      const res = await API.post("/clients/bulk-add", { clients: payload })
      setBulkStatus("done")
      setBulkResult(res.data)
    } catch (err) {
      setBulkStatus("error")
      setBulkResult({ message: err.response?.data?.message || "Import failed. Please try again." })
    }
  }

  const downloadTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([
      ["Name", "Phone", "Category", "Notes"],
      ["Acme Corporation", "+91 98765 43210", "Enterprise", ""],
      ["TechStart Pvt Ltd","+91 87654 32109", "Startup",    ""],
    ])
    ws["!cols"] = [{ wch: 24 }, { wch: 18 }, { wch: 14 }, { wch: 20 }]
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, "Clients")
    XLSX.writeFile(wb, "crm_clients_template.xlsx")
  }

  const inputStyle = (err) => ({
    width: "100%", padding: "11px 13px", borderRadius: 9,
    border: `1.5px solid ${err ? "#EF4444" : "#E5E7EB"}`,
    fontSize: 14, color: "#111827", outline: "none",
    boxSizing: "border-box", transition: "border-color 0.15s",
    background: "#fff", fontFamily: "inherit",
  })

  return (
    <DashboardLayout>
      <style>{`
        @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes successPop{0%{transform:scale(0.8);opacity:0}60%{transform:scale(1.05)}100%{transform:scale(1);opacity:1}}
        .ac-fade{animation:fadeUp 0.3s ease both}
        .ac-tab:hover{border-color:#93C5FD !important; transform:translateY(-1px);}
        @media(max-width:640px){
          .ac-form-row{grid-template-columns:1fr !important}
          .ac-tab-row{flex-direction:column !important}
          .ac-header{flex-direction:column !important; align-items:flex-start !important; gap:12px !important}
          .ac-mapping-grid{grid-template-columns:1fr 1fr !important}
        }
        @media(max-width:380px){
          .ac-mapping-grid{grid-template-columns:1fr !important}
        }
        input:focus,select:focus{border-color:#1D4ED8 !important; box-shadow:0 0 0 3px rgba(29,78,216,0.08)}
      `}</style>

      <div style={{ fontFamily: "'DM Sans','Segoe UI',sans-serif", maxWidth: 760, margin: "0 auto" }}>

        {/* ── Header ── */}
        <div className="ac-header ac-fade" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <button onClick={() => navigate("/clients")} style={{ width: 36, height: 36, borderRadius: 9, border: "1.5px solid #E5E7EB", background: "#fff", color: "#374151", fontSize: 16, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>←</button>
            <div>
              <h1 style={{ fontSize: "clamp(18px,4vw,24px)", fontWeight: 800, color: "#0F172A", margin: 0 }}>Add Client</h1>
              <p style={{ fontSize: 13, color: "#6B7280", margin: "2px 0 0" }}>Single entry or bulk Excel import</p>
            </div>
          </div>
          <button onClick={() => navigate("/clients")} style={{ padding: "8px 16px", borderRadius: 8, border: "1.5px solid #E5E7EB", background: "#fff", color: "#374151", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
            View All Clients
          </button>
        </div>

        {/* ── Tab selector ── */}
        <div className="ac-tab-row ac-fade" style={{ display: "flex", gap: 12, marginBottom: 24, animationDelay: "0.05s" }}>
          <div className="ac-tab" style={{ flex: 1 }}>
            <TabBtn
              active={tab === "single"}
              onClick={() => setTab("single")}
              icon="👤"
              label="Add Single Client"
              desc="Manually fill in client details"
            />
          </div>
          <div className="ac-tab" style={{ flex: 1 }}>
            <TabBtn
              active={tab === "bulk"}
              onClick={() => setTab("bulk")}
              icon="📊"
              label="Bulk Import via Excel"
              desc="Upload .xlsx file to import many clients at once"
            />
          </div>
        </div>

        {/* ══════════════ SINGLE CLIENT FORM ══════════════ */}
        {tab === "single" && (
          <div className="ac-fade" style={{ animationDelay: "0.1s" }}>
            <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #E5E7EB", boxShadow: "0 2px 12px rgba(0,0,0,0.06)", overflow: "hidden" }}>

              {/* Card header */}
              <div style={{ padding: "20px 24px 18px", borderBottom: "1px solid #F1F5F9", background: "linear-gradient(135deg,#FAFBFF,#F0F4FF)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 10, background: "linear-gradient(135deg,#3B82F6,#6366F1)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>👤</div>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>New Client Details</div>
                    <div style={{ fontSize: 12.5, color: "#6B7280", marginTop: 2 }}>Fill in the information below</div>
                  </div>
                </div>
              </div>

              {/* Banners */}
              {successMsg && (
                <div style={{ margin: "20px 24px 0", padding: "14px 18px", borderRadius: 10, background: "#D1FAE5", border: "1px solid #A7F3D0", display: "flex", alignItems: "center", gap: 10, animation: "successPop 0.4s ease" }}>
                  <span style={{ fontSize: 20 }}>✅</span>
                  <span style={{ fontSize: 14, fontWeight: 600, color: "#065F46" }}>{successMsg}</span>
                </div>
              )}
              {errors.submit && (
                <div style={{ margin: "20px 24px 0", padding: "14px 18px", borderRadius: 10, background: "#FEE2E2", border: "1px solid #FECACA", display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 20 }}>⚠️</span>
                  <span style={{ fontSize: 14, fontWeight: 600, color: "#991B1B" }}>{errors.submit}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ padding: "24px" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

                  <div className="ac-form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                    <Field label="Client Name" required error={errors.name}>
                      <input type="text" name="name" value={form.name} onChange={handleChange}
                        placeholder="e.g. Acme Corporation"
                        style={inputStyle(errors.name)} />
                    </Field>
                    <Field label="Phone Number" required error={errors.phone}>
                      <input type="text" name="phone" value={form.phone} onChange={handleChange}
                        placeholder="+91 98765 43210"
                        style={{ ...inputStyle(errors.phone), fontFamily: "monospace" }} />
                    </Field>
                  </div>

                  <div className="ac-form-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                    <Field label="Category" hint="Optional — helps with filtering">
                      <select name="category" value={form.category} onChange={handleChange} style={inputStyle(false)}>
                        <option value="">Select a category</option>
                        {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </Field>
                    <Field label="Assigned Sales Rep" required error={errors.assignedTo}>
                      <select name="assignedTo" value={form.assignedTo} onChange={handleChange} style={inputStyle(errors.assignedTo)}>
                        <option value="">Select a sales rep</option>
                        {sales.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                      </select>
                    </Field>
                  </div>

                  {/* Tip */}
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "12px 14px", background: "#FFFBEB", borderRadius: 9, border: "1px solid #FDE68A" }}>
                    <span style={{ fontSize: 15 }}>💡</span>
                    <span style={{ fontSize: 13, color: "#6B7280", lineHeight: 1.5 }}>
                      New clients start with <strong style={{ color: "#374151" }}>New</strong> status. You can update their status from the Clients table after adding.
                    </span>
                  </div>

                  {/* Actions */}
                  <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 8, borderTop: "1px solid #F1F5F9" }}>
                    <button type="button" onClick={() => navigate("/clients")} style={{ padding: "10px 22px", borderRadius: 9, border: "1.5px solid #E5E7EB", background: "#fff", color: "#374151", fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                      Cancel
                    </button>
                    <button type="submit" disabled={submitting} style={{ padding: "10px 28px", borderRadius: 9, border: "none", background: submitting ? "#93C5FD" : "linear-gradient(135deg,#1D4ED8,#3B82F6)", color: "#fff", fontSize: 14, fontWeight: 700, cursor: submitting ? "not-allowed" : "pointer", fontFamily: "inherit", boxShadow: "0 4px 14px rgba(29,78,216,0.3)", display: "flex", alignItems: "center", gap: 8 }}>
                      {submitting ? (
                        <>
                          <span style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,0.4)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.7s linear infinite", flexShrink: 0 }} />
                          Adding...
                        </>
                      ) : "✓ Add Client"}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ══════════════ BULK IMPORT ══════════════ */}
        {tab === "bulk" && (
          <div className="ac-fade" style={{ display: "flex", flexDirection: "column", gap: 16, animationDelay: "0.1s" }}>

            {/* Step 1 — Download template */}
            <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #E5E7EB", overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}>
              <div style={{ padding: "16px 22px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", gap: 10, background: "#F8FAFC" }}>
                <div style={{ width: 28, height: 28, borderRadius: 7, background: "#EFF6FF", border: "1px solid #DBEAFE", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800, color: "#1D4ED8" }}>1</div>
                <span style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>Download Template</span>
              </div>
              <div style={{ padding: "16px 22px", display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <p style={{ margin: 0, fontSize: 13.5, color: "#374151", lineHeight: 1.6 }}>
                    Download the Excel template with correct column headers: <strong>Name, Phone, Category</strong>. Fill it in and upload below.
                  </p>
                </div>
                <button onClick={downloadTemplate} style={{ padding: "10px 18px", borderRadius: 9, border: "1.5px solid #DBEAFE", background: "#EFF6FF", color: "#1D4ED8", fontSize: 13.5, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 7, flexShrink: 0, fontFamily: "inherit" }}>
                  ⬇ Download Template
                </button>
              </div>
            </div>

            {/* Step 2 — Upload */}
            <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #E5E7EB", overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}>
              <div style={{ padding: "16px 22px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", gap: 10, background: "#F8FAFC" }}>
                <div style={{ width: 28, height: 28, borderRadius: 7, background: "#EFF6FF", border: "1px solid #DBEAFE", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800, color: "#1D4ED8" }}>2</div>
                <span style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>Upload Your Excel File</span>
              </div>
              <div style={{ padding: "20px 22px" }}>

                {/* Drop zone */}
                <div
                  ref={dropRef}
                  onClick={() => fileRef.current?.click()}
                  onDragOver={e => { e.preventDefault(); setDragOver(true) }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  style={{
                    border: `2px dashed ${dragOver ? "#1D4ED8" : fileName ? "#10B981" : "#D1D5DB"}`,
                    borderRadius: 12,
                    padding: "32px 20px",
                    textAlign: "center",
                    cursor: "pointer",
                    transition: "all 0.2s",
                    background: dragOver ? "#EFF6FF" : fileName ? "#F0FDF4" : "#FAFAFA",
                  }}
                >
                  <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleFileInput} style={{ display: "none" }} />
                  {fileName ? (
                    <>
                      <div style={{ fontSize: 36, marginBottom: 8 }}>✅</div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: "#065F46" }}>{fileName}</div>
                      <div style={{ fontSize: 13, color: "#6B7280", marginTop: 4 }}>{excelRows.length} rows detected · Click to change file</div>
                    </>
                  ) : (
                    <>
                      <div style={{ fontSize: 40, marginBottom: 10 }}>📂</div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: "#374151" }}>
                        {dragOver ? "Drop it here!" : "Drop your Excel file here"}
                      </div>
                      <div style={{ fontSize: 13, color: "#94A3B8", marginTop: 4 }}>or click to browse · .xlsx, .xls, .csv</div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Step 3 — Map & Preview */}
            {excelRows.length > 0 && (
              <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #E5E7EB", overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}>
                <div style={{ padding: "16px 22px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", gap: 10, background: "#F8FAFC" }}>
                  <div style={{ width: 28, height: 28, borderRadius: 7, background: "#EFF6FF", border: "1px solid #DBEAFE", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800, color: "#1D4ED8" }}>3</div>
                  <span style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>Map Columns & Preview</span>
                </div>
                <div style={{ padding: "20px 22px" }}>
                  <ExcelPreview
                    rows={excelRows}
                    sales={sales}
                    mapping={mapping}
                    onMappingChange={(field, val) => setMapping(m => ({ ...m, [field]: val }))}
                    onRemoveRow={i => setExcelRows(r => r.filter((_, idx) => idx !== i))}
                  />
                </div>
              </div>
            )}

            {/* Step 4 — Assign & Import */}
            {excelRows.length > 0 && (
              <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #E5E7EB", overflow: "hidden", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}>
                <div style={{ padding: "16px 22px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", gap: 10, background: "#F8FAFC" }}>
                  <div style={{ width: 28, height: 28, borderRadius: 7, background: "#EFF6FF", border: "1px solid #DBEAFE", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800, color: "#1D4ED8" }}>4</div>
                  <span style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>Assign & Import</span>
                </div>
                <div style={{ padding: "20px 22px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", marginBottom: 16 }}>
                    <div style={{ flex: 1, minWidth: 200 }}>
                      <label style={{ fontSize: 12.5, fontWeight: 700, color: "#374151", display: "block", marginBottom: 6 }}>Default Sales Rep (for all rows)</label>
                      <select value={bulkDefaultSales} onChange={e => setBulkDefaultSales(e.target.value)} style={{ ...selStyle, maxWidth: 280 }}>
                        <option value="">— Leave unassigned —</option>
                        {sales.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                      </select>
                    </div>
                    <div style={{ flexShrink: 0, textAlign: "right" }}>
                      <div style={{ fontSize: 13, color: "#6B7280", marginBottom: 6 }}>
                        <strong style={{ color: "#0F172A", fontSize: 18 }}>{excelRows.length}</strong> clients to import
                      </div>
                      <div style={{ fontSize: 11.5, color: "#94A3B8" }}>
                        {excelRows.filter(r => mapping.name && r[mapping.name] && mapping.phone && r[mapping.phone]).length} valid rows
                      </div>
                    </div>
                  </div>

                  {/* Status banners */}
                  {bulkStatus === "done" && bulkResult && (
                    <div style={{ padding: "14px 18px", borderRadius: 10, background: "#D1FAE5", border: "1px solid #A7F3D0", marginBottom: 14, display: "flex", alignItems: "flex-start", gap: 12, animation: "successPop 0.4s ease" }}>
                      <span style={{ fontSize: 24 }}>🎉</span>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: "#065F46" }}>Import Successful!</div>
                        <div style={{ fontSize: 13, color: "#047857", marginTop: 3 }}>
                          {bulkResult.added ?? excelRows.length} clients added successfully.
                          {bulkResult.skipped > 0 && ` ${bulkResult.skipped} rows were skipped (duplicates or missing data).`}
                        </div>
                        <button onClick={() => navigate("/clients")} style={{ marginTop: 10, padding: "7px 16px", borderRadius: 7, border: "none", background: "#10B981", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                          View Clients →
                        </button>
                      </div>
                    </div>
                  )}
                  {bulkStatus === "error" && bulkResult && (
                    <div style={{ padding: "14px 18px", borderRadius: 10, background: "#FEE2E2", border: "1px solid #FECACA", marginBottom: 14 }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "#991B1B" }}>⚠ Import Failed</div>
                      <div style={{ fontSize: 13, color: "#B91C1C", marginTop: 3 }}>{bulkResult.message}</div>
                    </div>
                  )}

                  <button
                    onClick={handleBulkImport}
                    disabled={bulkStatus === "processing" || !excelRows.length}
                    style={{
                      width: "100%", padding: "13px", borderRadius: 10, border: "none",
                      background: bulkStatus === "processing" ? "#93C5FD"
                        : "linear-gradient(135deg,#1D4ED8,#4F46E5)",
                      color: "#fff", fontSize: 15, fontWeight: 800,
                      cursor: bulkStatus === "processing" ? "not-allowed" : "pointer",
                      fontFamily: "inherit",
                      boxShadow: bulkStatus === "processing" ? "none" : "0 6px 20px rgba(29,78,216,0.3)",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
                      transition: "all 0.2s",
                    }}
                  >
                    {bulkStatus === "processing" ? (
                      <>
                        <span style={{ width: 16, height: 16, border: "2.5px solid rgba(255,255,255,0.3)", borderTopColor: "#fff", borderRadius: "50%", animation: "spin 0.7s linear infinite" }} />
                        Importing {excelRows.length} clients...
                      </>
                    ) : (
                      <>📥 Import {excelRows.length} Clients</>
                    )}
                  </button>
                </div>
              </div>
            )}

          </div>
        )}

      </div>
    </DashboardLayout>
  )
}

export default AddClient