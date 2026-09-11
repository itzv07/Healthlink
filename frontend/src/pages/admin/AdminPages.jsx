import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { UsersThree, Stethoscope, Calendar, FileText, Trash, CheckCircle } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export function AdminOverview() {
  const [stats, setStats] = useState(null);
  useEffect(() => { api.get("/admin/stats").then(r => setStats(r.data)); }, []);
  if (!stats) return <div>Loading…</div>;
  const cards = [
    { label: "Total Users", value: stats.users, icon: UsersThree, color: "#2F4F4F" },
    { label: "Patients", value: stats.patients, icon: UsersThree, color: "#9CAF88" },
    { label: "Doctors", value: stats.doctors, icon: Stethoscope, color: "#E2725B" },
    { label: "Appointments", value: stats.appointments, icon: Calendar, color: "#1B3B36" },
    { label: "Prescriptions", value: stats.prescriptions, icon: FileText, color: "#2F4F4F" },
    { label: "Pending Approvals", value: stats.pending_doctors, icon: CheckCircle, color: "#E2725B" },
  ];
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4" data-testid="admin-overview">
      {cards.map(c => {
        const Icon = c.icon;
        return (
          <div key={c.label} className="card-flat p-6 flex items-center justify-between">
            <div>
              <div className="overline">{c.label}</div>
              <div className="font-display text-4xl font-semibold tracking-tighter mt-2">{c.value}</div>
            </div>
            <div className="w-12 h-12 rounded-xl grid place-items-center" style={{backgroundColor: `${c.color}15`}}>
              <Icon size={24} color={c.color} weight="duotone"/>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function AdminUsers() {
  const [users, setUsers] = useState([]);
  const load = () => api.get("/admin/users").then(r => setUsers(r.data));
  useEffect(() => { load(); }, []);
  const approve = async (id) => { await api.post(`/admin/approve/${id}`); toast.success("Approved"); load(); };
  const del = async (id) => { if(!confirm("Delete this user?")) return; await api.delete(`/admin/users/${id}`); toast.success("Deleted"); load(); };
  return (
    <div className="card-flat p-6" data-testid="admin-users-table">
      <h2 className="font-display text-2xl mb-4">All Users</h2>
      <Table>
        <TableHeader>
          <TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Status</TableHead><TableHead>Actions</TableHead></TableRow>
        </TableHeader>
        <TableBody>
          {users.map(u => (
            <TableRow key={u.id}>
              <TableCell className="font-medium">{u.name}</TableCell>
              <TableCell>{u.email}</TableCell>
              <TableCell><span className="px-2 py-1 rounded-full text-xs bg-[#E5E0D8]/60">{u.role}</span></TableCell>
              <TableCell>{u.approved ? <span className="text-[#1B3B36]">Active</span> : <span className="text-[#E2725B]">Pending</span>}</TableCell>
              <TableCell className="space-x-2">
                {!u.approved && <Button data-testid={`approve-${u.id}`} size="sm" onClick={()=>approve(u.id)} className="btn-primary">Approve</Button>}
                <Button data-testid={`delete-${u.id}`} size="sm" variant="outline" onClick={()=>del(u.id)}><Trash size={14}/></Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function AdminAppointments() {
  const [appts, setAppts] = useState([]);
  useEffect(() => { api.get("/admin/appointments").then(r => setAppts(r.data)); }, []);
  return (
    <div className="card-flat p-6">
      <h2 className="font-display text-2xl mb-4">All Appointments</h2>
      <Table>
        <TableHeader>
          <TableRow><TableHead>Date</TableHead><TableHead>Patient</TableHead><TableHead>Doctor</TableHead><TableHead>Reason</TableHead><TableHead>Status</TableHead></TableRow>
        </TableHeader>
        <TableBody>
          {appts.map(a => (
            <TableRow key={a.id}>
              <TableCell>{new Date(a.date).toLocaleString()}</TableCell>
              <TableCell>{a.patient_name}</TableCell>
              <TableCell>{a.doctor_name}</TableCell>
              <TableCell className="max-w-xs truncate">{a.reason}</TableCell>
              <TableCell><span className="px-2 py-1 rounded-full text-xs bg-[#E5E0D8]/60">{a.status}</span></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function AdminFeedback() {
  const [fb, setFb] = useState([]);
  useEffect(() => { api.get("/feedback").then(r => setFb(r.data)); }, []);
  return (
    <div className="card-flat p-6">
      <h2 className="font-display text-2xl mb-4">User Feedback</h2>
      {fb.length === 0 && <div className="text-sm text-gray-500">No feedback yet.</div>}
      <div className="space-y-3">
        {fb.map(f => (
          <div key={f.id} className="border border-[#E5E7EB] rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div className="font-display font-semibold">{f.user_name}</div>
              <div className="text-[#E2725B]">{"★".repeat(f.rating)}{"☆".repeat(5-f.rating)}</div>
            </div>
            <p className="text-sm text-gray-600 mt-2">{f.message}</p>
            <div className="text-xs text-gray-400 mt-2">{new Date(f.created_at).toLocaleString()}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
