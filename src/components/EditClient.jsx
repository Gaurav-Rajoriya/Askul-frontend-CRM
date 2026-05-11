import { useEffect, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import API from "../services/api"
import DashboardLayout from "../layout/DashboardLayout"

const CATEGORIES = ["Retail", "Enterprise", "SMB", "Startup", "Government", "Education", "Other"]

function EditClient() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [sales, setSales] = useState([])
  const [form, setForm] = useState({ name: "", phone: "", category: "", assignedTo: "" })
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errors, setErrors] = useState({})
  const [successMsg, setSuccessMsg] = useState("")

  const fetchClient = async () => {
    try {
      const res = await API.get(`/clients/${id}`)
      const client = res.data
      setForm({
        name: client.name || "",
        phone: client.phone || "",
        category: client.category || "",
        assignedTo: client.assignedTo?._id || client.assignedTo || ""
      })
    } catch (error) {
      console.log("Client fetch error:", error)
    }
  }

  const fetchSales = async () => {
    try {
      const res = await API.get("/users")
      setSales(res.data)
    } catch (error) {
      console.log("Sales fetch error:", error)
    }
    setLoading(false)
  }

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: "" })
  }

  const validate = () => {
    const errs = {}
    if (!form.name.trim()) errs.name = "Client name is required"
    if (!form.phone.trim()) errs.phone = "Phone number is required"
    return errs
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setSubmitting(true)
    try {
      await API.put(`/clients/${id}`, form)
      setSuccessMsg("Client updated successfully!")
      setTimeout(() => navigate("/clients"), 1200)
    } catch (error) {
      setErrors({ submit: "Update failed. Please try again." })
    }
    setSubmitting(false)
  }

  useEffect(() => { fetchClient(); fetchSales() }, [])

  const styles = getFormStyles()

  if (loading) {
    return (
      <DashboardLayout>
        <div style={styles.loadingWrap}>
          <div style={styles.spinner} />
          <span style={styles.loadingText}>Loading client data...</span>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div style={styles.page}>

        {/* Back + Breadcrumb */}
        <button style={styles.backBtn} onClick={() => navigate("/clients")}>
          <span>←</span> Back to Clients
        </button>

        <div style={styles.card}>
          {/* Card Header */}
          <div style={styles.cardHeader}>
            <div style={styles.iconWrap}>✏️</div>
            <div>
              <h2 style={styles.title}>Edit Client</h2>
              <p style={styles.subtitle}>Update the details for this client record</p>
            </div>
          </div>

          {successMsg && (
            <div style={styles.successBanner}>
              <span>✅</span> {successMsg}
            </div>
          )}
          {errors.submit && (
            <div style={styles.errorBanner}>
              <span>⚠️</span> {errors.submit}
            </div>
          )}

          <form onSubmit={handleSubmit} style={styles.form}>
            <div style={styles.row}>
              <Field label="Client Name" required error={errors.name}>
                <input
                  type="text" name="name" value={form.name}
                  onChange={handleChange} placeholder="e.g. Acme Corporation"
                  style={{ ...styles.input, ...(errors.name ? styles.inputError : {}) }}
                  onFocus={e => e.target.style.borderColor = "#1D4ED8"}
                  onBlur={e => e.target.style.borderColor = errors.name ? "#EF4444" : "#E5E7EB"}
                />
              </Field>

              <Field label="Phone Number" required error={errors.phone}>
                <input
                  type="text" name="phone" value={form.phone}
                  onChange={handleChange} placeholder="e.g. +91 98765 43210"
                  style={{ ...styles.input, ...(errors.phone ? styles.inputError : {}), fontFamily: "monospace" }}
                  onFocus={e => e.target.style.borderColor = "#1D4ED8"}
                  onBlur={e => e.target.style.borderColor = errors.phone ? "#EF4444" : "#E5E7EB"}
                />
              </Field>
            </div>

            <div style={styles.row}>
              <Field label="Category">
                <select name="category" value={form.category} onChange={handleChange} style={styles.select}>
                  <option value="">Select a category</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>

              <Field label="Assigned Sales Rep">
                <select name="assignedTo" value={form.assignedTo} onChange={handleChange} style={styles.select}>
                  <option value="">Unassigned</option>
                  {sales.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </Field>
            </div>

            <div style={styles.actions}>
              <button type="button" onClick={() => navigate("/clients")} style={styles.cancelBtn}>
                Cancel
              </button>
              <button
                type="submit" style={{ ...styles.submitBtn, opacity: submitting ? 0.7 : 1 }}
                disabled={submitting}
                onMouseEnter={e => { if (!submitting) e.currentTarget.style.background = "#1E40AF" }}
                onMouseLeave={e => e.currentTarget.style.background = "#1D4ED8"}
              >
                {submitting ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  )
}

const Field = ({ label, required, error, children }) => {
  const styles = getFormStyles()
  return (
    <div style={styles.fieldWrap}>
      <label style={styles.label}>
        {label} {required && <span style={{ color: "#EF4444" }}>*</span>}
      </label>
      {children}
      {error && <span style={styles.fieldError}>{error}</span>}
    </div>
  )
}

function getFormStyles() {
  return {
    page: { fontFamily: "'DM Sans', 'Segoe UI', sans-serif", maxWidth: 680, margin: "0 auto" },
    loadingWrap: {
      display: "flex", alignItems: "center", justifyContent: "center",
      gap: 12, padding: "80px 0", fontFamily: "'DM Sans', sans-serif",
    },
    spinner: {
      width: 20, height: 20, borderRadius: "50%",
      border: "2.5px solid #E5E7EB", borderTopColor: "#1D4ED8",
      animation: "spin 0.7s linear infinite",
    },
    loadingText: { color: "#6B7280", fontSize: 14 },
    backBtn: {
      display: "inline-flex", alignItems: "center", gap: 6,
      background: "none", border: "none", color: "#6B7280", fontSize: 13.5,
      fontWeight: 500, cursor: "pointer", padding: "0 0 18px 0",
      fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
    },
    card: {
      background: "#fff", borderRadius: 14, border: "1px solid #E5E7EB",
      boxShadow: "0 2px 8px rgba(0,0,0,0.06)", overflow: "hidden",
    },
    cardHeader: {
      display: "flex", alignItems: "center", gap: 14,
      padding: "24px 28px", borderBottom: "1px solid #F1F5F9",
      background: "#FAFBFF",
    },
    iconWrap: {
      width: 44, height: 44, borderRadius: 10,
      background: "#EFF6FF", border: "1px solid #DBEAFE",
      display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20,
    },
    title: { margin: 0, fontSize: 20, fontWeight: 700, color: "#0F172A" },
    subtitle: { margin: "3px 0 0", fontSize: 13, color: "#6B7280" },
    successBanner: {
      display: "flex", alignItems: "center", gap: 8,
      margin: "20px 28px 0", padding: "12px 16px", borderRadius: 8,
      background: "#D1FAE5", color: "#065F46", fontSize: 14, fontWeight: 500,
    },
    errorBanner: {
      display: "flex", alignItems: "center", gap: 8,
      margin: "20px 28px 0", padding: "12px 16px", borderRadius: 8,
      background: "#FEE2E2", color: "#991B1B", fontSize: 14, fontWeight: 500,
    },
    form: { padding: "24px 28px", display: "flex", flexDirection: "column", gap: 20 },
    row: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 },
    fieldWrap: { display: "flex", flexDirection: "column", gap: 6 },
    label: { fontSize: 13, fontWeight: 600, color: "#374151", letterSpacing: "0.01em" },
    input: {
      width: "100%", padding: "10px 13px", borderRadius: 8,
      border: "1.5px solid #E5E7EB", fontSize: 14, color: "#111827",
      outline: "none", boxSizing: "border-box", transition: "border-color 0.15s",
      background: "#fff",
    },
    inputError: { borderColor: "#EF4444" },
    select: {
      width: "100%", padding: "10px 34px 10px 13px", borderRadius: 8,
      border: "1.5px solid #E5E7EB", fontSize: 14, color: "#374151",
      outline: "none", boxSizing: "border-box", background: "#fff",
      appearance: "none",
      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%236B7280' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`,
      backgroundRepeat: "no-repeat", backgroundPosition: "right 12px center",
    },
    fieldError: { fontSize: 12, color: "#EF4444", marginTop: 2 },
    actions: {
      display: "flex", justifyContent: "flex-end", gap: 10,
      paddingTop: 8, borderTop: "1px solid #F1F5F9", marginTop: 4,
    },
    cancelBtn: {
      padding: "10px 20px", borderRadius: 8, border: "1.5px solid #E5E7EB",
      background: "#fff", color: "#374151", fontSize: 14, fontWeight: 600,
      cursor: "pointer", fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
    },
    submitBtn: {
      padding: "10px 24px", borderRadius: 8, border: "none",
      background: "#1D4ED8", color: "#fff", fontSize: 14, fontWeight: 600,
      cursor: "pointer", transition: "background 0.15s",
      fontFamily: "'DM Sans', 'Segoe UI', sans-serif",
    },
  }
}

export default EditClient