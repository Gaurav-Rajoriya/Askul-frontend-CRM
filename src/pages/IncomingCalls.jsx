import { useEffect, useState } from "react"
import API from "../services/api"
import DashboardLayout from "../layout/DashboardLayout"

// Simple incoming call log page — socket se real-time notification milti hai DashboardLayout mein
// Ye page manually trigger karne ke liye bhi test endpoint deta hai

export default function IncomingCalls() {
  const [testPhone,  setTestPhone]  = useState("")
  const [testName,   setTestName]   = useState("")
  const [sending,    setSending]    = useState(false)
  const [msg,        setMsg]        = useState("")

  const handleTestNotify = async () => {
    if (!testPhone.trim()) return
    setSending(true)
    setMsg("")
    try {
      await API.post("/calls/incoming", { phone: testPhone, callerName: testName || undefined })
      setMsg("✅ Notification bhej di! CRM bell bajni chahiye.")
      setTimeout(() => setMsg(""), 4000)
    } catch (err) {
      setMsg("❌ " + (err.response?.data?.message || "Error"))
    }
    setSending(false)
  }

  return (
    <DashboardLayout>
      <style>{`
        @media(max-width:640px){
          .ic-grid{grid-template-columns:1fr!important}
        }
      `}</style>

      <div style={{ fontFamily:"'DM Sans',sans-serif", color:"#111827" }}>

        {/* Header */}
        <div style={{ marginBottom:28 }}>
          <h1 style={{ fontSize:"clamp(20px,4vw,26px)", fontWeight:800, color:"#0F172A", margin:0 }}>
            📲 Incoming Calls
          </h1>
          <p style={{ fontSize:13, color:"#6B7280", marginTop:4 }}>
            Real-time notification system via Socket.io
          </p>
        </div>

        <div className="ic-grid" style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>

          {/* How it works */}
          <div style={{
            background:"#fff", borderRadius:14, border:"1px solid #E5E7EB",
            padding:"24px", boxShadow:"0 2px 8px rgba(0,0,0,0.06)",
          }}>
            <h2 style={{ fontSize:16, fontWeight:800, color:"#0F172A", margin:"0 0 16px" }}>⚙️ Kaise kaam karta hai</h2>
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              {[
                { num:1, title:"Mobile pe call aaye", desc:"Koi bhi number se incoming call" },
                { num:2, title:"Webhook ya manual trigger", desc:"POST /api/calls/incoming { phone, callerName }" },
                { num:3, title:"Socket.io broadcast", desc:"Server saare connected clients ko notify karta hai" },
                { num:4, title:"CRM mein toast notification", desc:"Bell bajti hai, toast show hota hai screen pe" },
              ].map(s => (
                <div key={s.num} style={{ display:"flex", gap:12, alignItems:"flex-start" }}>
                  <div style={{
                    width:28, height:28, borderRadius:"50%", flexShrink:0,
                    background:"linear-gradient(135deg,#3B82F6,#6366F1)",
                    display:"flex", alignItems:"center", justifyContent:"center",
                    fontSize:12, fontWeight:800, color:"#fff",
                  }}>{s.num}</div>
                  <div>
                    <div style={{ fontSize:14, fontWeight:700, color:"#0F172A" }}>{s.title}</div>
                    <div style={{ fontSize:12, color:"#6B7280", marginTop:2 }}>{s.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            <div style={{
              marginTop:20, padding:"14px 16px", borderRadius:10,
              background:"#F8FAFC", border:"1px solid #E5E7EB",
            }}>
              <div style={{ fontSize:11, fontWeight:700, color:"#94A3B8", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:8 }}>API Endpoint</div>
              <code style={{
                display:"block", padding:"10px 14px", borderRadius:8,
                background:"#0F172A", color:"#93C5FD", fontSize:12,
                fontFamily:"monospace", lineHeight:1.6,
              }}>
                POST /api/calls/incoming<br/>
                {`{`}<br/>
                &nbsp;&nbsp;"phone": "+91XXXXXXXXXX",<br/>
                &nbsp;&nbsp;"callerName": "Optional Name"<br/>
                {`}`}
              </code>
            </div>
          </div>

          {/* Test Notification */}
          <div style={{
            background:"#fff", borderRadius:14, border:"1px solid #E5E7EB",
            padding:"24px", boxShadow:"0 2px 8px rgba(0,0,0,0.06)",
          }}>
            <h2 style={{ fontSize:16, fontWeight:800, color:"#0F172A", margin:"0 0 16px" }}>
              🧪 Test Notification
            </h2>
            <p style={{ fontSize:13, color:"#6B7280", marginTop:0, marginBottom:20 }}>
              Manually ek incoming call notification trigger karo — CRM mein toast aana chahiye.
            </p>

            <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
              <div>
                <label style={fl}>Phone Number *</label>
                <input
                  type="text"
                  value={testPhone}
                  onChange={e => setTestPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  style={fi}
                  onFocus={e => e.target.style.borderColor="#1D4ED8"}
                  onBlur={e => e.target.style.borderColor="#E5E7EB"}
                />
              </div>
              <div>
                <label style={fl}>Caller Name (optional)</label>
                <input
                  type="text"
                  value={testName}
                  onChange={e => setTestName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  style={fi}
                  onFocus={e => e.target.style.borderColor="#1D4ED8"}
                  onBlur={e => e.target.style.borderColor="#E5E7EB"}
                />
              </div>

              {msg && (
                <div style={{
                  padding:"10px 14px", borderRadius:8, fontSize:13, fontWeight:600,
                  background:msg.startsWith("✅")?"#D1FAE5":"#FEE2E2",
                  color:msg.startsWith("✅")?"#065F46":"#991B1B",
                }}>{msg}</div>
              )}

              <button
                onClick={handleTestNotify}
                disabled={sending || !testPhone.trim()}
                style={{
                  padding:"12px 24px", borderRadius:9, border:"none",
                  background:sending||!testPhone.trim()?"#9CA3AF":"linear-gradient(135deg,#1D4ED8,#3B82F6)",
                  color:"#fff", fontSize:14, fontWeight:700,
                  cursor:sending||!testPhone.trim()?"not-allowed":"pointer",
                  boxShadow:sending||!testPhone.trim()?"none":"0 4px 12px rgba(29,78,216,0.3)",
                }}
              >
                {sending ? "⏳ Sending..." : "📲 Send Test Notification"}
              </button>
            </div>
          </div>
        </div>

        {/* Info box */}
        <div style={{
          marginTop:20, padding:"16px 20px", borderRadius:12,
          background:"linear-gradient(135deg,#EFF6FF,#EDE9FE)",
          border:"1px solid #DBEAFE",
          display:"flex", alignItems:"flex-start", gap:12,
        }}>
          <div style={{ fontSize:20, flexShrink:0 }}>💡</div>
          <div>
            <div style={{ fontSize:14, fontWeight:700, color:"#1E40AF", marginBottom:4 }}>Mobile App Integration</div>
            <div style={{ fontSize:13, color:"#1D4ED8", lineHeight:1.6 }}>
              Agar tum apne mobile pe koi app use karte ho jo calls handle kare (jaise ek simple Android app ya Tasker automation),
              wahan se ye endpoint call karo jab bhi incoming call aaye. CRM automatically toast notification show karega
              aur assign sales person ko bhi notify karega.
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}

const fl = { fontSize:12, fontWeight:700, color:"#374151", marginBottom:6, display:"block", textTransform:"uppercase", letterSpacing:"0.06em" }
const fi = { width:"100%", padding:"10px 13px", borderRadius:8, border:"1.5px solid #E5E7EB", fontSize:14, color:"#111827", outline:"none", boxSizing:"border-box", fontFamily:"inherit", transition:"border-color 0.15s" }