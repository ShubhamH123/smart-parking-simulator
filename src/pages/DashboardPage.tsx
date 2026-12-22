import { Link } from "react-router-dom";
import { useParking, PARKING_META } from "@/store/parking-store";
import { useAuth } from "@/store/auth-store";
import { Car, CircleParking, Clock, Zap, ArrowRight, Radio } from "lucide-react";
import { useMemo } from "react";
export default function DashboardPage() {
  const slots = useParking((s) => s.slots);
  const bookings = useParking((s) => s.bookings);
  const energyKwh = useParking((s) => s.energyKwh);
  const revenue = useParking((s) => s.revenue);
  const sensorLog = useParking((s) => s.sensorLog);
  const user = useAuth((s) => s.user);

  const stats = useMemo(() => {
    const available = slots.filter((s) => s.status === "available").length;
    const occupied = slots.filter((s) => s.status === "occupied").length;
    const reserved = slots.filter((s) => s.status === "reserved").length;
    const ev = slots.filter((s) => s.status === "ev").length;
    return { available, occupied, reserved, ev };
  }, [slots]);

  const cards = [
    { label: "Available", val: stats.available, icon: CircleParking, color: "text-primary" },
    { label: "Occupied", val: stats.occupied, icon: Car, color: "text-destructive" },
    { label: "Reserved", val: stats.reserved, icon: Clock, color: "text-[oklch(0.83_0.17_85)]" },
    { label: "EV Slots", val: stats.ev, icon: Zap, color: "text-[oklch(0.7_0.18_230)]" },
  ];

  return (
    <div className="space-y-6">
      <div className="glass rounded-2xl p-6">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">Welcome back</p>
        <h2 className="mt-1 text-2xl font-bold">
          Hello, <span className="neon-text">{user?.name}</span> 👋
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {PARKING_META.TOTAL} total slots across {PARKING_META.FLOORS} floors · live sensors active.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-wider text-muted-foreground">{c.label}</span>
              <c.icon className={`h-4 w-4 ${c.color}`} />
            </div>
            <div className={`mt-2 text-3xl font-bold ${c.color}`}>{c.val}</div>
            <div className="mt-1 text-[11px] text-muted-foreground">of {PARKING_META.TOTAL} slots</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="glass rounded-2xl p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Live sensor activity</h3>
            <span className="inline-flex items-center gap-1.5 text-xs text-primary">
              <Radio className="h-3 w-3 animate-pulse" /> streaming
            </span>
          </div>
          <ul className="mt-4 space-y-2 text-sm">
            {sensorLog.length === 0 && (
              <li className="text-muted-foreground">Waiting for events…</li>
            )}
            {sensorLog.slice(0, 8).map((e) => (
              <li key={e.id} className="flex items-start gap-3 rounded-lg border border-border/50 bg-background/30 p-2.5">
                <span className="mt-0.5 rounded-md bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">{e.kind}</span>
                <div className="flex-1">
                  <div>{e.message}</div>
                  <div className="text-[11px] text-muted-foreground">{new Date(e.ts).toLocaleTimeString()}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4">
          <div className="glass rounded-2xl p-5">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Energy used</div>
            <div className="mt-1 text-3xl font-bold neon-text">{energyKwh.toFixed(1)} kWh</div>
            <div className="text-[11px] text-muted-foreground">Smart lighting + EV chargers</div>
          </div>
          <div className="glass rounded-2xl p-5">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Revenue</div>
            <div className="mt-1 text-3xl font-bold">₹ {revenue.toLocaleString()}</div>
            <div className="text-[11px] text-muted-foreground">{bookings.length} booking(s) processed</div>
          </div>
          <Link to="/book" className="glass flex items-center justify-between rounded-2xl p-5 hover:neon-glow">
            <div>
              <div className="text-sm font-semibold">Book a slot</div>
              <div className="text-[11px] text-muted-foreground">Go to interactive booking</div>
            </div>
            <ArrowRight className="h-4 w-4 text-primary" />
          </Link>
        </div>
      </div>
    </div>
  );
}
