import { useEffect, useState } from "react";
import { Activity, Database, FolderOpen, RefreshCw, ServerCog, ShieldAlert, Users } from "lucide-react";
import { toast } from "sonner";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/store/auth-store";
import { PARKING_META, useParking } from "@/store/parking-store";

interface CustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "user" | "admin";
  joinedAt: string;
  bookingsCount: number;
  totalSpent: number;
  vehicles: string[];
  lastBookingAt: number | null;
}

interface DbMeta {
  connected: boolean;
  host: string;
  port: number;
  database: string;
  mongoVersion: string;
  storagePath: string;
  collections: { name: string; count: number }[];
  relations: { from: string; to: string; kind: string }[];
}

export default function AdminPage() {
  const slots = useParking((s) => s.slots);
  const bookings = useParking((s) => s.bookings);
  const revenue = useParking((s) => s.revenue);
  const sensorLog = useParking((s) => s.sensorLog);
  const user = useAuth((s) => s.user);
  const release = useParking((s) => s.releaseSlot);

  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [dbMeta, setDbMeta] = useState<DbMeta | null>(null);
  const [selectedCol, setSelectedCol] = useState<string>("users");
  const [colDocs, setColDocs] = useState<unknown[]>([]);
  const [loadingCol, setLoadingCol] = useState(false);

  const loadDbMeta = () => {
    apiRequest<DbMeta>("/api/admin/database")
      .then((res) => setDbMeta(res))
      .catch((err) => toast.error((err as Error).message));
  };

  const loadCollection = (name: string) => {
    setSelectedCol(name);
    setLoadingCol(true);
    apiRequest<{ documents: unknown[] }>(`/api/admin/database/${encodeURIComponent(name)}`)
      .then((res) => setColDocs(res.documents))
      .catch((err) => toast.error((err as Error).message))
      .finally(() => setLoadingCol(false));
  };

  useEffect(() => {
    if (user?.role !== "admin") return;
    setLoadingCustomers(true);
    apiRequest<{ customers: CustomerRow[] }>("/api/admin/customers")
      .then((res) => setCustomers(res.customers))
      .catch((err) => toast.error((err as Error).message))
      .finally(() => setLoadingCustomers(false));
    loadDbMeta();
    loadCollection(selectedCol);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role, bookings.length]);

  if (user?.role !== "admin") {
    return (
      <div className="glass mx-auto max-w-md rounded-2xl p-8 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-destructive" />
        <h2 className="mt-3 text-xl font-bold">Admin access required</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Sign in with an admin account (e.g. <code className="text-primary">admin@smartpark.com</code> configured in <code className="text-primary">server/.env</code>) to view this page.
        </p>
      </div>
    );
  }

  const active = slots.filter((s) => s.status !== "available");

  const handleRelease = async (slotId: string) => {
    try {
      await release(slotId);
      toast.success(`Released slot ${slotId}`);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-4">
        <Tile icon={Users} label="Customers" value={customers.length.toString()} />
        <Tile icon={Activity} label="Active slots" value={`${active.length}/${PARKING_META.TOTAL}`} />
        <Tile icon={ServerCog} label="Bookings" value={bookings.length.toString()} />
        <Tile icon={ShieldAlert} label="Revenue" value={`₹${revenue.toLocaleString()}`} />
      </div>

      {/* Customer details from MongoDB */}
      <div className="glass rounded-2xl p-6">
        <h3 className="mb-3 text-sm font-semibold">Registered customers (MongoDB)</h3>
        {loadingCustomers ? (
          <p className="text-sm text-muted-foreground">Loading customers…</p>
        ) : customers.length === 0 ? (
          <p className="text-sm text-muted-foreground">No customers registered yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3">Name</th>
                  <th className="pr-3">Email</th>
                  <th className="pr-3">Phone</th>
                  <th className="pr-3">Role</th>
                  <th className="pr-3">Bookings</th>
                  <th className="pr-3">Spent</th>
                  <th className="pr-3">Vehicles</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id} className="border-t border-border/40">
                    <td className="py-2 pr-3 font-medium">{c.name}</td>
                    <td className="pr-3 text-xs text-muted-foreground">{c.email}</td>
                    <td className="pr-3 text-xs">{c.phone || "—"}</td>
                    <td className="pr-3 capitalize">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          c.role === "admin"
                            ? "bg-primary/15 text-primary"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {c.role}
                      </span>
                    </td>
                    <td className="pr-3">{c.bookingsCount}</td>
                    <td className="pr-3 font-mono text-xs">₹{c.totalSpent.toLocaleString()}</td>
                    <td className="pr-3 font-mono text-xs">
                      {c.vehicles.length ? c.vehicles.join(", ") : "—"}
                    </td>
                    <td className="text-xs text-muted-foreground">
                      {c.joinedAt ? new Date(c.joinedAt).toLocaleDateString() : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="glass rounded-2xl p-6">
        <h3 className="mb-3 text-sm font-semibold">Active parking slots</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-muted-foreground">
              <tr><th className="py-2">Slot</th><th>Floor</th><th>Status</th><th>Vehicle</th><th></th></tr>
            </thead>
            <tbody>
              {active.slice(0, 20).map((s) => (
                <tr key={s.id} className="border-t border-border/40">
                  <td className="py-2 font-mono text-primary">{s.id}</td>
                  <td>{s.floor}</td>
                  <td className="capitalize">{s.status}</td>
                  <td className="font-mono text-xs">{s.vehicle ?? "—"}</td>
                  <td className="text-right">
                    <button
                      type="button"
                      onClick={() => void handleRelease(s.id)}
                      className="rounded-md border border-border px-2 py-1 text-xs hover:bg-card"
                    >
                      Release
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="glass rounded-2xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-primary" />
            <h3 className="text-sm font-semibold">MongoDB Database Explorer</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              loadDbMeta();
              loadCollection(selectedCol);
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs hover:bg-card"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>

        {dbMeta && (
          <div className="space-y-4">
            <div className="grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-border/50 bg-background/40 p-3">
                <div className="text-muted-foreground">Status</div>
                <div className="mt-1 font-semibold text-primary">
                  {dbMeta.connected ? "Connected" : "Disconnected"} · v{dbMeta.mongoVersion}
                </div>
              </div>
              <div className="rounded-lg border border-border/50 bg-background/40 p-3">
                <div className="text-muted-foreground">Host / Database</div>
                <div className="mt-1 font-mono">{dbMeta.host}:{dbMeta.port}/{dbMeta.database}</div>
              </div>
              <div className="rounded-lg border border-border/50 bg-background/40 p-3 sm:col-span-2">
                <div className="inline-flex items-center gap-1 text-muted-foreground">
                  <FolderOpen className="h-3.5 w-3.5" /> Physical Storage Folder (dbPath)
                </div>
                <div className="mt-1 break-all font-mono text-primary">{dbMeta.storagePath}</div>
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Relations</div>
              <div className="grid gap-2 text-xs sm:grid-cols-3">
                {dbMeta.relations.map((r) => (
                  <div key={r.from} className="rounded-lg border border-border/50 bg-background/30 px-3 py-2">
                    <div className="font-mono text-primary">{r.from} → {r.to}</div>
                    <div className="text-muted-foreground">{r.kind}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {dbMeta.collections.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => loadCollection(c.name)}
                  className={`rounded-lg border px-3 py-1.5 font-mono text-xs transition ${
                    selectedCol === c.name
                      ? "border-primary bg-primary text-primary-foreground neon-glow"
                      : "border-border bg-card/40 hover:bg-card"
                  }`}
                >
                  {c.name} ({c.count})
                </button>
              ))}
            </div>

            <div className="max-h-96 overflow-auto rounded-lg border border-border/50 bg-background/60 p-3">
              {loadingCol ? (
                <div className="text-xs text-muted-foreground">Loading {selectedCol}…</div>
              ) : (
                <pre className="font-mono text-[11px] leading-relaxed text-foreground/90">
                  {JSON.stringify(colDocs, null, 2)}
                </pre>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="glass rounded-2xl p-6">
        <h3 className="mb-3 text-sm font-semibold">Recent system events</h3>
        <ul className="space-y-1.5 text-sm">
          {sensorLog.slice(0, 10).map((e) => (
            <li key={e.id} className="flex justify-between border-b border-border/40 py-1.5">
              <span><span className="mr-2 rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">{e.kind}</span>{e.message}</span>
              <span className="text-[11px] text-muted-foreground">{new Date(e.ts).toLocaleTimeString()}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Tile({ icon: Icon, label, value }: { icon: typeof Users; label: string; value: string }) {
  return (
    <div className="glass rounded-2xl p-5">
      <Icon className="h-5 w-5 text-primary" />
      <div className="mt-3 text-2xl font-bold">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}
