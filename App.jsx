import { useState, useEffect, useRef } from "react";

// ── Palette ───────────────────────────────────────────────────────────────────
const C = {
  dark:   "#3E2522",
  mid:    "#8C6E63",
  sand:   "#D3A376",
  cream:  "#FFE0B2",
  white:  "#FFF2DF",
  text:   "#3E2522",
  muted:  "#8C6E63",
  border: "#D3A376",
  green:  "#4CAF50",
  red:    "#b0413e",
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function addDays(date, days) { const d = new Date(date); d.setDate(d.getDate() + days); return d; }
function fmt(date) { return new Date(date).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" }); }
function fmtTime(t) { const [h, m] = t.split(":"); const hour = parseInt(h); return `${hour > 12 ? hour - 12 : hour || 12}:${m} ${hour >= 12 ? "PM" : "AM"}`; }

const KEYS = { clients: "astro_clients", sheetUrl: "astro_sheet_url" };
const load  = (k) => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const loadS = (k) => localStorage.getItem(k) || "";
const save  = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const saveS = (k, v) => localStorage.setItem(k, v);

// ── Google Sheets Sync ────────────────────────────────────────────────────────
async function syncToSheet(url, clients) {
  if (!url) return { ok: false, msg: "No Google Sheet URL configured" };
  try {
    await fetch(url, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "syncClients", clients }),
    });
    return { ok: true, msg: "Synced to Google Sheets ✅" };
  } catch (e) {
    return { ok: false, msg: "Sync failed: " + e.message };
  }
}

async function addToSheet(url, client) {
  if (!url) return;
  try {
    await fetch(url, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "addClient", client }),
    });
  } catch (_) {}
}

// ── Message Generators ────────────────────────────────────────────────────────
function appointmentMsg(client, date, time) {
  return `🙏 Namaste ${client.name},\n\nYour consultation appointment has been confirmed.\n\n📅 Date: ${fmt(date)}\n⏰ Time: ${fmtTime(time)}\n👤 Astrologer: Pt. [Father's Name]\n📍 [Venue / Online Link]\n\nPlease be on time. For any changes, contact us in advance.\n\nWith blessings,\nSri Maha Shiva Thullaya Nadi Jyothishalayam\n☎️ [Phone Number]`;
}
function poojaScheduleMsg(client, poojaName, startDate, mandals) {
  const lines = Array.from({ length: mandals }, (_, i) => {
    const s = addDays(startDate, i * 48); const e = addDays(s, 47);
    return `   Mandal ${i + 1}: ${fmt(s)} → ${fmt(e)}`;
  });
  return `🙏 Namaste ${client.name},\n\nYou have been enrolled for *${poojaName}*.\n\n📿 Total Mandals: ${mandals}\n📅 Pooja Schedule:\n${lines.join("\n")}\n\n🔔 Payment reminders will be sent before each mandal.\n\nWith divine blessings,\nSri Maha Shiva Thullaya Nadi Jyothishalayam\n☎️ [Phone Number]`;
}
function poojaReminderMsg(client, poojaName, mandal, dueDate, amount) {
  return `🙏 Namaste ${client.name},\n\n🔔 *Payment Reminder — ${poojaName}*\n\nMandal ${mandal} is approaching.\n\n💰 Amount Due: ₹${amount}\n📅 Due Date: ${fmt(dueDate)}\n\nPlease make the payment at the earliest to ensure uninterrupted pooja.\n\nWith blessings,\nSri Maha Shiva Thullaya Nadi Jyothishalayam\n☎️ [Phone Number]`;
}
function marketingMsg(type, title, details) {
  const icons = { class: "🎓", book: "📖", event: "✨", offer: "🌟" };
  return `${icons[type] || "🙏"} *${title}*\n\n${details}\n\n📞 To register / order, contact:\n☎️ [Phone Number]\n🌐 [Website if any]\n\nWith blessings,\nSri Maha Shiva Thullaya Nadi Jyothishalayam`;
}

function openWhatsApp(phone, msg) {
  window.open(`https://wa.me/91${phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`, "_blank");
}

