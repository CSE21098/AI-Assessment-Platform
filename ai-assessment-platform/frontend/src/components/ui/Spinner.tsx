import { cn } from "@/lib/utils"

interface SpinnerProps { className?: string; size?: "sm" | "md" | "lg" }

export function Spinner({ className, size = "md" }: SpinnerProps) {
  const sizes = { sm: "w-4 h-4", md: "w-6 h-6", lg: "w-10 h-10" }
  return (
    <div className={cn(
      "border-2 border-brand-500 border-t-transparent rounded-full animate-spin",
      sizes[size], className
    )} />
  )
}

export function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <Spinner size="lg" />
    </div>
  )
}
