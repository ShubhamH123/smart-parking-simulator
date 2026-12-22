// App shell layout (sidebar + header) wrapping all authenticated pages.
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { Activity, AlertTriangle, Bell } from "lucide-react";
import { AppSidebar } from "@/components/AppSidebar";
import { RealtimeSimulator } from "@/components/RealtimeSimulator";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useAuth } from "@/store/auth-store";
import { useParking } from "@/store/parking-store";

export default function AppLayout() {
  const user = useAuth((s) => s.user);
  const error = useParking((s) => s.error);
  const loadState = useParking((s) => s.loadState);
  const { pathname } = useLocation();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const title = pathname.replace("/", "").replace(/-/g, " ") || "dashboard";

  return (
    <SidebarProvider>
      <RealtimeSimulator />
      <div className="flex min-h-screen w-full">
        <AppSidebar />
        <div className="flex flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border/60 bg-background/60 px-4 backdrop-blur-xl">
            <SidebarTrigger />
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              <h1 className="text-sm font-semibold capitalize tracking-wide">{title}</h1>
            </div>
            <div className="ml-auto flex items-center gap-3">
              <span
                className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:inline-flex ${
                  error
                    ? "border-destructive/40 bg-destructive/10 text-destructive"
                    : "border-primary/30 bg-primary/10 text-primary"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    error ? "bg-destructive" : "animate-pulse bg-primary"
                  }`}
                />
                {error ? "Offline" : "Live · MongoDB"}
              </span>
              <Bell className="h-4 w-4 text-muted-foreground" />
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-full border border-border bg-card/60 px-2 py-1 text-xs"
              >
                <div className="grid h-6 w-6 place-items-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                  {user.name[0]?.toUpperCase()}
                </div>
                <span className="hidden sm:inline">{user.name}</span>
              </Link>
            </div>
          </header>
          <main className="flex-1 p-4 sm:p-6">
            {error && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs text-destructive">
                <span className="inline-flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  {error}
                </span>
                <button
                  type="button"
                  onClick={() => void loadState()}
                  className="rounded-md border border-destructive/40 px-2.5 py-1 font-medium hover:bg-destructive/15"
                >
                  Retry
                </button>
              </div>
            )}
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
