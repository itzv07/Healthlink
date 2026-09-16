import React from "react";
import { Link } from "react-router-dom";
import Marquee from "react-fast-marquee";
import {
  Heartbeat, Stethoscope, Pill, Calendar, VideoCamera, Brain, Pulse,
  ChartLineUp, Bell, FirstAid, MagnifyingGlass, ChatCircleText, Scan, Lifebuoy, Barbell
} from "@phosphor-icons/react";
import Topbar from "@/components/Topbar";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";

const FEATURES = [
  { icon: ChartLineUp, color: "#E2725B", title: "Risk Calculator", desc: "Cardiovascular & lifestyle risk in seconds" },
  { icon: Pulse,       color: "#2F4F4F", title: "Health Tracker", desc: "Track vitals, glucose, BP & more" },
  { icon: Pill,        color: "#9CAF88", title: "Nearby Care",   desc: "Locate nearby pharmacies & medical centers" },
  { icon: Calendar,    color: "#1B3B36", title: "Appointments",   desc: "Book any specialist, anytime" },
  { icon: MagnifyingGlass, color: "#E2725B", title: "Disease Finder", desc: "AI symptom-to-condition analysis" },
  { icon: VideoCamera, color: "#2F4F4F", title: "Video Consult",  desc: "Encrypted peer-to-peer rooms" },
  { icon: FirstAid,    color: "#9CAF88", title: "Health Info",    desc: "Curated, doctor-reviewed library" },
  { icon: ChatCircleText, color: "#1B3B36", title: "Feedback",    desc: "Share your experience" },
  { icon: Scan,        color: "#E2725B", title: "Scan Medicine",  desc: "Identify drug interactions" },
  { icon: Bell,        color: "#2F4F4F", title: "Reminders",      desc: "Never miss a dose" },
  { icon: Brain,       color: "#9CAF88", title: "Mental Health",  desc: "Talk to Sage, your wellness AI" },
  { icon: Barbell,     color: "#1B3B36", title: "Fitness Tracker", desc: "Activity & calorie tracking" },
  { icon: Stethoscope, color: "#E2725B", title: "Specialists",    desc: "200+ verified doctors" },
  { icon: Lifebuoy,    color: "#2F4F4F", title: "Emergency",      desc: "One-tap alert system" },
];

