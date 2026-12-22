import { useParking, PARKING_META } from "@/store/parking-store";
import { apiRequest } from "@/lib/api";
import {
  ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip,
  LineChart, Line, AreaChart, Area, CartesianGrid, Legend,
} from "recharts";
import { useEffect, useMemo, useState } from "react";
const COLORS = ["oklch(0.85 0.18 170)", "oklch(0.65 0.23 25)", "oklch(0.83 0.17 85)", "oklch(0.7 0.18 230)"];

export default function AnalyticsPage() {
  const slots = useParking((s) => s.slots);
  const bookings = useParking((s) => s.bookings);
  const energyKwh = useParking((s) => s.energyKwh);
  const [serverVehicleMix, setServerVehicleMix] = useState<{ name: string; value: number }[] | null>(null);

  useEffect(() => {
    apiRequest<{ vehicleMix: { name: string; value: number }[] }>("/api/parking/analytics")
      .then((res) => setServerVehicleMix(res.vehicleMix))
      .catch(() => {
        // Fallback to store bookings if analytics call fails
      });
  }, [bookings.length]);

  const occupancy = useMemo(() => [
    { name: "Available", value: slots.filter((s) => s.status === "available").length },
    { name: "Occupied", value: slots.filter((s) => s.status === "occupied").length },
    { name: "Reserved", value: slots.filter((s) => s.status === "reserved").length },
    { name: "EV", value: slots.filter((s) => s.status === "ev").length },
  ], [slots]);

  const traffic = useMemo(
    () => Array.from({ length: 7 }).map((_, i) => ({
      day: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][i],
      cars: 60 + Math.round(Math.random() * 60),
      bikes: 20 + Math.round(Math.random() * 30),
    })), []);

  const peakHours = useMemo(
    () => Array.from({ length: 12 }).map((_, i) => ({
      hour: `${8 + i}:00`,
      occupancy: Math.round(30 + Math.random() * 70),
    })), []);

  const vehicleMix = useMemo(() => {
    if (serverVehicleMix) return serverVehicleMix;
    const m: Record<string, number> = { car: 0, bike: 0, suv: 0, ev: 0 };
    for (const b of bookings) m[b.vehicleType] = (m[b.vehicleType] ?? 0) + 1;
    return Object.entries(m).map(([name, value]) => ({ name: name.toUpperCase(), value }));
  }, [bookings, serverVehicleMix]);

  const energyData = useMemo(
    () => Array.from({ length: 24 }).map((_, i) => ({
      h: `${i}`,
      kwh: +(2 + Math.sin(i / 3) + Math.random() * 1.5).toFixed(2),
    })), []);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Real-time occupancy">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={occupancy} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2}>
                {occupancy.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <p className="mt-2 text-center text-xs text-muted-foreground">Total {PARKING_META.TOTAL} slots</p>
        </Card>

        <Card title="Weekly traffic">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={traffic}>
              <CartesianGrid stroke="oklch(1 0 0 / 0.05)" strokeDasharray="3 3" />
              <XAxis dataKey="day" stroke="oklch(0.72 0.03 230)" fontSize={12} />
              <YAxis stroke="oklch(0.72 0.03 230)" fontSize={12} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="cars" fill="oklch(0.85 0.18 170)" radius={[6,6,0,0]} />
              <Bar dataKey="bikes" fill="oklch(0.7 0.18 230)" radius={[6,6,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Peak usage hours">
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={peakHours}>
              <CartesianGrid stroke="oklch(1 0 0 / 0.05)" strokeDasharray="3 3" />
              <XAxis dataKey="hour" stroke="oklch(0.72 0.03 230)" fontSize={12} />
              <YAxis stroke="oklch(0.72 0.03 230)" fontSize={12} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="occupancy" stroke="oklch(0.85 0.18 170)" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Energy consumption (24h)">
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={energyData}>
              <defs>
                <linearGradient id="kwh" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="oklch(0.85 0.18 170)" stopOpacity={0.6} />
                  <stop offset="100%" stopColor="oklch(0.85 0.18 170)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="oklch(1 0 0 / 0.05)" strokeDasharray="3 3" />
              <XAxis dataKey="h" stroke="oklch(0.72 0.03 230)" fontSize={12} />
              <YAxis stroke="oklch(0.72 0.03 230)" fontSize={12} />
              <Tooltip contentStyle={tooltipStyle} />
              <Area type="monotone" dataKey="kwh" stroke="oklch(0.85 0.18 170)" fill="url(#kwh)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
          <p className="mt-2 text-center text-xs text-muted-foreground">Cumulative today: {energyKwh.toFixed(1)} kWh</p>
        </Card>
      </div>

      {vehicleMix.some((v) => v.value > 0) && (
        <Card title="Vehicle type analysis (MongoDB bookings)">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={vehicleMix}>
              <CartesianGrid stroke="oklch(1 0 0 / 0.05)" strokeDasharray="3 3" />
              <XAxis dataKey="name" stroke="oklch(0.72 0.03 230)" fontSize={12} />
              <YAxis stroke="oklch(0.72 0.03 230)" fontSize={12} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="value" fill="oklch(0.78 0.17 300)" radius={[6,6,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}
    </div>
  );
}

const tooltipStyle: React.CSSProperties = {
  background: "oklch(0.18 0.04 265)",
  border: "1px solid oklch(1 0 0 / 0.1)",
  borderRadius: 8,
  fontSize: 12,
  color: "oklch(0.96 0.01 200)",
};

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl p-5">
      <h3 className="mb-3 text-sm font-semibold">{title}</h3>
      {children}
    </div>
  );
}
