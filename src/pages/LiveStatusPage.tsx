import { useParking, PARKING_META } from "@/store/parking-store";
import { SlotTile } from "@/components/SlotTile";
import { useMemo, useState } from "react";
export default function LiveStatusPage() {
  const slots = useParking((s) => s.slots);
  const [floor, setFloor] = useState(1);
  const visible = useMemo(() => slots.filter((s) => s.floor === floor), [slots, floor]);
  const counts = useMemo(() => {
    return {
      a: slots.filter((s) => s.status === "available").length,
      o: slots.filter((s) => s.status === "occupied").length,
      r: slots.filter((s) => s.status === "reserved").length,
      e: slots.filter((s) => s.status === "ev").length,
    };
  }, [slots]);

  return (
    <div className="space-y-6">
      <div className="glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex gap-2">
          {Array.from({ length: PARKING_META.FLOORS }).map((_, i) => (
            <button
              key={i}
              onClick={() => setFloor(i + 1)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                floor === i + 1
                  ? "bg-primary text-primary-foreground neon-glow"
                  : "border border-border bg-card/40 hover:bg-card"
              }`}
            >
              Floor {i + 1}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 text-xs">
          <Legend color="bg-primary" label={`Available ${counts.a}`} />
          <Legend color="bg-destructive" label={`Occupied ${counts.o}`} />
          <Legend color="bg-[oklch(0.83_0.17_85)]" label={`Reserved ${counts.r}`} />
          <Legend color="bg-[oklch(0.7_0.18_230)]" label={`EV ${counts.e}`} />
        </div>
      </div>

      <div className="glass rounded-2xl p-6">
        <h3 className="mb-4 text-sm font-semibold text-muted-foreground">Floor {floor} — live grid</h3>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {visible.map((s) => <SlotTile key={s.id} slot={s} />)}
        </div>
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/50 px-2 py-1">
      <span className={`h-2 w-2 rounded-full ${color}`} /> {label}
    </span>
  );
}
