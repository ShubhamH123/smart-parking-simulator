import { useParking } from "@/store/parking-store";
import { Lightbulb, Zap, BatteryCharging, Plug } from "lucide-react";
import { useEffect, useState } from "react";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
} from "recharts";
export default function EnergyPage() {
  const energy = useParking((s) => s.energyKwh);
  const slots = useParking((s) => s.slots);
  const evSlots = slots.filter((s) => s.isEV);

  const [series, setSeries] = useState<{ t: string; w: number }[]>([]);
  useEffect(() => {
    const id = setInterval(() => {
      setSeries((prev) => {
        const next = [...prev, { t: new Date().toLocaleTimeString().slice(0, 8), w: 800 + Math.round(Math.random() * 600) }];
        return next.slice(-20);
      });
    }, 1500);
    return () => clearInterval(id);
  }, []);

  const occupied = slots.filter((s) => s.status === "occupied").length;
  const reserved = slots.filter((s) => s.status === "reserved").length;
  const litLights = Math.min(40, Math.ceil((occupied + reserved) / 4) + 8); // smart lighting: near occupied/reserved

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-4">
        <Stat icon={Zap} label="Total energy" value={`${energy.toFixed(1)} kWh`} />
        <Stat icon={Lightbulb} label="Lights active" value={`${litLights}/40`} />
        <Stat icon={BatteryCharging} label="EV chargers" value={`${evSlots.length}`} />
        <Stat icon={Plug} label="Grid status" value="Stable" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="glass rounded-2xl p-6">
          <h3 className="mb-3 text-sm font-semibold">Live power draw (W)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={series}>
              <CartesianGrid stroke="oklch(1 0 0 / 0.05)" strokeDasharray="3 3" />
              <XAxis dataKey="t" stroke="oklch(0.72 0.03 230)" fontSize={11} />
              <YAxis stroke="oklch(0.72 0.03 230)" fontSize={11} />
              <Tooltip contentStyle={{ background: "oklch(0.18 0.04 265)", border: "1px solid oklch(1 0 0 / 0.1)", borderRadius: 8, fontSize: 12 }} />
              <Line type="monotone" dataKey="w" stroke="oklch(0.85 0.18 170)" strokeWidth={2.5} dot={false} isAnimationActive />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="glass rounded-2xl p-6">
          <h3 className="text-sm font-semibold">EV charging stations</h3>
          <p className="text-xs text-muted-foreground">Reserved slots for electric vehicles.</p>
          <div className="mt-4 space-y-2">
            {evSlots.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-lg border border-chart-2/30 bg-chart-2/10 px-3 py-2 text-sm">
                <div className="flex items-center gap-2">
                  <BatteryCharging className="h-4 w-4 text-[oklch(0.7_0.18_230)]" />
                  <span className="font-mono">{s.id}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                      s.status === "ev" || s.status === "available"
                        ? "bg-primary/15 text-primary"
                        : s.status === "reserved"
                          ? "bg-warning/15 text-[oklch(0.83_0.17_85)]"
                          : "bg-destructive/15 text-destructive"
                    }`}
                  >
                    {s.status === "ev" ? "available" : s.status}
                  </span>
                  <span className="text-[11px] text-muted-foreground">Floor {s.floor}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-lg border border-warning/30 bg-[oklch(0.83_0.17_85)]/10 p-3 text-xs">
            <div className="font-semibold text-[oklch(0.83_0.17_85)]">Backup power</div>
            <div className="text-muted-foreground">Diesel genset on standby — auto failover armed.</div>
          </div>
        </div>
      </div>

      <div className="glass rounded-2xl p-6">
        <h3 className="text-sm font-semibold">Smart lighting automation</h3>
        <p className="mt-1 text-xs text-muted-foreground">LEDs activate only near occupied/reserved slots to reduce consumption.</p>
        <div className="mt-4 grid grid-cols-8 gap-1.5 sm:grid-cols-16">
          {Array.from({ length: 40 }).map((_, i) => {
            const on = i < litLights;
            return (
              <div key={i}
                className={`grid h-9 place-items-center rounded-md border text-[10px] ${
                  on ? "border-primary bg-primary/20 text-primary animate-pulse" : "border-border bg-background/40 text-muted-foreground"
                }`}>
                {on ? "ON" : "off"}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value }: { icon: typeof Zap; label: string; value: string }) {
  return (
    <div className="glass rounded-2xl p-5">
      <Icon className="h-5 w-5 text-primary" />
      <div className="mt-3 text-2xl font-bold">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}