// ── UI Primitives ─────────────────────────────────────────────────────────────
function Toast({ msg, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t); }, []);
  return (
    <div style={{ position:"fixed", bottom:28, right:28, background:C.dark, color:C.white, padding:"12px 22px", borderRadius:12, fontWeight:700, zIndex:999, boxShadow:"0 8px 32px #3E252244", maxWidth:300 }}>
      {msg}
    </div>
  );
}

function Section({ title, icon, children }) {
  return (
    <div style={{ background:"#fff8f0", borderRadius:18, padding:24, marginBottom:22, border:`1px solid ${C.sand}55`, boxShadow:"0 2px 16px #D3A37618" }}>
      <h2 style={{ color:C.dark, fontFamily:"'Playfair Display', serif", fontSize:19, marginBottom:18, display:"flex", gap:10, alignItems:"center", borderBottom:`2px solid ${C.cream}`, paddingBottom:12 }}>
        <span style={{ fontSize:21 }}>{icon}</span>{title}
      </h2>
      {children}
    </div>
  );
}

function Input({ label, ...props }) {
  return (
    <div style={{ marginBottom:13 }}>
      {label && <label style={{ display:"block", color:C.muted, fontSize:11, marginBottom:5, fontWeight:700, letterSpacing:1.2, textTransform:"uppercase" }}>{label}</label>}
      <input {...props} style={{ width:"100%", background:C.cream, border:`1.5px solid ${C.border}`, borderRadius:9, padding:"10px 14px", color:C.text, fontSize:15, outline:"none", boxSizing:"border-box", fontFamily:"inherit", ...props.style }} />
    </div>
  );
}

function Select({ label, children, ...props }) {
  return (
    <div style={{ marginBottom:13 }}>
      {label && <label style={{ display:"block", color:C.muted, fontSize:11, marginBottom:5, fontWeight:700, letterSpacing:1.2, textTransform:"uppercase" }}>{label}</label>}
      <select {...props} style={{ width:"100%", background:C.cream, border:`1.5px solid ${C.border}`, borderRadius:9, padding:"10px 14px", color:C.text, fontSize:15, outline:"none", boxSizing:"border-box", fontFamily:"inherit" }}>
        {children}
      </select>
    </div>
  );
}

function Btn({ children, color, onClick, small, disabled }) {
  const bg = color || C.dark;
  return (
    <button onClick={onClick} disabled={disabled} style={{ background: disabled ? C.mid : bg, color: bg === C.sand ? C.dark : C.white, border:"none", borderRadius:9, padding: small ? "7px 14px" : "11px 22px", fontWeight:700, fontSize: small ? 13 : 15, cursor: disabled ? "not-allowed" : "pointer", marginRight:8, marginTop:4, fontFamily:"inherit", opacity: disabled ? 0.6 : 1 }}>
      {children}
    </button>
  );
}

