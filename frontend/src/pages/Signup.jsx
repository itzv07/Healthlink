import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Heartbeat } from "@phosphor-icons/react";

export default function Signup() {
  const { signup } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "patient", specialization: "", phone: "" });
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: typeof e === "string" ? e : e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const u = await signup(form);
      if (u.role === "doctor" && !u.approved) {
        toast.success("Account created. An admin must approve your doctor account before login.");
        nav("/login");
        return;
      }
      toast.success("Welcome to TeleHealth!");
      nav(`/${u.role}`);
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Signup failed");
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen grid md:grid-cols-2">
      <div className="grid place-items-center px-6 py-10 order-2 md:order-1">
        <form onSubmit={submit} className="w-full max-w-md" data-testid="signup-form">
          <Link to="/" className="inline-flex items-center gap-2 mb-10">
            <div className="w-9 h-9 rounded-full bg-[#2F4F4F] grid place-items-center">
              <Heartbeat size={20} color="#fff" weight="duotone"/>
            </div>
            <span className="font-display text-xl font-semibold">TeleHealth</span>
          </Link>
          <div className="overline">Create your account</div>
          <h2 className="font-display text-4xl tracking-tighter mt-2">Join TeleHealth</h2>

          <div className="space-y-4 mt-8">
            <div>
              <Label>Full Name</Label>
              <Input data-testid="signup-name" required value={form.name} onChange={set("name")} className="h-11"/>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Email</Label>
                <Input data-testid="signup-email" type="email" required value={form.email} onChange={set("email")} className="h-11"/>
              </div>
              <div>
                <Label>Phone</Label>
                <Input data-testid="signup-phone" value={form.phone} onChange={set("phone")} className="h-11"/>
              </div>
            </div>
            <div>
              <Label>Password</Label>
              <Input data-testid="signup-password" type="password" required minLength={6} value={form.password} onChange={set("password")} className="h-11"/>
            </div>
            <div>
              <Label>I am a</Label>
              <Select value={form.role} onValueChange={(v) => setForm({...form, role: v})}>
                <SelectTrigger data-testid="signup-role" className="h-11"><SelectValue/></SelectTrigger>
                <SelectContent>
                  <SelectItem value="patient">Patient</SelectItem>
                  <SelectItem value="doctor">Doctor (requires admin approval)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {form.role === "doctor" && (
              <div>
                <Label>Specialization</Label>
                <Input data-testid="signup-specialization" value={form.specialization} onChange={set("specialization")} placeholder="e.g. Cardiology" className="h-11"/>
              </div>
            )}
            <Button data-testid="signup-submit" type="submit" disabled={busy} className="btn-primary w-full h-11 rounded-full">{busy ? "Creating…" : "Create Account"}</Button>
          </div>
          <p className="text-sm text-gray-500 mt-8">
            Already a member? <Link to="/login" className="text-[#2F4F4F] font-semibold underline">Sign in</Link>
          </p>
        </form>
      </div>
      <div className="hidden md:block relative order-1 md:order-2">
        <img src="https://images.unsplash.com/photo-1606166155766-87872211cd0e?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200" className="absolute inset-0 w-full h-full object-cover" alt="hero"/>
        <div className="absolute inset-0 bg-[#1B3B36]/40"/>
      </div>
    </div>
  );
}
