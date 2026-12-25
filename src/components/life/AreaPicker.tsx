"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AreaIcon } from "@/components/life/AreaIcon";
import { useLifeAreas } from "@/hooks/useLife";

const NONE = "none";

/** Pick a life area. Renders nothing when areas aren't available yet. */
export function AreaPicker({
  workspaceId,
  value,
  onChange,
  className,
  placeholder = "No area",
}: {
  workspaceId: string | null;
  value: string | null | undefined;
  onChange: (areaId: string | null) => void;
  className?: string;
  placeholder?: string;
}) {
  const { areas, isError } = useLifeAreas(workspaceId);
  if (isError) return null;
  return (
    <Select value={value ?? NONE} onValueChange={(v) => onChange(v === NONE ? null : v)}>
      <SelectTrigger className={className ?? "w-full"} aria-label="Area">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>{placeholder}</SelectItem>
        {areas.map((a) => (
          <SelectItem key={a.id} value={a.id}>
            <span className="inline-flex items-center gap-2">
              <AreaIcon icon={a.icon} color={a.color} size="sm" />
              {a.name}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
