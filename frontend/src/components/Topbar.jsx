import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heartbeat, Bell, SignOut, User } from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";

export default function Topbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  return (
    <header className="border-b border-[#E5E7EB] bg-white/80 backdrop-blur sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link to="/" data-testid="topbar-logo" className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-full bg-[#2F4F4F] flex items-center justify-center">
            <Heartbeat size={20} color="#fff" weight="duotone" />
          </div>
          <div className="font-display text-xl font-semibold tracking-tight">TeleHealth</div>
        </Link>
        <nav className="hidden md:flex items-center gap-8 text-sm">
          <Link to="/" data-testid="nav-home" className="hover:text-[#2F4F4F]">Home</Link>
          <Link to="/#features" data-testid="nav-features" className="hover:text-[#2F4F4F]">Features</Link>
          <Link to="/#about" data-testid="nav-about" className="hover:text-[#2F4F4F]">About</Link>
          <Link to="/#contact" data-testid="nav-contact" className="hover:text-[#2F4F4F]">Contact</Link>
        </nav>
        <div className="flex items-center gap-3">
          {user ? (
            <>
              <Link to={`/${user.role}`} data-testid="goto-dashboard" className="text-sm flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E5E0D8]/60 hover:bg-[#E5E0D8]">
                <User size={16} weight="bold" /> {user.name?.split(" ")[0]}
              </Link>
              <Button data-testid="logout-btn" variant="ghost" size="sm" onClick={() => { logout(); nav("/"); }}>
                <SignOut size={16} /> Logout
              </Button>
            </>
          ) : (
            <>
              <Button data-testid="topbar-login" variant="ghost" size="sm" onClick={() => nav("/login")}>Login</Button>
              <Button data-testid="topbar-signup" className="btn-primary rounded-full" size="sm" onClick={() => nav("/signup")}>Get Started</Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
