import { useParking, PARKING_META } from "@/store/parking-store";
import { SlotTile } from "@/components/SlotTile";
import { useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
export default function ParkingMapPage() {
  const slots = useParking((s) => s.slots);
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = activeId ? slots.find((s) => s.id === activeId) ?? null : null;

  return (
    <div className="space-y-6">
      <div className="glass rounded-2xl p-6">
        <h2 className="text-lg font-semibold">Interactive Parking Map</h2>
        <p className="text-sm text-muted-foreground">Click any slot to inspect its current state and vehicle info.</p>
      </div>

      {Array.from({ length: PARKING_META.FLOORS }).map((_, i) => {
        const floor = i + 1;
        const floorSlots = slots.filter((s) => s.floor === floor);
        return (
          <div key={floor} className="glass rounded-2xl p-6">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-semibold neon-text">Floor {floor}</h3>
              <span className="text-xs text-muted-foreground">{floorSlots.length} slots</span>
            </div>
            {PARKING_META.ROWS.map((row) => (
              <div key={row} className="mb-3 grid grid-cols-[24px_1fr] items-center gap-3">
                <div className="text-xs font-bold text-muted-foreground">{row}</div>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
                  {floorSlots
                    .filter((s) => s.row === row)
                    .map((s) => <SlotTile key={s.id} slot={s} onClick={(slot) => setActiveId(slot.id)} />)}
                </div>
              </div>
            ))}
          </div>
        );
      })}

      <Dialog open={!!active} onOpenChange={(o) => !o && setActiveId(null)}>
        <DialogContent className="glass">
          <DialogHeader>
            <DialogTitle>Slot {active?.id}</DialogTitle>
            <DialogDescription>Floor {active?.floor} · Row {active?.row}</DialogDescription>
          </DialogHeader>
          {active && (
            <div className="space-y-2 text-sm">
              <Row k="Status" v={active.status} />
              <Row k="Vehicle" v={active.vehicle ?? "—"} />
              <Row k="EV charger" v={active.isEV ? "Yes" : "No"} />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between border-b border-border/50 py-1.5">
      <span className="text-muted-foreground">{k}</span>
      <span className="font-medium capitalize">{v}</span>
    </div>
  );
}
