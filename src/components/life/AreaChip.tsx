"use client";

import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { AreaIcon } from "@/components/life/AreaIcon";
import { useLifeAreas, useSetItemArea, type AreaTable } from "@/hooks/useLife";
import { cn } from "@/lib/utils";

const NONE = "none";

/** A small inline control that shows and changes an item's area. */
export function AreaChip({
  workspaceId,
  table,
  id,
  areaId,
  className,
}: {
  workspaceId: string | null;
  table: AreaTable;
  id: string;
  areaId: string | null | undefined;
  className?: string;
}) {
  const { areas, isError } = useLifeAreas(workspaceId);
  const setArea = useSetItemArea(workspaceId);
  if (isError) return null;
  const area = areas.find((a) => a.id === areaId);
  return (
    <Select value={areaId ?? NONE} onValueChange={(v) => setArea.mutate({ table, id, areaId: v === NONE ? null : v })}>
      <SelectTrigger
        aria-label="Area"
        className={cn(
          "h-6 w-auto gap-1 rounded-full border-0 bg-surface-hover px-2 text-[11px] text-secondary shadow-none [&>svg:last-child]:hidden",
          className
        )}
      >
        {area ? (
          <span className="inline-flex items-center gap-1">
            <AreaIcon icon={area.icon} color={area.color} size="sm" className="size-4" />
            {area.name}
          </span>
        ) : (
          <span className="text-faint">+ Area</span>
        )}
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>No area</SelectItem>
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
