import React, { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Heartbeat } from "@phosphor-icons/react";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const u = await login(email, password);
      toast.success(`Welcome back, ${u.name.split(" ")[0]}`);
      nav(`/${u.role}`, { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Login failed");
    } finally { setBusy(false); }
  };

  const quickFill = (kind) => {
    const map = {
      admin:   { email: "admin@telehealth.com",   password: "Admin@123" },
      doctor:  { email: "doctor@telehealth.com",  password: "Doctor@123" },
      patient: { email: "patient@telehealth.com", password: "Patient@123" },
    };
    setEmail(map[kind].email); setPassword(map[kind].password);
  };

  return (
    <div className="min-h-screen grid md:grid-cols-2">
      <div className="hidden md:block relative">
        <img src="https://images.unsplash.com/photo-1758691463606-1493d79cc577?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200" className="absolute inset-0 w-full h-full object-cover" alt="hero"/>
        <div className="absolute inset-0 bg-[#2F4F4F]/40"/>
        <div className="absolute bottom-10 left-10 right-10 text-white">
          <div className="overline" style={{color:"#9CAF88"}}>TeleHealth</div>
          <h1 className="font-display text-4xl tracking-tighter mt-2">Care that travels with you.</h1>
        </div>
      </div>
      <div className="grid place-items-center px-6 py-10">
        <form onSubmit={submit} className="w-full max-w-md" data-testid="login-form">
          <Link to="/" className="inline-flex items-center gap-2 mb-10">
            <div className="w-9 h-9 rounded-full bg-[#2F4F4F] grid place-items-center">
              <Heartbeat size={20} color="#fff" weight="duotone"/>
            </div>
            <span className="font-display text-xl font-semibold">TeleHealth</span>
          </Link>
          <div className="overline">Welcome back</div>
          <h2 className="font-display text-4xl tracking-tighter mt-2">Sign in to continue</h2>
          <p className="text-gray-500 mt-2 text-sm">Access your role-based dashboard.</p>

          <div className="space-y-4 mt-8">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input data-testid="login-email" id="email" type="email" required value={email} onChange={(e)=>setEmail(e.target.value)} className="h-11"/>
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input data-testid="login-password" id="password" type="password" required value={password} onChange={(e)=>setPassword(e.target.value)} className="h-11"/>
            </div>
            <Button data-testid="login-submit" type="submit" disabled={busy} className="btn-primary w-full h-11 rounded-full">{busy ? "Signing in…" : "Sign In"}</Button>
          </div>

          <div className="mt-6 text-sm text-gray-500">
            <div className="overline mb-2" style={{color:"#9CAF88"}}>Quick demo</div>
            <div className="flex flex-wrap gap-2">
              <button type="button" data-testid="quick-admin" onClick={()=>quickFill("admin")} className="px-3 py-1.5 rounded-full border border-[#E5E7EB] hover:bg-[#E5E0D8]/40">Admin</button>
              <button type="button" data-testid="quick-doctor" onClick={()=>quickFill("doctor")} className="px-3 py-1.5 rounded-full border border-[#E5E7EB] hover:bg-[#E5E0D8]/40">Doctor</button>
              <button type="button" data-testid="quick-patient" onClick={()=>quickFill("patient")} className="px-3 py-1.5 rounded-full border border-[#E5E7EB] hover:bg-[#E5E0D8]/40">Patient</button>
            </div>
          </div>

          <p className="text-sm text-gray-500 mt-8">
            New here? <Link to="/signup" data-testid="goto-signup" className="text-[#2F4F4F] font-semibold underline">Create an account</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
