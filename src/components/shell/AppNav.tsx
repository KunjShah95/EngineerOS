"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  BookOpenText,
  Plug,
  Bookmark,
  Calendar,
  CalendarDays,
  ClipboardCheck,
  Inbox,
  LayoutGrid,
  Sun,
  CheckSquare,
  ChevronRight,
  Code2,
  Scissors,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Network,
  Scale,
  Search,
  Settings,
  Sparkles,
  Target,
  Timer,
  TrendingUp,
  Users,
  MessageSquareText,
  Mic,
  GitFork,
  Workflow,
  SlidersHorizontal,
  Wrench,
} from "lucide-react";

import { useUiStore } from "@/lib/store/ui";
import { WorkspaceSwitcher } from "@/components/shell/WorkspaceSwitcher";
import { useModCombo } from "@/hooks/usePlatformShortcut";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

/**
 * Primary navigation.
 *
 * A first-time visitor used to be handed 22 destinations at once, including
 * "Architecture", "Snippets" and "Mind map" — a control panel, not an
 * invitation. The default view is now the handful of things that make sense on
 * day one, and the rest sits behind one persisted toggle.
 *
 * Collapsing is presentation, never permission. Every advanced route still works,
 * still has its keyboard shortcut, and is still findable from ⌘K; and someone who
 * has already finished onboarding defaults to the toggle being *on*, because
 * hiding tools they use daily would be a downgrade disguised as a simplification.
 *
 * Labels are the other half of this: `Daily` reads like a calendar app, `Journal`
 * reads like something to write in. Same route, clearer promise.
 */

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

/** The daily loop: capture, see the day, do the work. */
const ESSENTIALS: NavItem[] = [
  { href: "/today", label: "Today", icon: Sun },
  { href: "/inbox", label: "Inbox", icon: Inbox },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/notes", label: "Notes", icon: FileText },
  { href: "/daily", label: "Journal", icon: CalendarDays },
];

/** The rest of life: areas it rolls up into, and the review that keeps it honest. */
const LIFE: NavItem[] = [
  { href: "/areas", label: "Areas", icon: LayoutGrid },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/habits", label: "Habits", icon: TrendingUp },
  { href: "/contacts", label: "People", icon: Users },
  { href: "/review", label: "Weekly review", icon: ClipboardCheck },
];

/** Collecting and asking — the two things that pull people back in. */
const LIBRARY: NavItem[] = [
  { href: "/assistant", label: "Ask AI", icon: Sparkles },
  { href: "/decisions", label: "Decisions", icon: Scale },
  { href: "/bookmarks", label: "Saved links", icon: Bookmark },
  { href: "/reading", label: "Reading list", icon: BookOpenText },
];

/** Using the workspace from outside: Claude and other MCP clients. */
const CONNECT: NavItem[] = [{ href: "/connect", label: "Connect Claude", icon: Plug }];

/**
 * Everything whose name assumes a context, or whose value only appears once
 * there's real data in the workspace. Hidden by default, never restricted.
 */
const ADVANCED: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/automation", label: "Automations", icon: Workflow },
  { href: "/graph", label: "Knowledge graph", icon: GitFork },
  { href: "/mindmap", label: "Mind map", icon: Network },
  { href: "/architecture", label: "Design notes", icon: Network },
  { href: "/code", label: "Code", icon: Code2 },
  { href: "/snippets", label: "Snippets", icon: Scissors },
  { href: "/pdf-chat", label: "PDF chat", icon: MessageSquareText },
  { href: "/voice", label: "Voice notes", icon: Mic },
  { href: "/meetings", label: "Meetings", icon: Users },
  { href: "/pomodoro", label: "Focus timer", icon: Timer },
];

const ACCOUNT: NavItem[] = [{ href: "/settings", label: "Settings", icon: Settings }];

/**
 * The active item is marked by one pill that slides between links (shared
 * layoutId), so moving around the app reads as one continuous surface. No
 * entrance animation: this list is used dozens of times a day.
 */
function NavLink({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const pathname = usePathname();
  const Icon = item.icon;
  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
  return (
    <Link
      href={item.href}
      title={collapsed ? item.label : undefined}
      aria-label={collapsed ? item.label : undefined}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-8 items-center text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
        collapsed ? "justify-center rounded-lg px-0" : "gap-2.5 rounded-lg px-2.5",
        active ? "text-foreground" : "text-secondary hover:bg-surface-hover/70 hover:text-foreground"
      )}
    >
      {active ? (
        <motion.span
          layoutId="app-nav-active"
          aria-hidden
          transition={{ type: "spring", stiffness: 500, damping: 40 }}
          className="absolute inset-0 rounded-lg bg-surface-hover shadow-card"
        >
          <span className="absolute top-1/2 left-0 h-3.5 w-[3px] -translate-y-1/2 rounded-r-full bg-accent" />
        </motion.span>
      ) : null}
      <Icon
        className={cn(
          "relative size-4 shrink-0 transition-colors duration-150",
          active ? "text-accent" : "text-faint group-hover:text-foreground"
        )}
        strokeWidth={1.5}
      />
      {!collapsed && <span className="relative truncate">{item.label}</span>}
    </Link>
  );
}

