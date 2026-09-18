import React, { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { VideoCamera, Plus, Pill, Heart, Pulse, Calendar, ChartLineUp, Brain, ChatCircleText, Trash, Star, MapPin, NavigationArrow, ArrowClockwise, Buildings, FirstAid, MagnifyingGlass } from "@phosphor-icons/react";
import { toast } from "sonner";
import { getNearbyPlaces } from "@/lib/api";
import HealthMap from "@/components/maps/HealthMap";

export function PatientOverview() {
  const { user } = useAuth();
  const [appts, setAppts] = useState([]);
  const [rxs, setRxs] = useState([]);
  const [records, setRecords] = useState([]);
  useEffect(()=>{
    api.get("/appointments").then(r=>setAppts(r.data));
    api.get("/prescriptions").then(r=>setRxs(r.data));
    api.get("/health-records").then(r=>setRecords(r.data));
  },[]);
  const next = appts.find(a => a.status === "scheduled");
  const latest = records[0];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card-flat p-6">
          <div className="overline">Next Appointment</div>
          {next ? (
            <>
              <div className="font-display text-xl mt-2 font-semibold">{next.doctor_name}</div>
              <div className="text-sm text-gray-500">{new Date(next.date).toLocaleString()}</div>
              <Link to={`/video/${next.room_id}`}><Button className="btn-primary rounded-full mt-3"><VideoCamera size={16}/> Join Call</Button></Link>
            </>
          ) : <p className="text-sm text-gray-500 mt-2">No upcoming visits. <Link to="/patient/appointments" className="underline">Book one →</Link></p>}
        </div>
        <div className="card-flat p-6">
          <div className="overline">Latest Vitals</div>
          {latest ? (
            <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
              {latest.heart_rate && <div><b>{latest.heart_rate}</b> bpm</div>}
              {latest.systolic && <div><b>{latest.systolic}/{latest.diastolic}</b> mmHg</div>}
              {latest.spo2 && <div><b>{latest.spo2}%</b> SpO2</div>}
              {latest.glucose && <div><b>{latest.glucose}</b> mg/dL</div>}
            </div>
          ) : <p className="text-sm text-gray-500 mt-2">No vitals yet. <Link to="/patient/health" className="underline">Log now →</Link></p>}
        </div>
        <div className="card-flat p-6">
          <div className="overline">Prescriptions</div>
          <div className="font-display text-4xl tracking-tighter mt-2">{rxs.length}</div>
          <Link to="/patient/prescriptions" className="text-sm text-[#2F4F4F] underline">View all →</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          {to:"/patient/ai", title:"AI Symptom Check", icon: Brain, color:"#E2725B"},
          {to:"/patient/mental", title:"Talk to Sage", icon: ChatCircleText, color:"#9CAF88"},
          {to:"/patient/risk", title:"Risk Calculator", icon: ChartLineUp, color:"#2F4F4F"},
          {to:"/patient/nearby", title:"Nearby Care", icon: MapPin, color:"#1B3B36"},
        ].map(s=>{
          const Icon=s.icon;
          return (
            <Link to={s.to} key={s.title} className="card-flat p-5">
              <div className="w-11 h-11 rounded-xl grid place-items-center" style={{backgroundColor:`${s.color}15`}}><Icon size={22} color={s.color} weight="duotone"/></div>
              <div className="font-display font-semibold mt-3">{s.title}</div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function PatientAppointments() {
  const [doctors, setDoctors] = useState([]);
  const [appts, setAppts] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ doctor_id:"", date:"", reason:"" });
  const load = () => api.get("/appointments").then(r=>setAppts(r.data));
  useEffect(()=>{ api.get("/doctors").then(r=>setDoctors(r.data)); load(); },[]);
  const book = async () => {
    try {
      await api.post("/appointments", form);
      toast.success("Appointment booked");
      setOpen(false); setForm({doctor_id:"",date:"",reason:""}); load();
    } catch(e){ toast.error(e.response?.data?.detail || "Failed"); }
  };
  const cancel = async (id) => { await api.patch(`/appointments/${id}`,{status:"cancelled"}); toast.success("Cancelled"); load(); };
  return (
    <div className="space-y-6">
      <div className="card-flat p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl">My Appointments</h2>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button data-testid="book-appt-btn" className="btn-primary rounded-full"><Plus size={16}/> Book Appointment</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Book Appointment</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label>Doctor</Label>
                  <Select value={form.doctor_id} onValueChange={v=>setForm({...form, doctor_id:v})}>
                    <SelectTrigger data-testid="appt-doctor"><SelectValue placeholder="Select doctor"/></SelectTrigger>
                    <SelectContent>{doctors.map(d=><SelectItem key={d.id} value={d.id}>{d.name} · {d.specialization||"General"}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Date & Time</Label><Input data-testid="appt-date" type="datetime-local" value={form.date} onChange={e=>setForm({...form, date:e.target.value})}/></div>
                <div><Label>Reason</Label><Textarea data-testid="appt-reason" value={form.reason} onChange={e=>setForm({...form, reason:e.target.value})}/></div>
              </div>
              <DialogFooter><Button data-testid="appt-submit" onClick={book} className="btn-primary">Book</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
        <div className="space-y-3">
          {appts.length===0 && <p className="text-sm text-gray-500">No appointments yet.</p>}
          {appts.map(a => (
            <div key={a.id} className="border border-[#E5E7EB] rounded-xl p-4 flex items-center justify-between">
              <div>
                <div className="font-display font-semibold">{a.doctor_name} <span className="text-sm text-gray-500 font-normal">· {a.doctor_specialization}</span></div>
                <div className="text-sm text-gray-500">{new Date(a.date).toLocaleString()} · {a.reason}</div>
                <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-xs bg-[#E5E0D8]/60">{a.status}</span>
              </div>
              <div className="space-x-2">
                {a.status==="scheduled" && <Link to={`/video/${a.room_id}`}><Button size="sm" className="btn-primary"><VideoCamera size={14}/> Join</Button></Link>}
                {a.status==="scheduled" && <Button size="sm" variant="outline" onClick={()=>cancel(a.id)}>Cancel</Button>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PatientHealth() {
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState({ heart_rate:"", systolic:"", diastolic:"", spo2:"", glucose:"", weight:"", temperature:"", notes:"" });
  const load = () => api.get("/health-records").then(r=>setRecords(r.data));
  useEffect(()=>{ load(); },[]);
  const submit = async (e) => {
    e.preventDefault();
    const payload = Object.fromEntries(Object.entries(form).map(([k,v])=>[k, v===""?null: (k==="notes"?v:parseFloat(v))]));
    await api.post("/health-records", payload);
    toast.success("Recorded");
    setForm({ heart_rate:"", systolic:"", diastolic:"", spo2:"", glucose:"", weight:"", temperature:"", notes:"" });
    load();
  };
  const chartData = [...records].reverse().slice(-10).map(r=>({ time: new Date(r.created_at).toLocaleDateString(), heart_rate: r.heart_rate, spo2: r.spo2, glucose: r.glucose }));
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="card-flat p-6 lg:col-span-1">
        <h3 className="font-display text-xl mb-4">Log Vitals</h3>
        <form onSubmit={submit} className="space-y-3 text-sm" data-testid="health-form">
          {[["Heart Rate (bpm)","heart_rate"],["Systolic","systolic"],["Diastolic","diastolic"],["SpO2 (%)","spo2"],["Glucose","glucose"],["Weight (kg)","weight"],["Temp (°F)","temperature"]].map(([l,k])=>(
            <div key={k}><Label>{l}</Label><Input type="number" step="0.1" value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}/></div>
          ))}
          <div><Label>Notes</Label><Textarea value={form.notes} onChange={e=>setForm({...form, notes:e.target.value})}/></div>
          <Button data-testid="health-submit" className="btn-primary w-full rounded-full">Save Record</Button>
        </form>
      </div>
      <div className="card-flat p-6 lg:col-span-2">
        <h3 className="font-display text-xl mb-4">Trends</h3>
        {chartData.length<2 ? <p className="text-sm text-gray-500">Log at least 2 vitals to see trends.</p> : (
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB"/>
              <XAxis dataKey="time"/><YAxis/><Tooltip/>
              <Line type="monotone" dataKey="heart_rate" stroke="#E2725B" strokeWidth={2}/>
              <Line type="monotone" dataKey="spo2" stroke="#2F4F4F" strokeWidth={2}/>
              <Line type="monotone" dataKey="glucose" stroke="#9CAF88" strokeWidth={2}/>
            </LineChart>
          </ResponsiveContainer>
        )}
        <div className="mt-6">
          <div className="overline">Recent Records</div>
          <div className="space-y-2 mt-2 max-h-72 overflow-y-auto">
            {records.map(r=>(
              <div key={r.id} className="border border-[#E5E7EB] rounded-lg p-3 text-sm flex justify-between">
                <div className="flex flex-wrap gap-3">
                  {r.heart_rate && <span>HR {r.heart_rate}</span>}
                  {r.systolic && <span>BP {r.systolic}/{r.diastolic}</span>}
                  {r.spo2 && <span>O2 {r.spo2}%</span>}
                  {r.glucose && <span>Glu {r.glucose}</span>}
                </div>
                <span className="text-xs text-gray-400">{new Date(r.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PatientRisk() {
  const [form, setForm] = useState({ age:45, gender:"male", bmi:24, smoker:false, bp_systolic:120, cholesterol:200, diabetic:false });
  const [result, setResult] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    const { data } = await api.post("/risk/calculate", form);
    setResult(data);
  };
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <form onSubmit={submit} className="card-flat p-6 space-y-3" data-testid="risk-form">
        <h3 className="font-display text-2xl">Cardiovascular Risk</h3>
        <p className="text-sm text-gray-500">Quick rule-based estimate. Not a diagnosis.</p>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Age</Label><Input type="number" value={form.age} onChange={e=>setForm({...form, age:+e.target.value})}/></div>
          <div><Label>Gender</Label>
            <Select value={form.gender} onValueChange={v=>setForm({...form, gender:v})}>
              <SelectTrigger><SelectValue/></SelectTrigger>
              <SelectContent><SelectItem value="male">Male</SelectItem><SelectItem value="female">Female</SelectItem></SelectContent>
            </Select>
          </div>
          <div><Label>BMI</Label><Input type="number" step="0.1" value={form.bmi} onChange={e=>setForm({...form, bmi:+e.target.value})}/></div>
          <div><Label>Systolic BP</Label><Input type="number" value={form.bp_systolic} onChange={e=>setForm({...form, bp_systolic:+e.target.value})}/></div>
          <div><Label>Cholesterol</Label><Input type="number" value={form.cholesterol} onChange={e=>setForm({...form, cholesterol:+e.target.value})}/></div>
          <div className="flex items-center gap-2 mt-6"><input type="checkbox" id="smoker" checked={form.smoker} onChange={e=>setForm({...form, smoker:e.target.checked})}/><Label htmlFor="smoker">Smoker</Label></div>
          <div className="flex items-center gap-2 mt-6"><input type="checkbox" id="diab" checked={form.diabetic} onChange={e=>setForm({...form, diabetic:e.target.checked})}/><Label htmlFor="diab">Diabetic</Label></div>
        </div>
        <Button data-testid="risk-submit" className="btn-primary w-full rounded-full">Calculate</Button>
      </form>
      <div className="card-flat p-6">
        {result ? (
          <div data-testid="risk-result">
            <div className="overline">Your risk score</div>
            <div className="font-display text-7xl tracking-tighter mt-2" style={{color: result.level==="High"?"#E2725B": result.level==="Moderate"?"#9CAF88":"#2F4F4F"}}>{result.score}</div>
            <div className="font-display text-2xl mt-1">{result.level} Risk</div>
            <div className="mt-4 h-2 bg-[#E5E7EB] rounded-full overflow-hidden">
              <div className="h-full" style={{width:`${result.score}%`, background: result.level==="High"?"#E2725B": result.level==="Moderate"?"#9CAF88":"#2F4F4F"}}/>
            </div>
            <p className="text-sm text-gray-600 mt-4">
              {result.level==="Low" && "Keep up the healthy habits. Annual check-ups recommended."}
              {result.level==="Moderate" && "Consider lifestyle changes — diet, exercise, regular monitoring. Speak to a doctor."}
              {result.level==="High" && "Please consult a doctor soon. Book a video consultation now."}
            </p>
          </div>
        ) : <p className="text-gray-500">Submit the form to see your score.</p>}
      </div>
    </div>
  );
}

function cleanMessageText(text) {
  if (!text) return "";
  return text
    .replace(/^[ \t]*\*[ \t]+/gm, "- ")
    .replace(/^[ \t]*#+[ \t]*/gm, "")
    .replace(/\*{1,3}(.*?)\*{1,3}/g, "$1")
    .replace(/[*#]/g, "")
    .trim();
}

function ChatPanel({ mode, title, placeholder }) {
  const { user } = useAuth();
  const [sessionId] = useState(() => `${mode}-${user.id}`);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

  useEffect(()=>{
    api.get(`/ai/history/${sessionId}`).then(r=>setMsgs(r.data));
  },[sessionId]);
  useEffect(()=>{ endRef.current?.scrollIntoView({behavior:"smooth"}); },[msgs]);

  const send = async (e) => {
    e?.preventDefault();
    if (!text.trim()) return;
    const userMsg = text;
    setMsgs(m=>[...m, {role:"user", content:userMsg, id:`tmp-${Date.now()}`}]);
    setText(""); setBusy(true);
    try {
      const { data } = await api.post("/ai/chat", { session_id: sessionId, message: userMsg, mode });
      setMsgs(m=>[...m, { role:"assistant", content:data.reply, id:`tmp-${Date.now()+1}` }]);
    } catch(e) { toast.error(e.response?.data?.detail || "AI error"); }
    finally { setBusy(false); }
  };
  return (
    <div className="card-flat flex flex-col h-[calc(100vh-220px)]" data-testid={`chat-${mode}`}>
      <div className="px-6 py-4 border-b border-[#E5E7EB]">
        <h2 className="font-display text-xl">{title}</h2>
        <p className="text-xs text-gray-500">Powered by Gemini · Always consult a professional for medical decisions.</p>
      </div>
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
        {msgs.length===0 && <p className="text-sm text-gray-400 italic">Start the conversation…</p>}
        {msgs.map(m => (
          <div key={m.id} className={`flex ${m.role==="user"?"justify-end":"justify-start"}`}>
            <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm ${m.role==="user"?"bg-[#2F4F4F] text-white":"bg-[#E5E0D8]/50"}`}>
              <pre className="whitespace-pre-wrap font-body">{m.role === "assistant" ? cleanMessageText(m.content) : m.content}</pre>
            </div>
          </div>
        ))}
        <div ref={endRef}/>
      </div>
      <form onSubmit={send} className="p-4 border-t border-[#E5E7EB] flex gap-2">
        <Input data-testid={`chat-input-${mode}`} value={text} onChange={e=>setText(e.target.value)} placeholder={placeholder} className="flex-1"/>
        <Button data-testid={`chat-send-${mode}`} type="submit" disabled={busy} className="btn-primary rounded-full">{busy?"…":"Send"}</Button>
      </form>
    </div>
  );
}

export function PatientAI() { return <ChatPanel mode="symptom" title="AI Symptom Checker" placeholder="Describe your symptoms…"/>; }
export function PatientMental() { return <ChatPanel mode="mental" title="Sage — Mental Wellness" placeholder="How are you feeling today?"/>; }

export function PatientNearbyCare() {
  const [userLocation, setUserLocation] = useState(null);
  const [locationStatus, setLocationStatus] = useState("idle");
  const [locationErrorMsg, setLocationErrorMsg] = useState("");
  const [category, setCategory] = useState("all");
  const [radius, setRadius] = useState(5000);
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedPlaceId, setSelectedPlaceId] = useState(null);
  const [mapCenter, setMapCenter] = useState([80.35, 15.82]);
  const [mapZoom, setMapZoom] = useState(13);

  const searchNearby = async (lat, lon, cat = category, rad = radius) => {
    setLoading(true);
    try {
      const data = await getNearbyPlaces({
        latitude: lat,
        longitude: lon,
        radius: rad,
        category: cat,
      });
      if (data && data.places) {
        setPlaces(data.places);
      } else {
        setPlaces([]);
      }
    } catch (err) {
      const msg = err.response?.data?.detail || "Unable to find facilities near this location.";
      toast.error(msg);
      setPlaces([]);
    } finally {
      setLoading(false);
    }
  };

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus("unavailable");
      setLocationErrorMsg("Geolocation is not supported by your browser.");
      toast.error("Geolocation is not supported by your browser.");
      return;
    }

    setLocationStatus("requesting");
    setLocationErrorMsg("");

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setUserLocation({ lat: latitude, lon: longitude });
        setMapCenter([longitude, latitude]);
        setLocationStatus("granted");
        searchNearby(latitude, longitude, category, radius);
      },
      (err) => {
        let msg = "Location permission is required to find facilities near you.";
        if (err.code === 1) {
          msg = "Location permission denied. Searching around default coordinates.";
          setLocationStatus("denied");
        } else if (err.code === 2) {
          msg = "Location position unavailable. Please check your GPS/network settings.";
          setLocationStatus("unavailable");
        } else if (err.code === 3) {
          msg = "Location request timed out.";
          setLocationStatus("unavailable");
        }
        setLocationErrorMsg(msg);
        toast.warning(msg);
        searchNearby(mapCenter[1], mapCenter[0], category, radius);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  useEffect(() => {
    requestLocation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCategoryChange = (newCat) => {
    setCategory(newCat);
    const lat = userLocation ? userLocation.lat : mapCenter[1];
    const lon = userLocation ? userLocation.lon : mapCenter[0];
    searchNearby(lat, lon, newCat, radius);
  };

  const handleRadiusChange = (newRad) => {
    const val = parseInt(newRad, 10);
    setRadius(val);
    const lat = userLocation ? userLocation.lat : mapCenter[1];
    const lon = userLocation ? userLocation.lon : mapCenter[0];
    searchNearby(lat, lon, category, val);
  };

  const handleRecenter = () => {
    if (userLocation) {
      setMapCenter([userLocation.lon, userLocation.lat]);
      setMapZoom(14);
      setSelectedPlaceId(null);
    } else {
      requestLocation();
    }
  };

  const handleSelectPlace = (place) => {
    setSelectedPlaceId(place.id);
    setMapCenter([place.longitude, place.latitude]);
    setMapZoom(15);
  };

  const formatDistance = (meters) => {
    if (meters < 1000) return `${Math.round(meters)} m`;
    return `${(meters / 1000).toFixed(1)} km`;
  };

  const CATEGORY_TABS = [
    { id: "all", label: "All", icon: Buildings },
    { id: "pharmacy", label: "Pharmacies", icon: Pill },
    { id: "hospital", label: "Hospitals", icon: FirstAid },
    { id: "clinic", label: "Clinics", icon: Pulse },
    { id: "doctors", label: "Doctors", icon: Heart },
  ];

  const RADIUS_OPTIONS = [
    { value: 1000, label: "1 km" },
    { value: 2000, label: "2 km" },
    { value: 5000, label: "5 km" },
    { value: 10000, label: "10 km" },
    { value: 25000, label: "25 km" },
  ];

  return (
    <div className="space-y-6" data-testid="nearby-care-page">
      {/* Header & Location Status */}
      <div className="card-flat p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 mb-2">
            <MapPin size={13} weight="bold" />
            <span>Healthcare Facility Locator</span>
          </div>
          <h2 className="font-display text-2xl md:text-3xl text-gray-900">Nearby Medical Facilities</h2>
          <p className="text-sm text-gray-500 mt-1">
            Discover verified pharmacies, hospitals, clinics, and doctors with live map navigation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={requestLocation}
            disabled={locationStatus === "requesting"}
            className="btn-primary rounded-full flex items-center gap-2 shadow-sm"
          >
            <NavigationArrow size={16} weight="bold" className={locationStatus === "requesting" ? "animate-spin" : ""} />
            <span>{locationStatus === "requesting" ? "Locating…" : "Use My Location"}</span>
          </Button>

          {userLocation && (
            <Button
              variant="outline"
              onClick={handleRecenter}
              title="Recenter on my location"
              className="rounded-full p-2.5 border-[#E5E7EB] hover:bg-gray-50"
            >
              <ArrowClockwise size={16} />
            </Button>
          )}
        </div>
      </div>

      {/* Permission Notice if Denied / Unavailable */}
      {locationErrorMsg && (
        <div className="px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-center gap-2">
          <span>⚠️</span>
          <span>{locationErrorMsg}</span>
        </div>
      )}

      {/* Filter Controls Toolbar */}
      <div className="card-flat p-4 flex flex-wrap items-center justify-between gap-4">
        {/* Category Tabs */}
        <div className="flex flex-wrap gap-1.5" role="tablist">
          {CATEGORY_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleCategoryChange(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  active
                    ? "bg-[#2F4F4F] text-white shadow-sm"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                <Icon size={14} weight={active ? "fill" : "regular"} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Radius Selector */}
        <div className="flex items-center gap-2">
          <Label className="text-xs text-gray-500 font-medium">Radius:</Label>
          <div className="flex items-center bg-gray-100 p-1 rounded-full text-xs">
            {RADIUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => handleRadiusChange(opt.value)}
                className={`px-2.5 py-1 rounded-full font-medium transition-all ${
                  radius === opt.value
                    ? "bg-white text-[#2F4F4F] shadow-xs font-bold"
                    : "text-gray-500 hover:text-gray-900"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Map Section */}
      <div className="card-flat p-4 overflow-hidden">
        <HealthMap
          center={mapCenter}
          zoom={mapZoom}
          userLocation={userLocation}
          places={places}
          selectedPlaceId={selectedPlaceId}
          onSelectPlace={handleSelectPlace}
          className="w-full h-[460px] rounded-xl overflow-hidden border border-[#E5E7EB]"
        />
        <div className="flex items-center justify-between mt-3 text-xs text-gray-500 px-1">
          <span>Click any marker to view facility details and open directions.</span>
          <span className="font-medium text-emerald-700">
            {loading ? "Searching facilities…" : `${places.length} facilities found`}
          </span>
        </div>
      </div>

      {/* Facility Cards Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl text-gray-900">
            Nearby Results ({places.length})
          </h3>
          <span className="text-xs text-gray-500">
            Within {radius >= 1000 ? `${radius / 1000} km` : `${radius} m`}
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card-flat p-5 animate-pulse space-y-3">
                <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                <div className="h-6 bg-gray-200 rounded w-3/4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              </div>
            ))}
          </div>
        ) : places.length === 0 ? (
          <div className="card-flat p-12 text-center">
            <div className="w-12 h-12 rounded-full bg-gray-100 grid place-items-center mx-auto text-gray-400 text-xl mb-3">
              🏥
            </div>
            <h4 className="font-display text-lg text-gray-700">No medical facilities found</h4>
            <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
              No facilities were found within {radius / 1000} km. Try increasing the search radius to 10 km or 25 km, or change the category filter.
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <Button size="sm" variant="outline" onClick={() => handleRadiusChange(25000)} className="rounded-full">
                Expand to 25 km
              </Button>
              <Button size="sm" variant="outline" onClick={() => handleCategoryChange("all")} className="rounded-full">
                Show All Categories
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {places.map((place) => {
              const isSelected = place.id === selectedPlaceId;
              const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;

              return (
                <div
                  key={place.id}
                  onClick={() => handleSelectPlace(place)}
                  className={`card-flat p-5 flex flex-col justify-between transition-all cursor-pointer border-2 ${
                    isSelected
                      ? "border-[#2F4F4F] shadow-md bg-emerald-50/20"
                      : "border-transparent hover:border-gray-200"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-gray-100 text-gray-700">
                        {place.category === "pharmacy"
                          ? "💊 Pharmacy"
                          : place.category === "hospital"
                          ? "🏥 Hospital"
                          : place.category === "clinic"
                          ? "🩺 Clinic"
                          : "👨‍⚕️ Medical Care"}
                      </span>
                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                        {formatDistance(place.distanceMeters)} away
                      </span>
                    </div>

                    <h4 className="font-display text-lg font-bold text-gray-900 mt-2.5 line-clamp-1">
                      {place.name}
                    </h4>

                    {place.address && (
                      <p className="text-xs text-gray-500 mt-1 flex items-start gap-1">
                        <MapPin size={13} className="shrink-0 mt-0.5 text-gray-400" />
                        <span className="line-clamp-2">{place.address}</span>
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectPlace(place);
                      }}
                      className="rounded-full flex-1 text-xs"
                    >
                      View on Map
                    </Button>

                    <a
                      href={directionsUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center justify-center gap-1 text-xs font-semibold text-white bg-[#2F4F4F] hover:bg-[#1B3B36] px-3.5 py-1.5 rounded-full transition-colors"
                    >
                      <span>Directions</span>
                      <NavigationArrow size={12} weight="bold" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// Backward compatibility alias: Pharmacy route seamlessly renders the location discovery locator
export const PatientPharmacy = PatientNearbyCare;

export function PatientPrescriptions() {
  const [rxs, setRxs] = useState([]);
  useEffect(()=>{ api.get("/prescriptions").then(r=>setRxs(r.data)); },[]);
  return (
    <div className="card-flat p-6">
      <h2 className="font-display text-2xl mb-4">My Prescriptions</h2>
      {rxs.length===0 && <p className="text-sm text-gray-500">No prescriptions yet.</p>}
      <div className="space-y-3">
        {rxs.map(r => (
          <div key={r.id} className="border border-[#E5E7EB] rounded-xl p-4">
            <div className="flex justify-between"><div className="font-display font-semibold">{r.doctor_name}</div><div className="text-xs text-gray-400">{new Date(r.created_at).toLocaleString()}</div></div>
            <ul className="mt-2 space-y-1 text-sm">
              {r.medications.map((m,i)=>(<li key={i} className="flex gap-3"><b>{m.name}</b><span className="text-gray-500">{m.dosage} · {m.frequency} · {m.duration}</span></li>))}
            </ul>
            {r.notes && <p className="text-sm text-gray-600 italic mt-2">"{r.notes}"</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

export function PatientReminders() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState({ medicine:"", time:"", note:"" });
  const load = () => api.get("/reminders").then(r=>setList(r.data));
  useEffect(()=>{ load(); },[]);
  const submit = async (e) => { e.preventDefault(); await api.post("/reminders", form); toast.success("Reminder added"); setForm({medicine:"",time:"",note:""}); load(); };
  const del = async (id) => { await api.delete(`/reminders/${id}`); load(); };
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <form onSubmit={submit} className="card-flat p-6 space-y-3" data-testid="reminder-form">
        <h3 className="font-display text-xl">New Reminder</h3>
        <div><Label>Medicine</Label><Input required value={form.medicine} onChange={e=>setForm({...form, medicine:e.target.value})}/></div>
        <div><Label>Time</Label><Input required type="time" value={form.time} onChange={e=>setForm({...form, time:e.target.value})}/></div>
        <div><Label>Note</Label><Textarea value={form.note} onChange={e=>setForm({...form, note:e.target.value})}/></div>
        <Button className="btn-primary w-full rounded-full">Save</Button>
      </form>
      <div className="card-flat p-6 lg:col-span-2">
        <h3 className="font-display text-xl mb-4">All Reminders</h3>
        {list.length===0 && <p className="text-sm text-gray-500">No reminders.</p>}
        <div className="space-y-2">
          {list.map(r => (
            <div key={r.id} className="border border-[#E5E7EB] rounded-xl p-4 flex justify-between items-center">
              <div><div className="font-display font-semibold">{r.medicine}</div><div className="text-sm text-gray-500">{r.time} · {r.note}</div></div>
              <Button size="sm" variant="outline" onClick={()=>del(r.id)}><Trash size={14}/></Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
