import { useNavigate, Link } from "react-router-dom";
import { useState } from "react";
import { useAuth } from "@/store/auth-store";
import { toast } from "sonner";
import { ParkingCircle } from "lucide-react";
export default function LoginPage() {
  const signIn = useAuth((s) => s.signIn);
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await signIn(email, password);
      toast.success("Welcome back!");
      navigate("/dashboard");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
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
        <h1 className="text-2xl font-bold">Sign in</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Tip: sign up with <code className="text-primary">admin@smartpark.com</code> for admin access (configured via <code className="text-primary">ADMIN_EMAILS</code>).
        </p>
        <div className="mt-5 space-y-3">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Email</label>
            <input
              type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-sm outline-none focus:border-primary"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Password</label>
            <input
              type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-sm outline-none focus:border-primary"
              placeholder="••••••••"
            />
          </div>
        </div>
        <button disabled={loading} className="mt-5 w-full rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground neon-glow hover:opacity-90 disabled:opacity-60">
          {loading ? "Signing in…" : "Sign in"}
        </button>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          No account? <Link to="/signup" className="text-primary hover:underline">Create one</Link>
        </p>
      </form>
    </div>
  );
}