export default function Landing() {
  return (
    <div className="App grain">
      <Topbar />

      {/* HERO */}
      <section className="max-w-7xl mx-auto px-6 pt-14 pb-20">
        <div className="bento">
          <div className="col-span-12 md:col-span-7 fade-in">
            <div className="overline" data-testid="hero-overline">A new chapter in healthcare</div>
            <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl font-semibold tracking-tighter leading-[0.95] mt-3">
              Care that travels<br/>
              <span className="text-[#2F4F4F]">with you,</span>
              <span className="italic font-normal text-[#E2725B]"> everywhere.</span>
            </h1>
            <p className="mt-6 text-gray-600 text-lg max-w-xl leading-relaxed">
              TeleHealth unifies remote consultations, AI-driven triage, wearables, prescriptions and emergency response — designed for clinicians and patients who expect more.
            </p>
            <div className="flex flex-wrap gap-3 mt-8">
              <Link to="/signup" data-testid="hero-cta-start">
                <Button className="btn-primary rounded-full h-12 px-7 text-base">Start Consultation →</Button>
              </Link>
              <Link to="/login" data-testid="hero-cta-login">
                <Button variant="outline" className="rounded-full h-12 px-7 text-base border-[#2F4F4F]/30 hover:bg-[#E5E0D8]/40">I already have an account</Button>
              </Link>
            </div>
            <div className="mt-10 flex items-center gap-6 text-sm text-gray-500">
              <span className="flex items-center gap-1.5"><Heartbeat size={16} weight="duotone" color="#E2725B"/> HIPAA-aligned</span>
              <span className="flex items-center gap-1.5"><Stethoscope size={16} weight="duotone" color="#2F4F4F"/> 200+ specialists</span>
              <span className="flex items-center gap-1.5"><Pulse size={16} weight="duotone" color="#9CAF88"/> 24/7 monitoring</span>
            </div>
          </div>

          <div className="col-span-12 md:col-span-5 fade-in">
            <div className="relative rounded-3xl overflow-hidden border border-[#E5E7EB]">
              <img
                src="https://images.unsplash.com/photo-1758691463606-1493d79cc577?crop=entropy&cs=srgb&fm=jpg&q=85&w=900"
                alt="Doctor consulting patient online"
                className="w-full h-[440px] object-cover"
              />
              <div className="absolute bottom-4 left-4 right-4 bg-white/85 backdrop-blur-md rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <div className="overline">Live now</div>
                  <div className="font-display text-base font-semibold">847 consultations today</div>
                </div>
                <div className="w-10 h-10 rounded-full bg-[#E2725B]/15 grid place-items-center">
                  <Heartbeat size={18} color="#E2725B" weight="fill" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Marquee ribbon */}
      <div className="border-y border-[#E5E7EB] bg-white py-4">
        <Marquee gradient={false} speed={40}>
          {["Trusted by Apollo", "Mayo Clinic Network", "AIIMS Partner", "WHO Aligned", "ISO 27001", "HIPAA Compliant", "200+ Specialists", "24/7 Emergency"].map((t, i) => (
            <span key={i} className="mx-10 font-display text-lg text-gray-400">{t}</span>
          ))}
        </Marquee>
      </div>

      {/* FEATURES */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-24">
        <div className="flex items-end justify-between mb-12">
          <div>
            <div className="overline">All your care, one place</div>
            <h2 className="font-display text-4xl sm:text-5xl tracking-tight leading-tight mt-2">Everything telehealth, refined.</h2>
          </div>
          <p className="hidden md:block text-gray-500 max-w-sm">Each module is built to work in concert — doctors, patients and admins seamlessly connected.</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <div key={i} className="card-flat p-6 group" data-testid={`feature-${f.title.toLowerCase().replace(/\s+/g, '-')}`}>
                <div className="w-12 h-12 rounded-xl grid place-items-center" style={{ backgroundColor: `${f.color}15` }}>
                  <Icon size={26} color={f.color} weight="duotone" />
                </div>
                <h3 className="font-display text-lg font-semibold mt-4">{f.title}</h3>
                <p className="text-sm text-gray-500 mt-1.5 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ABOUT */}
      <section id="about" className="max-w-7xl mx-auto px-6 py-20">
        <div className="bento items-center">
          <div className="col-span-12 md:col-span-5">
            <img src="https://images.pexels.com/photos/7789616/pexels-photo-7789616.jpeg?auto=compress&cs=tinysrgb&w=900" alt="Clinic" className="rounded-3xl border border-[#E5E7EB] w-full h-[420px] object-cover"/>
          </div>
          <div className="col-span-12 md:col-span-7 md:pl-8">
            <div className="overline">About TeleHealth</div>
            <h2 className="font-display text-4xl tracking-tight leading-tight mt-2">Built for clinicians.<br/>Designed for everyone.</h2>
            <p className="text-gray-600 mt-5 leading-relaxed">
              From AI-powered symptom triage to real-time video consultations and digital prescriptions, TeleHealth gives admins, doctors and patients a single, calm interface — engineered for outcomes, not noise.
            </p>
            <div className="grid grid-cols-3 gap-4 mt-8">
              {[["50k+","Patients"],["200+","Doctors"],["98%","Satisfaction"]].map(([n,l]) => (
                <div key={l} className="border border-[#E5E7EB] rounded-2xl p-5">
                  <div className="font-display text-3xl font-semibold">{n}</div>
                  <div className="text-sm text-gray-500 mt-1">{l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CONTACT CTA */}
      <section id="contact" className="max-w-7xl mx-auto px-6 pb-24">
        <div className="rounded-3xl bg-[#2F4F4F] text-white p-12 md:p-16 relative overflow-hidden">
          <div className="relative z-10 grid md:grid-cols-2 gap-8 items-center">
            <div>
              <div className="overline" style={{color:"#9CAF88"}}>Get started today</div>
              <h2 className="font-display text-4xl md:text-5xl tracking-tight mt-2 leading-tight">Your first consultation is one click away.</h2>
            </div>
            <div className="md:text-right">
              <Link to="/signup" data-testid="cta-signup">
                <Button className="bg-[#E2725B] hover:bg-[#c95d48] rounded-full h-12 px-8 text-base">Create Free Account</Button>
              </Link>
              <p className="text-sm text-white/60 mt-4">support@telehealth.com  ·  +1 (555) 010-2026</p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