function MsgBox({ msg, phone }) {
  const [copied, setCopied] = useState(false);
  if (!msg) return null;
  return (
    <div style={{ background:C.cream, border:`1.5px solid ${C.sand}`, borderRadius:12, padding:16, marginTop:14 }}>
      <pre style={{ color:C.dark, fontSize:13.5, whiteSpace:"pre-wrap", margin:0, fontFamily:"inherit", lineHeight:1.7 }}>{msg}</pre>
      <div style={{ marginTop:12, display:"flex", flexWrap:"wrap", gap:8 }}>
        <Btn small color={C.mid} onClick={() => { navigator.clipboard.writeText(msg); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>
          {copied ? "✅ Copied!" : "📋 Copy"}
        </Btn>
        {phone && <Btn small color={C.green} onClick={() => openWhatsApp(phone, msg)}>💬 Open in WhatsApp</Btn>}
      </div>
    </div>
  );
}

// ── Client Search ─────────────────────────────────────────────────────────────
function ClientSearch({ clients, selectedId, onSelect, label = "🔍 Search Client" }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef();
  const selected = clients.find(c => c.id === selectedId);

  useEffect(() => { setQuery(selected ? selected.name : ""); }, [selectedId]);
  useEffect(() => {
    function h(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const filtered = query.trim()
    ? clients.filter(c => c.name.toLowerCase().includes(query.toLowerCase()) || c.phone.includes(query))
    : clients;

  return (
    <div ref={ref} style={{ marginBottom:16, position:"relative" }}>
      <label style={{ display:"block", color:C.muted, fontSize:11, marginBottom:6, fontWeight:700, letterSpacing:1.2, textTransform:"uppercase" }}>{label}</label>
      <div style={{ position:"relative" }}>
        <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", fontSize:15, pointerEvents:"none" }}>🔍</span>
        <input value={query}
          onChange={e => { setQuery(e.target.value); setOpen(true); if (selected) onSelect(null); }}
          onFocus={() => setOpen(true)}
          placeholder="Type name or phone number..."
          style={{ width:"100%", background:C.cream, border:`1.5px solid ${open ? C.dark : C.border}`, borderRadius: selected ? "10px 10px 0 0" : 10, padding:"11px 36px 11px 36px", color:C.text, fontSize:15, outline:"none", boxSizing:"border-box", fontFamily:"inherit" }} />
        {query && <span onClick={() => { onSelect(null); setQuery(""); setOpen(true); }} style={{ position:"absolute", right:12, top:"50%", transform:"translateY(-50%)", cursor:"pointer", color:C.mid, fontSize:20 }}>×</span>}
      </div>
      {selected && (
        <div style={{ background:"#f5e6d0", border:`1.5px solid ${C.sand}`, borderTop:"none", borderRadius:"0 0 10px 10px", padding:"10px 14px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <div>
            <div style={{ color:C.dark, fontWeight:700, fontSize:15 }}>✅ {selected.name}</div>
            <div style={{ color:C.muted, fontSize:13, marginTop:2 }}>📱 {selected.phone}{selected.dob ? `  •  🎂 ${fmt(selected.dob)}` : ""}</div>
            {selected.notes && <div style={{ color:C.mid, fontSize:12, marginTop:2 }}>📝 {selected.notes}</div>}
          </div>
          <span onClick={() => { onSelect(null); setQuery(""); setOpen(true); }} style={{ color:C.mid, cursor:"pointer", fontSize:20, paddingLeft:12 }}>×</span>
        </div>
      )}
      {open && !selected && (
        <div style={{ position:"absolute", top:"100%", left:0, right:0, background:C.white, border:`1.5px solid ${C.sand}`, borderTop:"none", borderRadius:"0 0 10px 10px", zIndex:200, maxHeight:240, overflowY:"auto", boxShadow:"0 12px 32px #3E252222" }}>
          {filtered.length === 0
            ? <div style={{ padding:"14px 16px", color:C.muted, fontSize:14, textAlign:"center" }}>😔 No clients found</div>
            : filtered.map((c, i) => (
              <div key={c.id} onClick={() => { onSelect(c); setQuery(c.name); setOpen(false); }}
                style={{ padding:"11px 16px", cursor:"pointer", borderBottom: i < filtered.length-1 ? `1px solid ${C.cream}` : "none", display:"flex", justifyContent:"space-between", alignItems:"center" }}
                onMouseEnter={e => e.currentTarget.style.background = C.cream}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                <div>
                  <div style={{ color:C.dark, fontWeight:700, fontSize:15 }}>{c.name}</div>
                  <div style={{ color:C.muted, fontSize:12, marginTop:2 }}>📱 {c.phone}</div>
                </div>
                <span style={{ color:C.sand, fontSize:20 }}>›</span>
              </div>
            ))
          }
          <div style={{ padding:"6px 14px", color:C.muted, fontSize:11, borderTop:`1px solid ${C.cream}`, textAlign:"right" }}>{filtered.length} client{filtered.length !== 1 ? "s" : ""}</div>
        </div>
      )}
    </div>
  );
}

// ── Google Sheets Settings Tab ────────────────────────────────────────────────
function SettingsTab({ sheetUrl, setSheetUrl, clients, toast }) {
  const [url, setUrl] = useState(sheetUrl);
  const [syncing, setSyncing] = useState(false);
  const [status, setStatus] = useState("");

  function saveUrl() {
    if (!url.trim()) return toast("Please paste the Google Sheet URL");
    saveS(KEYS.sheetUrl, url.trim());
    setSheetUrl(url.trim());
    toast("URL saved! ✅");
    setStatus("");
  }

  async function doSync() {
    if (!sheetUrl) return toast("Save the URL first");
    setSyncing(true);
    setStatus("Syncing...");
    const result = await syncToSheet(sheetUrl, clients);
    setSyncing(false);
    setStatus(result.msg);
    toast(result.msg);
  }

  const SCRIPT = `// Paste this in Google Apps Script (script.google.com)
function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Clients")
    || SpreadsheetApp.getActiveSpreadsheet().insertSheet("Clients");

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["ID","Name","Phone","Email","Date of Birth","Notes","Added On"]);
  }

  if (data.action === "addClient") {
    var c = data.client;
    sheet.appendRow([c.id, c.name, c.phone, c.email||"", c.dob||"", c.notes||"", c.createdAt]);
  }

  if (data.action === "syncClients") {
    sheet.clearContents();
    sheet.appendRow(["ID","Name","Phone","Email","Date of Birth","Notes","Added On"]);
    data.clients.forEach(function(c) {
      sheet.appendRow([c.id, c.name, c.phone, c.email||"", c.dob||"", c.notes||"", c.createdAt]);
    });
  }

  return ContentService.createTextOutput(JSON.stringify({status:"ok"}))
    .setMimeType(ContentService.MimeType.JSON);
}`;

  return (
    <>
      <Section title="Google Sheets Setup" icon="📊">
        {/* Status badge */}
        <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:20, padding:"12px 16px", background: sheetUrl ? "#e8f5e9" : C.cream, borderRadius:10, border:`1px solid ${sheetUrl ? "#a5d6a7" : C.sand}` }}>
          <span style={{ fontSize:22 }}>{sheetUrl ? "✅" : "⚠️"}</span>
          <div>
            <div style={{ fontWeight:700, color: sheetUrl ? "#2e7d32" : C.dark, fontSize:14 }}>
              {sheetUrl ? "Google Sheets Connected" : "Not Connected Yet"}
            </div>
            <div style={{ color:C.muted, fontSize:12, marginTop:2 }}>
              {sheetUrl ? "Client data will auto-save to your Google Sheet" : "Follow the steps below to connect"}
            </div>
          </div>
        </div>

        {/* Step 1 */}
        <div style={{ background:C.cream, borderRadius:12, padding:16, marginBottom:14 }}>
          <div style={{ fontWeight:700, color:C.dark, fontSize:15, marginBottom:8 }}>📋 Step 1 — Copy this Google Apps Script</div>
          <pre style={{ background:C.dark, color:C.sand, padding:14, borderRadius:9, fontSize:11.5, overflowX:"auto", whiteSpace:"pre-wrap", margin:0, lineHeight:1.6 }}>{SCRIPT}</pre>
          <Btn small color={C.mid} onClick={() => { navigator.clipboard.writeText(SCRIPT); toast("Script copied!"); }} style={{ marginTop:10 }}>📋 Copy Script</Btn>
        </div>

        {/* Step 2 */}
        <div style={{ background:C.cream, borderRadius:12, padding:16, marginBottom:14 }}>
          <div style={{ fontWeight:700, color:C.dark, fontSize:15, marginBottom:10 }}>🌐 Step 2 — Deploy in Google Apps Script</div>
          {[
            "Go to script.google.com and click '+ New project'",
            "Delete any existing code and paste the script above",
            "Click 'Deploy' → 'New deployment' → Type: Web App",
            "Set 'Execute as' → Me, 'Who has access' → Anyone",
            "Click Deploy → Copy the Web App URL",
            "Paste that URL below and click Save",
          ].map((s, i) => (
            <div key={i} style={{ display:"flex", gap:10, alignItems:"flex-start", marginBottom:8 }}>
              <div style={{ background:C.dark, color:C.sand, borderRadius:"50%", width:22, height:22, display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, fontWeight:700, flexShrink:0 }}>{i+1}</div>
              <div style={{ color:C.text, fontSize:14, lineHeight:1.5 }}>{s}</div>
            </div>
          ))}
        </div>

        {/* Step 3 — URL input */}
        <div style={{ background:C.cream, borderRadius:12, padding:16 }}>
          <div style={{ fontWeight:700, color:C.dark, fontSize:15, marginBottom:10 }}>🔗 Step 3 — Paste your Web App URL</div>
          <Input
            placeholder="https://script.google.com/macros/s/YOUR_ID/exec"
            value={url}
            onChange={e => setUrl(e.target.value)}
          />
          <Btn onClick={saveUrl}>💾 Save URL</Btn>
          {sheetUrl && (
            <Btn color={C.green} onClick={doSync} disabled={syncing}>
              {syncing ? "⏳ Syncing..." : `🔄 Sync All ${clients.length} Clients Now`}
            </Btn>
          )}
          {status && <div style={{ marginTop:10, color: status.includes("failed") ? C.red : "#2e7d32", fontSize:13, fontWeight:600 }}>{status}</div>}
        </div>
      </Section>

      {/* Info card */}
      <Section title="What gets saved to Google Sheets?" icon="ℹ️">
        {[
          ["👤 Client Name", "Full name as entered"],
          ["📱 Phone Number", "Mobile number"],
          ["✉️ Email", "If provided"],
          ["🎂 Date of Birth", "If provided"],
          ["📝 Notes", "Special notes"],
          ["🕒 Added On", "Date client was added"],
        ].map(([k, v]) => (
          <div key={k} style={{ display:"flex", justifyContent:"space-between", padding:"8px 0", borderBottom:`1px solid ${C.cream}`, fontSize:14 }}>
            <span style={{ color:C.dark, fontWeight:600 }}>{k}</span>
            <span style={{ color:C.muted }}>{v}</span>
          </div>
        ))}
        <div style={{ marginTop:14, padding:12, background:C.cream, borderRadius:9, color:C.mid, fontSize:13 }}>
          💡 New clients are automatically saved to Google Sheets when added. Use "Sync All" to upload existing clients.
        </div>
      </Section>
    </>
  );
}

// ── Appointment Tab ───────────────────────────────────────────────────────────
function AppointmentTab({ clients, toast }) {
  const [sel, setSel] = useState(null);
  const [form, setForm] = useState({ date:"", time:"" });
  const [msg, setMsg] = useState("");
  function generate() {
    if (!sel) return toast("Please select a client first");
    if (!form.date || !form.time) return toast("Please fill date and time");
    setMsg(appointmentMsg(sel, form.date, form.time));
  }
  return (
    <Section title="Book Appointment" icon="📅">
      <ClientSearch clients={clients} selectedId={sel?.id} onSelect={c => { setSel(c); setMsg(""); }} label="🔍 Search Client by Name or Phone" />
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
        <Input label="Appointment Date" type="date" value={form.date} onChange={e => setForm({...form, date:e.target.value})} />
        <Input label="Appointment Time" type="time" value={form.time} onChange={e => setForm({...form, time:e.target.value})} />
      </div>
      <Btn onClick={generate}>⚡ Generate Message</Btn>
      <MsgBox msg={msg} phone={sel?.phone} />
    </Section>
  );
}

// ── Pooja Tab ─────────────────────────────────────────────────────────────────
function PoojaTab({ clients, toast }) {
  const [eS, setES] = useState(null);
  const [eF, setEF] = useState({ poojaName:"", startDate:"", mandals:"4" });
  const [sMsg, setSMsg] = useState("");
  const [rS, setRS] = useState(null);
  const [rF, setRF] = useState({ poojaName:"", mandal:"1", dueDate:"", amount:"" });
  const [rMsg, setRMsg] = useState("");

  return (
    <>
      <Section title="Pooja Enrollment" icon="📿">
        <ClientSearch clients={clients} selectedId={eS?.id} onSelect={c => { setES(c); setSMsg(""); }} label="🔍 Search Client by Name or Phone" />
        <Input label="Pooja Name" placeholder="e.g. Ganesh Pooja, Satyanarayan Katha" value={eF.poojaName} onChange={e => setEF({...eF, poojaName:e.target.value})} />
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
          <Input label="Start Date" type="date" value={eF.startDate} onChange={e => setEF({...eF, startDate:e.target.value})} />
          <Select label="Number of Mandals" value={eF.mandals} onChange={e => setEF({...eF, mandals:e.target.value})}>
            {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n} Mandal{n>1?"s":""}</option>)}
          </Select>
        </div>
        <Btn onClick={() => { if (!eS) return toast("Select a client"); if (!eF.poojaName||!eF.startDate) return toast("Fill pooja name and start date"); setSMsg(poojaScheduleMsg(eS, eF.poojaName, eF.startDate, parseInt(eF.mandals))); }}>⚡ Generate Schedule Message</Btn>
        <MsgBox msg={sMsg} phone={eS?.phone} />
      </Section>

      <Section title="Payment Reminder" icon="💰">
        <ClientSearch clients={clients} selectedId={rS?.id} onSelect={c => { setRS(c); setRMsg(""); }} label="🔍 Search Client by Name or Phone" />
        <Input label="Pooja Name" placeholder="e.g. Ganesh Pooja" value={rF.poojaName} onChange={e => setRF({...rF, poojaName:e.target.value})} />
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:12 }}>
          <Select label="Mandal No." value={rF.mandal} onChange={e => setRF({...rF, mandal:e.target.value})}>
            {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n}</option>)}
          </Select>
          <Input label="Due Date" type="date" value={rF.dueDate} onChange={e => setRF({...rF, dueDate:e.target.value})} />
          <Input label="Amount (₹)" type="number" placeholder="5000" value={rF.amount} onChange={e => setRF({...rF, amount:e.target.value})} />
        </div>
        <Btn onClick={() => { if (!rS) return toast("Select a client"); if (!rF.poojaName||!rF.dueDate||!rF.amount) return toast("Fill all fields"); setRMsg(poojaReminderMsg(rS, rF.poojaName, rF.mandal, rF.dueDate, rF.amount)); }}>⚡ Generate Reminder</Btn>
        <MsgBox msg={rMsg} phone={rS?.phone} />
      </Section>
    </>
  );
}

