import { useState } from "react";
import { Car, Mail, Phone, Save, Shield } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/store/auth-store";
import { useParking } from "@/store/parking-store";

export default function ProfilePage() {
  const user = useAuth((s) => s.user);
  const updateProfile = useAuth((s) => s.updateProfile);
  const allBookings = useParking((s) => s.bookings);

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  const bookings = allBookings.filter((b) => b.userEmail === user.email);
  const totalSpent = bookings.reduce((a, b) => a + b.amount, 0);
  const vehicles = Array.from(new Set(bookings.map((b) => b.vehicleNumber)));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile(name, phone);
      toast.success("Profile saved to MongoDB");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="glass rounded-2xl p-6">
        <div className="flex items-center gap-4">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-primary text-2xl font-bold text-primary-foreground neon-glow">
            {user.name[0]?.toUpperCase()}
          </div>
          <div>
            <h2 className="text-xl font-bold">{user.name}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1"><Mail className="h-3 w-3" /> {user.email}</span>
              {user.phone && <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" /> {user.phone}</span>}
              <span className="inline-flex items-center gap-1 capitalize"><Shield className="h-3 w-3" /> {user.role}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Stat label="Bookings" value={bookings.length.toString()} />
        <Stat label="Total spent" value={`₹ ${totalSpent.toLocaleString()}`} />
        <Stat label="Vehicles" value={vehicles.length.toString()} />
      </div>

      <form onSubmit={(e) => void handleSave(e)} className="glass space-y-4 rounded-2xl p-6">
        <h3 className="text-sm font-semibold">Customer details</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Full name</label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Phone number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="mt-1 w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
        </div>
        <button
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground neon-glow disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving…" : "Save changes"}
        </button>
      </form>

      <div className="glass rounded-2xl p-6">
        <h3 className="mb-3 text-sm font-semibold">Saved vehicles</h3>
        {vehicles.length === 0 && <p className="text-sm text-muted-foreground">No vehicles yet — book a slot to add one.</p>}
        <div className="grid gap-2 sm:grid-cols-2">
          {vehicles.map((v) => (
            <div key={v} className="flex items-center gap-2 rounded-lg border border-border bg-background/40 px-3 py-2 text-sm">
              <Car className="h-4 w-4 text-primary" /> <span className="font-mono">{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-bold neon-text">{value}</div>
    </div>
  );
}
