import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0")
  const s = (seconds % 60).toString().padStart(2, "0")
  return `${m}:${s}`
}

export function getScoreColor(score: number): string {
  if (score >= 80) return "text-emerald-600 dark:text-emerald-400"
  if (score >= 50) return "text-yellow-600 dark:text-yellow-400"
  return "text-red-600 dark:text-red-400"
}

export function getGradeColor(grade: string): string {
  const map: Record<string, string> = {
    A: "text-emerald-600 dark:text-emerald-400", B: "text-blue-600 dark:text-blue-400",
    C: "text-yellow-600 dark:text-yellow-400",   D: "text-orange-600 dark:text-orange-400", F: "text-red-600 dark:text-red-400",
  }
  return map[grade] ?? "text-slate-600 dark:text-slate-400"
}

export function getSeverityColor(severity: string): string {
  const map: Record<string, string> = {
    critical: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/30",
    major:    "bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/30",
    minor:    "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400 border-yellow-500/30",
    info:     "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/30",
  }
  return map[severity] ?? "bg-slate-500/10 text-slate-700 dark:text-slate-400 border-slate-500/30"
}
