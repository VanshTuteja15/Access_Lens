import type { Ionicons } from "@expo/vector-icons";
import type { IssueCategory, Severity } from "./types";

export interface CategoryMeta {
  /** Short pill label, e.g. "Low Contrast". */
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  /** Spoken by screen readers in place of the decorative icon. */
  description: string;
}

export const CATEGORY_META: Record<IssueCategory, CategoryMeta> = {
  contrast: {
    label: "Low Contrast",
    icon: "eye-outline",
    description: "Colour contrast issue",
  },
  textSize: {
    label: "Small Text",
    icon: "text-outline",
    description: "Text size issue",
  },
  layout: {
    label: "No Structure",
    icon: "git-network-outline",
    description: "Layout and structure issue",
  },
  altText: {
    label: "Missing Alt Text",
    icon: "image-outline",
    description: "Alternative text issue",
  },
};

export const SEVERITY_LABEL: Record<Severity, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

export function issueCountLabel(count: number): string {
  if (count === 0) return "No issues found";
  return `${count} ${count === 1 ? "issue" : "issues"} found`;
}

/** "2 hours ago" / "Yesterday" / "Oct 22" — matches the History mockup. */
export function relativeTime(iso: string, now = new Date()): string {
  const then = new Date(iso);
  const diffMs = now.getTime() - then.getTime();
  if (Number.isNaN(diffMs)) return "";

  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60)
    return `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;

  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const startOfThen = new Date(then);
  startOfThen.setHours(0, 0, 0, 0);
  const days = Math.round(
    (startOfToday.getTime() - startOfThen.getTime()) / 86_400_000,
  );

  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;

  return then.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** "Oct 24, 2023 • 2:45 PM" — the Report header timestamp. */
export function formatScanTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const date = d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const time = d.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${date} • ${time}`;
}
