import { useNavigate } from "react-router-dom";
import { useParking, PARKING_META, type VehicleType } from "@/store/parking-store";
import { useAuth } from "@/store/auth-store";
import { SlotTile } from "@/components/SlotTile";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, QrCode } from "lucide-react";
export default function BookSlotPage() {
  const slots = useParking((s) => s.slots);
  const book = useParking((s) => s.bookSlot);
  const user = useAuth((s) => s.user);
  const navigate = useNavigate();

  const [floor, setFloor] = useState(1);
  const [slotId, setSlotId] = useState<string | null>(null);
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [vehicleType, setVehicleType] = useState<VehicleType>("car");
  const [hours, setHours] = useState(2);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{ id: string; slotId: string } | null>(null);

  const visible = useMemo(
    () => slots.filter((s) => s.floor === floor && (s.status === "available" || s.status === "ev")),
    [slots, floor],
  );

  useEffect(() => {
    if (!slotId || confirmed) return;
    const current = slots.find((s) => s.id === slotId);
    if (!current || (current.status !== "available" && current.status !== "ev")) {
      toast.warning(`Slot ${slotId} just became unavailable — please pick another.`);
      setSlotId(null);
    }
  }, [slots, slotId, confirmed]);

  if (!user) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotId) return toast.error("Pick a slot first");
    if (!/^[A-Z0-9 -]{3,12}$/i.test(vehicleNumber)) return toast.error("Enter a valid vehicle number");
    setSubmitting(true);
    try {
      const b = await book({ slotId, vehicleNumber: vehicleNumber.toUpperCase(), vehicleType, durationHours: hours });
      setConfirmed({ id: b.id, slotId: b.slotId });
      setSlotId(null);
      toast.success(`Booked ${b.slotId} (saved to MongoDB)`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmed) {
    return (
      <div className="mx-auto max-w-md">
        <div className="glass rounded-2xl p-8 text-center">
          <CheckCircle2 className="mx-auto h-12 w-12 text-primary" />
          <h2 className="mt-4 text-2xl font-bold neon-text">Booking confirmed</h2>
          <p className="mt-1 text-sm text-muted-foreground">Slot {confirmed.slotId} reserved for your vehicle.</p>
          <div className="mx-auto mt-6 grid h-40 w-40 place-items-center rounded-xl border border-border bg-background/40">
            <QrCode className="h-24 w-24 text-primary" />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Scan at the smart gate</p>
          <div className="mt-6 flex justify-center gap-2">
            <button onClick={() => navigate("/bookings")} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground neon-glow">View bookings</button>
            <button onClick={() => setConfirmed(null)} className="rounded-lg border border-border px-4 py-2 text-sm">Book another</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="glass rounded-2xl p-6">
        <div className="mb-4 flex gap-2">
          {Array.from({ length: PARKING_META.FLOORS }).map((_, i) => (
            <button
              key={i} onClick={() => setFloor(i + 1)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                floor === i + 1 ? "bg-primary text-primary-foreground neon-glow" : "border border-border bg-card/40"
              }`}
            >Floor {i + 1}</button>
          ))}
        </div>
        <h3 className="mb-3 text-sm text-muted-foreground">Available slots on floor {floor}</h3>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          {visible.map((s) => (
            <SlotTile
              key={s.id}
              slot={s}
              selected={slotId === s.id}
              onClick={() => setSlotId(s.id)}
            />
          ))}
          {visible.length === 0 && <div className="col-span-full text-sm text-muted-foreground">No slots available on this floor.</div>}
        </div>
      </div>

      <form onSubmit={submit} className="glass space-y-4 rounded-2xl p-6 h-fit">
        <h3 className="text-lg font-semibold">Reservation details</h3>
        <Field label="Selected slot"><div className="rounded-lg border border-border bg-background/40 px-3 py-2 text-sm">{slotId ?? "— pick from grid —"}</div></Field>
        <Field label="Vehicle number">
          <input value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value)} placeholder="KA01 AB1234"
            className="w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-sm uppercase outline-none focus:border-primary" />
        </Field>
        <Field label="Vehicle type">
          <select value={vehicleType} onChange={(e) => setVehicleType(e.target.value as VehicleType)}
            className="w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-sm outline-none focus:border-primary">
            <option value="car">Car (₹40/hr)</option>
            <option value="suv">SUV (₹40/hr)</option>
            <option value="bike">Bike (₹20/hr)</option>
            <option value="ev">EV (₹60/hr)</option>
          </select>
        </Field>
        <Field label={`Duration: ${hours} hour(s)`}>
          <input type="range" min={1} max={12} value={hours} onChange={(e) => setHours(+e.target.value)} className="w-full accent-[oklch(0.85_0.18_170)]" />
        </Field>
        <div className="flex items-center justify-between rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-sm">
          <span className="text-muted-foreground">Estimated total</span>
          <span className="font-bold neon-text">₹ {hours * (vehicleType === "bike" ? 20 : vehicleType === "ev" ? 60 : 40)}</span>
        </div>
        <button disabled={submitting} className="w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground neon-glow disabled:opacity-60">
          {submitting ? "Booking…" : "Confirm booking"}
        </button>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      <div className="mt-1">{children}</div>
    </div>
  );
}