// ── Marketing Tab ─────────────────────────────────────────────────────────────
function MarketingTab({ clients, toast }) {
  const [form, setForm] = useState({ type:"class", title:"", details:"" });
  const [msg, setMsg] = useState("");
  const [selected, setSelected] = useState([]);

  return (
    <Section title="Marketing Campaign" icon="📢">
      <Select label="Campaign Type" value={form.type} onChange={e => setForm({...form, type:e.target.value})}>
        <option value="class">🎓 Spiritual Class</option>
        <option value="book">📖 Book / Publication</option>
        <option value="event">✨ Special Event</option>
        <option value="offer">🌟 Special Offer</option>
      </Select>
      <Input label="Title" placeholder="e.g. Astrology Foundation Course — Batch 5" value={form.title} onChange={e => setForm({...form, title:e.target.value})} />
      <div style={{ marginBottom:14 }}>
        <label style={{ display:"block", color:C.muted, fontSize:11, marginBottom:5, fontWeight:700, letterSpacing:1.2, textTransform:"uppercase" }}>Details</label>
        <textarea value={form.details} onChange={e => setForm({...form, details:e.target.value})}
          placeholder="Dates, fees, topics, how to register..."
          style={{ width:"100%", background:C.cream, border:`1.5px solid ${C.border}`, borderRadius:9, padding:"10px 14px", color:C.text, fontSize:15, minHeight:90, resize:"vertical", boxSizing:"border-box", outline:"none", fontFamily:"inherit" }} />
      </div>
      <Btn onClick={() => { if (!form.title||!form.details) return toast("Fill title and details"); setMsg(marketingMsg(form.type, form.title, form.details)); }}>⚡ Generate Campaign Message</Btn>
      <MsgBox msg={msg} />
      {clients.length > 0 && msg && (
        <div style={{ marginTop:18 }}>
          <p style={{ color:C.muted, fontSize:13, marginBottom:10 }}>Select clients (empty = all {clients.length}):</p>
          <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginBottom:12 }}>
            {clients.map(c => (
              <div key={c.id} onClick={() => setSelected(s => s.includes(c.id) ? s.filter(x=>x!==c.id) : [...s,c.id])}
                style={{ padding:"6px 14px", borderRadius:20, background: selected.includes(c.id) ? C.dark : C.cream, color: selected.includes(c.id) ? C.white : C.text, border:`1px solid ${selected.includes(c.id) ? C.dark : C.border}`, cursor:"pointer", fontSize:13, fontWeight:600 }}>
                {c.name}
              </div>
            ))}
          </div>
          <Btn color={C.green} onClick={() => { const t = selected.length ? clients.filter(c=>selected.includes(c.id)) : clients; t.forEach((c,i)=>setTimeout(()=>openWhatsApp(c.phone,msg),i*600)); toast(`Opening WhatsApp for ${t.length} clients`); }}>
            💬 Send to {selected.length || clients.length} via WhatsApp
          </Btn>
        </div>
      )}
    </Section>
  );
}

