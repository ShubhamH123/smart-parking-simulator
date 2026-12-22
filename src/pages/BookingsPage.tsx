import { useParking } from "@/store/parking-store";
import { useAuth } from "@/store/auth-store";
import { useEffect, useState } from "react";
import { Clock, Car, MapPin, XCircle } from "lucide-react";
import { toast } from "sonner";

function useNow() {
  const [n, setN] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setN(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return n;
}

function fmt(ms: number) {
  if (ms <= 0) return "Expired";
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h}h ${m}m ${sec}s`;
}

export default function BookingsPage() {
  const all = useParking((s) => s.bookings);
  const cancelBooking = useParking((s) => s.cancelBooking);
  const user = useAuth((s) => s.user);
  const mine = all.filter((b) => b.userEmail === user?.email);
  const now = useNow();
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const handleCancel = async (id: string, slotId: string) => {
    setCancellingId(id);
    try {
      await cancelBooking(id);
      toast.success(`Cancelled booking and released ${slotId}`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="glass rounded-2xl p-6">
        <h2 className="text-lg font-semibold">My bookings</h2>
        <p className="text-sm text-muted-foreground">{mine.length} reservation(s) stored in MongoDB.</p>
      </div>
      {mine.length === 0 && (
        <div className="glass rounded-2xl p-10 text-center text-sm text-muted-foreground">
          No bookings yet — head to the booking page.
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {mine.map((b) => {
          const remaining = b.expiresAt - now;
          const total = b.durationHours * 3600_000;
          const pct = b.status === "active" ? Math.max(0, Math.min(100, (remaining / total) * 100)) : 0;
          return (
            <div key={b.id} className="glass rounded-2xl p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-lg font-bold neon-text">{b.slotId}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                        b.status === "active"
                          ? "bg-primary/15 text-primary"
                          : b.status === "cancelled"
                            ? "bg-destructive/15 text-destructive"
                            : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {b.status}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Floor {b.floor} · {b.vehicleType.toUpperCase()}
                  </div>
                </div>
                <div className="rounded-md bg-primary/15 px-2 py-1 text-xs font-semibold text-primary">
                  ₹{b.amount}
                </div>
              </div>
              <div className="mt-3 space-y-1.5 text-sm">
                <div className="flex items-center gap-2">
                  <Car className="h-3.5 w-3.5 text-muted-foreground" /> {b.vehicleNumber}
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" /> {new Date(b.createdAt).toLocaleString()}
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />{" "}
                  {b.status === "active" ? fmt(remaining) : b.status}
                </div>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-background/60">
                <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
              </div>
              {b.status === "active" && (
                <button
                  type="button"
                  disabled={cancellingId === b.id}
                  onClick={() => void handleCancel(b.id, b.slotId)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-destructive/40 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-60"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  {cancellingId === b.id ? "Cancelling…" : "Cancel booking"}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
