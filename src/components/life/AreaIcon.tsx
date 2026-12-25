import {
  Brain,
  Briefcase,
  Circle,
  Dumbbell,
  GraduationCap,
  HeartPulse,
  Home,
  Music,
  Plane,
  Sparkles,
  Sun,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

export const AREA_ICONS: Record<string, LucideIcon> = {
  "heart-pulse": HeartPulse,
  brain: Brain,
  briefcase: Briefcase,
  wallet: Wallet,
  users: Users,
  "graduation-cap": GraduationCap,
  home: Home,
  sun: Sun,
  dumbbell: Dumbbell,
  plane: Plane,
  music: Music,
  sparkles: Sparkles,
  circle: Circle,
};

export const AREA_COLORS = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#06b6d4", "#3b82f6", "#8b5cf6", "#ec4899"];

/** An area's icon on a soft tint of its colour. */
export function AreaIcon({
  icon,
  color,
  className,
  size = "md",
}: {
  icon: string;
  color: string | null;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const Icon = AREA_ICONS[icon] ?? Circle;
  const c = color ?? "var(--text-tertiary)";
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-lg",
        size === "sm" && "size-5 rounded-md",
        size === "md" && "size-8",
        size === "lg" && "size-10 rounded-xl",
        className
      )}
      style={{ backgroundColor: `color-mix(in srgb, ${c} 14%, transparent)`, color: c }}
    >
      <Icon className={cn(size === "sm" ? "size-3" : size === "md" ? "size-4" : "size-5")} strokeWidth={1.5} />
    </span>
  );
}
