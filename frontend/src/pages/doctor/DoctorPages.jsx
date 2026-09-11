import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { VideoCamera, Plus, Trash, CheckCircle, FileText } from "@phosphor-icons/react";
import { toast } from "sonner";
import { useNavigate, Link } from "react-router-dom";

export function DoctorOverview() {
  const [appts, setAppts] = useState([]);
  const [patients, setPatients] = useState([]);
  const [rxs, setRxs] = useState([]);
  useEffect(() => {
    api.get("/appointments").then(r=>setAppts(r.data));
    api.get("/patients").then(r=>setPatients(r.data));
    api.get("/prescriptions").then(r=>setRxs(r.data));
  }, []);
  const upcoming = appts.filter(a => a.status === "scheduled");
  const cards = [
    {label:"Upcoming Appointments", value:upcoming.length, color:"#2F4F4F"},
    {label:"Total Patients", value:patients.length, color:"#9CAF88"},
    {label:"Prescriptions Issued", value:rxs.length, color:"#E2725B"},
  ];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cards.map(c => (
          <div key={c.label} className="card-flat p-6">
            <div className="overline">{c.label}</div>
            <div className="font-display text-4xl tracking-tighter mt-2" style={{color: c.color}}>{c.value}</div>
          </div>
        ))}
      </div>
      <div className="card-flat p-6">
        <h2 className="font-display text-2xl mb-4">Today's Schedule</h2>
        {upcoming.length === 0 && <p className="text-sm text-gray-500">No upcoming appointments.</p>}
        <div className="space-y-3">
          {upcoming.slice(0,5).map(a => (
            <div key={a.id} className="flex items-center justify-between border border-[#E5E7EB] rounded-xl p-4">
              <div>
                <div className="font-display font-semibold">{a.patient_name}</div>
                <div className="text-sm text-gray-500">{new Date(a.date).toLocaleString()} · {a.reason}</div>
              </div>
              <Link to={`/video/${a.room_id}`} data-testid={`start-call-${a.id}`}>
                <Button className="btn-primary rounded-full"><VideoCamera size={16}/> Start Call</Button>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function DoctorAppointments() {
  const [appts, setAppts] = useState([]);
  const load = () => api.get("/appointments").then(r=>setAppts(r.data));
  useEffect(()=>{load();},[]);
  const complete = async (id) => { await api.patch(`/appointments/${id}`, {status:"completed"}); toast.success("Marked complete"); load(); };
  return (
    <div className="card-flat p-6">
      <h2 className="font-display text-2xl mb-4">Appointments</h2>
      <Table>
        <TableHeader><TableRow><TableHead>When</TableHead><TableHead>Patient</TableHead><TableHead>Reason</TableHead><TableHead>Status</TableHead><TableHead>Actions</TableHead></TableRow></TableHeader>
        <TableBody>
          {appts.map(a => (
            <TableRow key={a.id}>
              <TableCell>{new Date(a.date).toLocaleString()}</TableCell>
              <TableCell>{a.patient_name}</TableCell>
              <TableCell>{a.reason}</TableCell>
              <TableCell><span className="px-2 py-1 rounded-full text-xs bg-[#E5E0D8]/60">{a.status}</span></TableCell>
              <TableCell className="space-x-2">
                <Link to={`/video/${a.room_id}`}><Button size="sm" className="btn-primary"><VideoCamera size={14}/> Join</Button></Link>
                {a.status==="scheduled" && <Button size="sm" variant="outline" onClick={()=>complete(a.id)}><CheckCircle size={14}/> Done</Button>}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function DoctorPatients() {
  const [pts, setPts] = useState([]);
  useEffect(()=>{ api.get("/patients").then(r=>setPts(r.data)); },[]);
  const [active, setActive] = useState(null);
  const [history, setHistory] = useState([]);

  const view = async (p) => {
    setActive(p);
    const h = await api.get(`/health-records?patient_id=${p.id}`);
    setHistory(h.data);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="card-flat p-6 lg:col-span-1">
        <h2 className="font-display text-xl mb-4">My Patients</h2>
        {pts.length===0 && <p className="text-sm text-gray-500">No patients yet.</p>}
        <div className="space-y-2">
          {pts.map(p => (
            <button key={p.id} onClick={()=>view(p)} className={`w-full text-left p-3 rounded-lg border ${active?.id===p.id?'border-[#2F4F4F] bg-[#E5E0D8]/30':'border-[#E5E7EB] hover:bg-[#F9FAFB]'}`} data-testid={`patient-${p.id}`}>
              <div className="font-display font-semibold">{p.name}</div>
              <div className="text-xs text-gray-500">{p.email}</div>
            </button>
          ))}
        </div>
      </div>
      <div className="card-flat p-6 lg:col-span-2">
        {active ? (
          <>
            <h2 className="font-display text-2xl">{active.name}</h2>
            <p className="text-sm text-gray-500 mb-4">{active.email} · {active.phone}</p>
            <div className="overline mb-2">Health Records ({history.length})</div>
            {history.length===0 && <p className="text-sm text-gray-500">No records.</p>}
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {history.map(h => (
                <div key={h.id} className="border border-[#E5E7EB] rounded-lg p-3 text-sm">
                  <div className="text-xs text-gray-400">{new Date(h.created_at).toLocaleString()}</div>
                  <div className="grid grid-cols-3 gap-2 mt-1">
                    {h.heart_rate && <span>HR: {h.heart_rate}</span>}
                    {h.systolic && <span>BP: {h.systolic}/{h.diastolic}</span>}
                    {h.spo2 && <span>SpO2: {h.spo2}%</span>}
                    {h.glucose && <span>Glucose: {h.glucose}</span>}
                    {h.weight && <span>Wt: {h.weight}kg</span>}
                    {h.temperature && <span>Temp: {h.temperature}</span>}
                  </div>
                  {h.notes && <p className="text-gray-600 mt-1">{h.notes}</p>}
                </div>
              ))}
            </div>
          </>
        ) : <p className="text-gray-500">Select a patient to view records.</p>}
      </div>
    </div>
  );
}

export function DoctorPrescriptions() {
  const [rxs, setRxs] = useState([]);
  const [patients, setPatients] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ patient_id: "", notes: "", meds: [{name:"", dosage:"", frequency:"", duration:""}] });

  const load = () => api.get("/prescriptions").then(r=>setRxs(r.data));
  useEffect(()=>{ load(); api.get("/patients").then(r=>setPatients(r.data)); },[]);

  const addMed = () => setForm({...form, meds:[...form.meds, {name:"",dosage:"",frequency:"",duration:""}]});
  const setMed = (i,k,v) => { const m=[...form.meds]; m[i][k]=v; setForm({...form, meds:m}); };
  const submit = async () => {
    if (!form.patient_id) return toast.error("Select a patient");
    await api.post("/prescriptions", { patient_id: form.patient_id, medications: form.meds, notes: form.notes });
    toast.success("Prescription issued");
    setOpen(false); setForm({patient_id:"",notes:"",meds:[{name:"",dosage:"",frequency:"",duration:""}]}); load();
  };

  return (
    <div className="card-flat p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-2xl">Prescriptions</h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button data-testid="new-rx-btn" className="btn-primary rounded-full"><Plus size={16}/> New Prescription</Button></DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>New Prescription</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Patient</Label>
                <Select value={form.patient_id} onValueChange={(v)=>setForm({...form, patient_id:v})}>
                  <SelectTrigger data-testid="rx-patient-select"><SelectValue placeholder="Select patient"/></SelectTrigger>
                  <SelectContent>{patients.map(p=><SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              {form.meds.map((m,i)=>(
                <div key={i} className="grid grid-cols-4 gap-2">
                  <Input placeholder="Name" value={m.name} onChange={e=>setMed(i,"name",e.target.value)}/>
                  <Input placeholder="Dosage" value={m.dosage} onChange={e=>setMed(i,"dosage",e.target.value)}/>
                  <Input placeholder="Freq" value={m.frequency} onChange={e=>setMed(i,"frequency",e.target.value)}/>
                  <Input placeholder="Duration" value={m.duration} onChange={e=>setMed(i,"duration",e.target.value)}/>
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={addMed}><Plus size={14}/> Add Medicine</Button>
              <Textarea placeholder="Notes" value={form.notes} onChange={e=>setForm({...form, notes:e.target.value})}/>
            </div>
            <DialogFooter><Button data-testid="rx-submit" onClick={submit} className="btn-primary">Issue</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
      <div className="space-y-3">
        {rxs.map(r => (
          <div key={r.id} className="border border-[#E5E7EB] rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-display font-semibold">{r.patient_name}</div>
                <div className="text-xs text-gray-500">{new Date(r.created_at).toLocaleString()}</div>
              </div>
              <FileText size={20} color="#2F4F4F"/>
            </div>
            <ul className="mt-3 space-y-1 text-sm">
              {r.medications.map((m,i)=>(<li key={i} className="flex gap-3"><b>{m.name}</b><span className="text-gray-500">{m.dosage} · {m.frequency} · {m.duration}</span></li>))}
            </ul>
            {r.notes && <p className="text-sm text-gray-600 mt-2 italic">"{r.notes}"</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
