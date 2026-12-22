// Public landing page
import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  ParkingCircle, Radio, Cpu, Zap, BarChart3, ShieldCheck, ArrowRight, Sparkles,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const dur = 1400;
    let raf = 0;
    const loop = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      setN(Math.floor(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <span>{n.toLocaleString()}{suffix}</span>;
}

const features = [
  { icon: Radio, title: "Live Slot Status", desc: "Realtime IR + ultrasonic detection updates the grid every few seconds." },
  { icon: ParkingCircle, title: "Interactive Map", desc: "Floor-wise grid with clickable slots, vehicle info, and animated states." },
  { icon: Cpu, title: "IoT Simulation", desc: "RFID-triggered gates, sensor logs, and detection events for ECE." },
  { icon: Zap, title: "EEE Automation", desc: "Smart lighting, EV charging slots, and energy consumption monitoring." },
  { icon: BarChart3, title: "Analytics Suite", desc: "Occupancy, traffic, revenue, and energy charts powered by Recharts." },
  { icon: ShieldCheck, title: "Role-based Admin", desc: "Secure admin dashboard for managing the entire parking network." },
];

export default function LandingPage() {
  const [summary, setSummary] = useState({ totalSlots: 96, energyKwh: 142 });

  useEffect(() => {
    apiRequest<{ totalSlots: number; energyKwh: number }>("/api/parking/summary")
      .then((res) =>
        setSummary({
          totalSlots: res.totalSlots || 96,
          energyKwh: Math.round(res.energyKwh || 142),
        }),
      )
      .catch(() => {
        // Fallback to default counters if backend is offline on initial landing load
      });
  }, []);

  return (
    <div className="min-h-screen">
      {/* Nav */}
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5">
        <div className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground neon-glow">
            <ParkingCircle className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold neon-text">SmartPark</span>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/login" className="rounded-lg px-3 py-2 text-sm hover:bg-card">Sign in</Link>
          <Link to="/signup" className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground neon-glow hover:opacity-90">
            Get started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative mx-auto max-w-7xl px-4 pt-10 pb-20 sm:pt-16">
        <div className="grid-bg absolute inset-0 -z-10 opacity-40" />
        <div className="mx-auto max-w-3xl text-center">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs text-primary">
            <Sparkles className="h-3 w-3" /> CSE · ECE · EEE Interdisciplinary Project
          </div>
          <h1 className="mt-6 text-4xl font-bold leading-tight sm:text-6xl">
            The future of <span className="neon-text">smart parking</span>, simulated end-to-end.
          </h1>
          <p className="mt-5 text-base text-muted-foreground sm:text-lg">
            Live IoT sensors, EV charging, energy automation, and analytics — all in one
            futuristic dashboard you can explore right now.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/signup" className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground neon-glow hover:opacity-90">
              Launch Simulator <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/login" className="inline-flex items-center gap-2 rounded-lg border border-border bg-card/60 px-5 py-2.5 text-sm font-semibold backdrop-blur hover:bg-card">
              Sign in
            </Link>
          </div>
        </div>

        {/* Counters */}
        <div className="mx-auto mt-16 grid max-w-4xl grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            { v: summary.totalSlots, s: "", l: "Total Slots" },
            { v: 24, s: "/7", l: "Live Monitoring" },
            { v: summary.energyKwh, s: " kWh", l: "Energy Tracked" },
            { v: 99, s: "%", l: "Uptime" },
          ].map((c) => (
            <div key={c.l} className="glass animate-float rounded-2xl p-5 text-center">
              <div className="text-3xl font-bold neon-text">
                <Counter to={c.v} suffix={c.s} />
              </div>
              <div className="mt-1 text-xs uppercase tracking-wider text-muted-foreground">{c.l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 pb-24">
        <div className="mb-10 text-center">
          <h2 className="text-3xl font-bold sm:text-4xl">Everything a smart lot needs</h2>
          <p className="mt-3 text-muted-foreground">
            Sensors, software, and electrical systems working as one.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="glass group rounded-2xl p-6 transition hover:-translate-y-1 hover:neon-glow">
              <div className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-primary/15 text-primary">
                <f.icon className="h-5 w-5" />
              </div>
              <div className="text-lg font-semibold">{f.title}</div>
              <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>

        <div className="glass mt-16 flex flex-col items-center gap-4 rounded-3xl p-10 text-center">
          <h3 className="text-2xl font-bold sm:text-3xl">Ready to park smarter?</h3>
          <p className="max-w-xl text-muted-foreground">
            Powered by React, Node.js, Express &amp; MongoDB. Create an account and explore the full simulator now.
          </p>
          <Link to="/signup" className="mt-2 inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground neon-glow">
            Enter the Simulator <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-border/60 py-8 text-center text-xs text-muted-foreground">
        SmartPark Simulator — Interdisciplinary CSE · ECE · EEE Project
      </footer>
    </div>
  );
}
