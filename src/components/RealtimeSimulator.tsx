// Syncs the frontend with the Express + MongoDB backend and drives simulated sensor ticks.
import { useEffect } from "react";
import { useAuth } from "@/store/auth-store";
import { useParking } from "@/store/parking-store";

export function RealtimeSimulator() {
  const token = useAuth((s) => s.token);
  const refreshMe = useAuth((s) => s.refreshMe);
  const loadState = useParking((s) => s.loadState);
  const tick = useParking((s) => s.tick);

  useEffect(() => {
    if (!token) return;
    void refreshMe();
    void loadState();
    const id = setInterval(() => {
      void tick();
    }, 4000);
    return () => clearInterval(id);
  }, [token, refreshMe, loadState, tick]);

  return null;
}
