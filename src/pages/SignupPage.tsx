import { useNavigate, Link } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "@/store/auth-store";
import { toast } from "sonner";
import { ParkingCircle } from "lucide-react";
export default function SignupPage() {
  const signUp = useAuth((s) => s.signUp);
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await signUp(form.name, form.email, form.password, form.phone);
      toast.success("Account created — welcome!");
      navigate("/dashboard");
    } catch (err) {
      toast.error((err as Error).message);
    } finally { setLoading(false); }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={submit} className="glass w-full max-w-sm rounded-2xl p-7">
        <Link to="/" className="mb-6 flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground neon-glow">
            <ParkingCircle className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold neon-text">SmartPark</span>
        </Link>
        <h1 className="text-2xl font-bold">Create an account</h1>
        <div className="mt-5 space-y-3">
          {(["name", "email", "phone", "password"] as const).map((k) => (
            <div key={k}>
              <label className="text-xs font-medium capitalize text-muted-foreground">
                {k}{k === "phone" ? " (optional)" : ""}
              </label>
              <input
                type={k === "password" ? "password" : k === "email" ? "email" : k === "phone" ? "tel" : "text"}
                required={k !== "phone"}
                minLength={k === "password" ? 6 : undefined}
                value={form[k]}
                onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                placeholder={k === "phone" ? "+91 98765 43210" : undefined}
                className="mt-1 w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </div>
          ))}
        </div>
        <button disabled={loading} className="mt-5 w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground neon-glow disabled:opacity-60">
          {loading ? "Creating…" : "Create account"}
        </button>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Already registered? <Link to="/login" className="text-primary hover:underline">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