// ── Clients Tab ───────────────────────────────────────────────────────────────
function ClientsTab({ clients, setClients, sheetUrl, toast }) {
  const [form, setForm] = useState({ name:"", phone:"", email:"", dob:"", notes:"" });
  const [search, setSearch] = useState("");

  async function addClient() {
    if (!form.name || !form.phone) return toast("Name and phone required");
    const newClient = { ...form, id: Date.now().toString(), createdAt: new Date().toISOString() };
    const updated = [...clients, newClient];
    setClients(updated);
    save(KEYS.clients, updated);
    setForm({ name:"", phone:"", email:"", dob:"", notes:"" });
    toast("Client added! ✅");
    // Auto-sync to Google Sheets
    if (sheetUrl) {
      await addToSheet(sheetUrl, newClient);
      toast("Client added & saved to Google Sheets! ✅");
    }
  }

  function deleteClient(id) {
    const updated = clients.filter(c => c.id !== id);
    setClients(updated);
    save(KEYS.clients, updated);
    toast("Client removed");
  }

  const filtered = clients.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search)
  );

  return (
    <>
      <Section title="Add New Client" icon="👤">
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
          <Input label="Full Name *" placeholder="Ramesh Sharma" value={form.name} onChange={e => setForm({...form, name:e.target.value})} />
          <Input label="Phone *" placeholder="9876543210" value={form.phone} onChange={e => setForm({...form, phone:e.target.value})} />
          <Input label="Email" placeholder="ramesh@email.com" value={form.email} onChange={e => setForm({...form, email:e.target.value})} />
          <Input label="Date of Birth" type="date" value={form.dob} onChange={e => setForm({...form, dob:e.target.value})} />
        </div>
        <Input label="Notes" placeholder="Any special notes..." value={form.notes} onChange={e => setForm({...form, notes:e.target.value})} />
        <Btn onClick={addClient}>➕ Add Client</Btn>
        {sheetUrl && <span style={{ fontSize:12, color:C.green, fontWeight:600, marginLeft:8 }}>📊 Auto-syncs to Google Sheets</span>}
      </Section>

      <Section title={`All Clients (${clients.length})`} icon="👥">
        <div style={{ position:"relative", marginBottom:14 }}>
          <span style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", pointerEvents:"none" }}>🔍</span>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or phone..."
            style={{ width:"100%", background:C.cream, border:`1.5px solid ${C.border}`, borderRadius:9, padding:"10px 14px 10px 38px", color:C.text, fontSize:15, outline:"none", boxSizing:"border-box", fontFamily:"inherit" }} />
        </div>
        {filtered.length === 0 && <p style={{ color:C.muted, textAlign:"center", padding:20 }}>No clients found</p>}
        {filtered.map(c => (
          <div key={c.id} style={{ background:C.cream, borderRadius:12, padding:14, marginBottom:10, display:"flex", justifyContent:"space-between", alignItems:"flex-start", border:`1px solid ${C.sand}55` }}>
            <div>
              <div style={{ color:C.dark, fontWeight:700, fontSize:16 }}>{c.name}</div>
              <div style={{ color:C.muted, fontSize:13, marginTop:3 }}>📱 {c.phone}{c.email ? `  •  ✉️ ${c.email}` : ""}</div>
              {c.dob && <div style={{ color:C.muted, fontSize:12, marginTop:2 }}>🎂 {fmt(c.dob)}</div>}
              {c.notes && <div style={{ color:C.mid, fontSize:12, marginTop:4 }}>📝 {c.notes}</div>}
            </div>
            <div style={{ display:"flex", gap:8 }}>
              <Btn small color={C.green} onClick={() => openWhatsApp(c.phone, `🙏 Namaste ${c.name},`)}>💬</Btn>
              <Btn small color={C.red} onClick={() => deleteClient(c.id)}>🗑</Btn>
            </div>
          </div>
        ))}
      </Section>
    </>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
const TABS = [
  { id:"clients",     label:"👥 Clients" },
  { id:"appointment", label:"📅 Appointment" },
  { id:"pooja",       label:"📿 Pooja" },
  { id:"marketing",   label:"📢 Marketing" },
  { id:"settings",    label:"⚙️ Sheets" },
];

export default function App() {
  const [tab, setTab]           = useState("clients");
  const [clients, setClients]   = useState(() => load(KEYS.clients));
  const [sheetUrl, setSheetUrl] = useState(() => loadS(KEYS.sheetUrl));
  const [toastMsg, setToastMsg] = useState("");
  const toast = (msg) => setToastMsg(msg);

  return (
    <div style={{ minHeight:"100vh", background:C.white, fontFamily:"'Lato', sans-serif", color:C.text }}>
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;1,600&family=Lato:wght@400;600;700&display=swap" rel="stylesheet" />

      {/* Header */}
      <div style={{ background:C.dark, borderBottom:`4px solid ${C.sand}` }}>
        <div style={{ maxWidth:720, margin:"0 auto" }}>
          <div style={{ padding:"20px 24px 14px", display:"flex", alignItems:"center", gap:16 }}>
            <div style={{ fontSize:44, lineHeight:1 }}>🕉️</div>
            <div>
              <div style={{ color:C.sand, fontSize:10, fontWeight:700, letterSpacing:2.5, textTransform:"uppercase", marginBottom:4 }}>Sri Maha Shiva Thullaya</div>
              <h1 style={{ fontFamily:"'Playfair Display', serif", fontSize:20, color:C.white, margin:0, lineHeight:1.2 }}>Nadi Jyothishalayam</h1>
              <div style={{ color:C.mid, fontSize:11, marginTop:4 }}>Client & Message Management</div>
            </div>
            {sheetUrl && <div style={{ marginLeft:"auto", background:"#1b5e20", color:"#a5d6a7", padding:"4px 10px", borderRadius:20, fontSize:11, fontWeight:700 }}>📊 Sheets Connected</div>}
          </div>
          <div style={{ height:1, background:`linear-gradient(90deg, transparent, ${C.sand}, transparent)`, margin:"0 24px" }} />
          <div style={{ display:"flex", gap:2, padding:"8px 16px 0", overflowX:"auto" }}>
            {TABS.map(t => (
              <button key={t.id} onClick={() => setTab(t.id)} style={{
                padding:"9px 13px", border:"none", borderRadius:"8px 8px 0 0",
                cursor:"pointer", fontSize:12, fontWeight:700, whiteSpace:"nowrap",
                background: tab === t.id ? C.white : "transparent",
                color: tab === t.id ? C.dark : C.mid,
                borderBottom: tab === t.id ? `3px solid ${C.sand}` : "3px solid transparent",
                fontFamily:"inherit"
              }}>{t.label}</button>
            ))}
          </div>
        </div>
      </div>

      {/* Om strip */}
      <div style={{ background:C.sand, padding:"5px 0", textAlign:"center", fontSize:11, color:C.dark, fontWeight:700, letterSpacing:3 }}>
        ॐ नमः शिवाय  •  OM NAMAH SHIVAYA  •  ॐ नमः शिवाय
      </div>

      {/* Content */}
      <div style={{ maxWidth:720, margin:"0 auto", padding:"24px 16px" }}>
        {tab === "clients"     && <ClientsTab clients={clients} setClients={setClients} sheetUrl={sheetUrl} toast={toast} />}
        {tab === "appointment" && <AppointmentTab clients={clients} toast={toast} />}
        {tab === "pooja"       && <PoojaTab clients={clients} toast={toast} />}
        {tab === "marketing"   && <MarketingTab clients={clients} toast={toast} />}
        {tab === "settings"    && <SettingsTab sheetUrl={sheetUrl} setSheetUrl={setSheetUrl} clients={clients} toast={toast} />}

        {clients.length === 0 && tab !== "clients" && tab !== "settings" && (
          <div style={{ textAlign:"center", padding:48, color:C.muted }}>
            <div style={{ fontSize:44, marginBottom:14 }}>🙏</div>
            <p style={{ fontSize:16 }}>No clients yet.<br />Go to <strong style={{ color:C.dark }}>Clients</strong> tab to add your first client.</p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{ textAlign:"center", padding:"18px 16px", borderTop:`2px solid ${C.cream}`, color:C.mid, fontSize:12 }}>
        🔱 Sri Maha Shiva Thullaya Nadi Jyothishalayam
      </div>

      {toastMsg && <Toast msg={toastMsg} onClose={() => setToastMsg("")} />}
    </div>
  );
}
