// Renders a single parking slot tile with status colors and click-to-detail
import { cn } from "@/lib/utils";
import type { Slot } from "@/store/parking-store";
import { Car, Bike, Zap } from "lucide-react";

const statusStyles: Record<Slot["status"], string> = {
  available: "border-primary/40 bg-primary/10 text-primary hover:bg-primary/20",
  occupied: "border-destructive/40 bg-destructive/15 text-destructive",
  reserved: "border-warning/40 bg-warning/15 text-[oklch(0.83_0.17_85)]",
  ev: "border-chart-2/40 bg-chart-2/15 text-[oklch(0.7_0.18_230)]",
};

export function SlotTile({
  slot,
  onClick,
  size = "md",
  selected = false,
  className,
}: {
  slot: Slot;
  onClick?: (s: Slot) => void;
  size?: "sm" | "md";
  selected?: boolean;
  className?: string;
}) {
  const Icon = slot.status === "ev" ? Zap : slot.row === "C" ? Bike : Car;
  return (
    <button
      type="button"
      onClick={() => onClick?.(slot)}
      aria-pressed={selected || undefined}
      className={cn(
        "group relative rounded-lg border transition-all duration-200",
        "flex flex-col items-center justify-center gap-1",
        size === "md" ? "h-16 w-full" : "h-12 w-full",
        statusStyles[slot.status],
        slot.status === "available" && "animate-pulse-neon",
        selected && "ring-2 ring-primary ring-offset-1 ring-offset-background",
        className,
      )}
      title={`${slot.id} — ${slot.status}${slot.vehicle ? ` (${slot.vehicle})` : ""}`}
    >
      <Icon className={size === "md" ? "h-4 w-4" : "h-3 w-3"} />
      <span className="text-[10px] font-mono font-semibold tracking-tight">
        {slot.row}
        {String(slot.index).padStart(2, "0")}
      </span>
    </button>
  );
}
