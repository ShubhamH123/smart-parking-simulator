import { Code2, Cpu, Zap } from "lucide-react";
const cards = [
  {
    icon: Code2, branch: "CSE", color: "text-primary", border: "border-primary/40",
    title: "Computer Science",
    points: ["Full-stack web architecture", "REST/Realtime APIs", "Database modeling", "Authentication & roles", "UI/UX engineering"],
  },
  {
    icon: Cpu, branch: "ECE", color: "text-[oklch(0.7_0.18_230)]", border: "border-chart-2/40",
    title: "Electronics & Communication",
    points: ["IR & ultrasonic sensing", "RFID identification", "IoT communication protocols", "Smart gate actuation", "Vehicle detection algorithms"],
  },
  {
    icon: Zap, branch: "EEE", color: "text-[oklch(0.83_0.17_85)]", border: "border-warning/40",
    title: "Electrical & Electronics",
    points: ["Smart LED lighting", "Energy monitoring & optimization", "EV charging integration", "Backup power & failover", "Electrical automation"],
  },
];

export default function InterdisciplinaryPage() {
  return (
    <div className="space-y-6">
      <div className="glass rounded-2xl p-6 text-center">
        <h2 className="text-2xl font-bold">An interdisciplinary system</h2>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-muted-foreground">
          SmartPark stitches together three engineering disciplines into a single, working
          parking platform. Here's how each branch contributes.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((c) => (
          <div key={c.branch} className={`glass rounded-2xl border-t-2 ${c.border} p-6`}>
            <div className="flex items-center gap-2">
              <c.icon className={`h-5 w-5 ${c.color}`} />
              <span className={`text-xs font-bold uppercase tracking-wider ${c.color}`}>{c.branch}</span>
            </div>
            <h3 className="mt-2 text-lg font-semibold">{c.title}</h3>
            <ul className="mt-4 space-y-1.5 text-sm text-muted-foreground">
              {c.points.map((p) => (
                <li key={p} className="flex gap-2"><span className={c.color}>›</span> {p}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="glass rounded-2xl p-6">
        <h3 className="text-sm font-semibold">How they integrate</h3>
        <p className="mt-2 text-sm text-muted-foreground">
          ECE sensors post events to Express API routes (`/api/parking/tick`, `/api/iot/gate/open`) →
          CSE backend validates with Zod, authenticates with JWT, and persists slots, bookings,
          sensor logs, and customer profiles in MongoDB → EEE views react to live derived state
          (lighting, EV charging, energy tracking).
        </p>
      </div>
    </div>
  );
}
