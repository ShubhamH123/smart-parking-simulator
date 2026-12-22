import { useParking } from "@/store/parking-store";
import { Cpu, Radar, Radio, DoorOpen, ScanLine } from "lucide-react";
import { toast } from "sonner";
const sensors = [
  { name: "IR sensors", count: 96, status: "online", icon: Radar },
  { name: "Ultrasonic", count: 96, status: "online", icon: Radio },
  { name: "RFID readers", count: 4, status: "online", icon: ScanLine },
  { name: "Smart gates", count: 2, status: "armed", icon: DoorOpen },
];

export default function IoTPage() {
  const log = useParking((s) => s.sensorLog);
  const gateOpen = useParking((s) => s.gateOpen);
  const openGate = useParking((s) => s.openGate);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-4">
        {sensors.map((s) => (
          <div key={s.name} className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <s.icon className="h-5 w-5 text-primary" />
              <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">{s.status}</span>
            </div>
            <div className="mt-3 text-2xl font-bold">{s.count}</div>
            <div className="text-xs text-muted-foreground">{s.name}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="glass rounded-2xl p-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold">Sensor event log</h3>
            <span className="inline-flex items-center gap-1.5 text-xs text-primary">
              <Cpu className="h-3 w-3 animate-pulse" /> live stream
            </span>
          </div>
          <ul className="max-h-[460px] space-y-2 overflow-auto pr-1 text-sm">
            {log.length === 0 && <li className="text-muted-foreground">Awaiting events…</li>}
            {log.map((e) => (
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

        <div className="glass rounded-2xl p-6">
          <h3 className="text-sm font-semibold">Smart gate</h3>
          <p className="mt-1 text-xs text-muted-foreground">Simulate an RFID tag scan to trigger the boom barrier.</p>
          <div className="mt-5 grid h-32 place-items-center rounded-xl border border-border bg-background/40">
            <div className="relative w-full px-6">
              <div className="h-1.5 rounded-full bg-border" />
              <div
                className={`absolute left-6 right-6 top-1/2 h-1.5 origin-left -translate-y-1/2 rounded-full bg-primary neon-glow transition-transform duration-700 ${
                  gateOpen ? "scale-x-0" : "scale-x-100"
                }`}
              />
              <div className="mt-4 text-center text-xs">
                {gateOpen ? <span className="text-primary">Gate OPEN — vehicle passing</span> : <span className="text-muted-foreground">Gate closed</span>}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              openGate("KA01-DEMO").catch((err) => toast.error((err as Error).message));
            }}
            className="mt-4 w-full rounded-lg bg-primary py-2 text-sm font-semibold text-primary-foreground neon-glow"
          >
            Simulate RFID scan
          </button>
        </div>
      </div>
    </div>
  );
}
