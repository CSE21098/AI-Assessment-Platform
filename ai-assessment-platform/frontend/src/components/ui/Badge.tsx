import { cn } from "@/lib/utils"
import { ReactNode } from "react"

interface BadgeProps {
  children: ReactNode
  variant?: "default" | "success" | "error" | "warning" | "info"
  className?: string
}

const variants = {
  default: "bg-slate-500/20 text-slate-600 dark:text-slate-300 border-slate-500/30",
  success: "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
  error:   "bg-red-500/20 text-red-600 dark:text-red-400 border-red-500/30",
  warning: "bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border-yellow-500/30",
  info:    "bg-blue-500/20 text-blue-600 dark:text-blue-400 border-blue-500/30",
}

export function Badge({ children, variant = "default", className }: BadgeProps) {
  return (
    <span className={cn("badge border", variants[variant], className)}>
      {children}
    </span>
  )
}