function NavGroup({
  label,
  items,
  collapsed,
}: {
  label?: string;
  items: NavItem[];
  collapsed: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      {label && !collapsed && (
        /* Mono micro-label, not uppercase Inter — group headers are metadata. */
        <span className="label-mono px-2.5 text-[10px]">{label}</span>
      )}
      <div className="flex flex-col gap-0.5">
        {items.map((item) => (
          <NavLink key={item.href} item={item} collapsed={collapsed} />
        ))}
      </div>
    </div>
  );
}

export function AppNav({ collapsed = false }: { collapsed?: boolean }) {
  const setCommandPaletteOpen = useUiStore((s) => s.setCommandPaletteOpen);
  const advancedToolsOpen = useUiStore((s) => s.advancedToolsOpen);
  const toggleAdvancedTools = useUiStore((s) => s.toggleAdvancedTools);
  const searchShortcut = useModCombo("K");

  return (
    <nav className="flex flex-1 flex-col overflow-hidden" aria-label="Primary">
      <WorkspaceSwitcher collapsed={collapsed} />

      <div className="flex-1 overflow-y-auto p-3">
        <div className="flex flex-col gap-5">
          <NavGroup items={ESSENTIALS} collapsed={collapsed} />
          <NavGroup label="Life" items={LIFE} collapsed={collapsed} />
          <NavGroup label="Library" items={LIBRARY} collapsed={collapsed} />
          <NavGroup label="Connect" items={CONNECT} collapsed={collapsed} />
          {advancedToolsOpen && <NavGroup label="All tools" items={ADVANCED} collapsed={collapsed} />}

          {/* Progressive disclosure. Sits below the list it controls and above
              Settings, so the two always-reachable things frame the list. */}
          <button
            type="button"
            onClick={toggleAdvancedTools}
            aria-expanded={advancedToolsOpen}
            aria-label={advancedToolsOpen ? "Fewer tools" : `Show all ${ADVANCED.length} tools`}
            title={collapsed ? (advancedToolsOpen ? "Fewer tools" : "Show all tools") : undefined}
            className={cn(
              "flex items-center rounded-lg py-1.5 text-xs font-medium text-faint transition-colors duration-150 hover:bg-surface-hover hover:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
              collapsed ? "justify-center px-0" : "gap-2 px-2.5"
            )}
          >
            {advancedToolsOpen ? (
              <SlidersHorizontal className="size-3.5 shrink-0" strokeWidth={1.5} />
            ) : (
              <Wrench className="size-3.5 shrink-0" strokeWidth={1.5} />
            )}
            {!collapsed && (
              <>
                <span className="flex-1 text-left">
                  {advancedToolsOpen ? "Fewer tools" : `Show all ${ADVANCED.length} tools`}
                </span>
                <ChevronRight
                  className={cn(
                    "size-3 shrink-0 transition-transform duration-150",
                    advancedToolsOpen && "rotate-90"
                  )}
                  strokeWidth={1.75}
                />
              </>
            )}
          </button>

          <NavGroup items={ACCOUNT} collapsed={collapsed} />
        </div>
      </div>

      <div className="shrink-0 border-t border-border-subtle p-3">
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          aria-label={`Search (${searchShortcut})`}
          title={collapsed ? `Search (${searchShortcut})` : undefined}
          className={cn(
            "flex w-full items-center bg-base/50 text-[13px] font-medium text-secondary shadow-card transition-colors duration-150 hover:bg-base hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
            collapsed ? "justify-center gap-0 rounded-lg px-0 py-2" : "gap-2.5 rounded-lg px-2.5 py-2"
          )}
        >
          <Search className="size-4 shrink-0" strokeWidth={1.5} />
          {!collapsed && (
            <>
              Search
              {/* Keycaps are mono and tabular so the column of them in the
                  shortcuts page and this one read the same. */}
              <kbd className="figure-mono ml-auto rounded bg-elevated shadow-card px-1.5 py-0.5 text-[10px] text-faint">
                {searchShortcut}
              </kbd>
            </>
          )}
        </button>
      </div>
    </nav>
  );
}
