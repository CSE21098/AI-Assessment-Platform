import { CheckCircle2, XCircle, Clock } from "lucide-react"
import type { TestCaseResult } from "@/types"
import { cn } from "@/lib/utils"

interface TestResultsPanelProps {
  results: TestCaseResult[]
  passed: number
  total: number
}

export function TestResultsPanel({ results, passed, total }: TestResultsPanelProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Test Results</span>
        <span className={cn("text-sm font-semibold", passed === total ? "text-emerald-400" : "text-yellow-400")}>
          {passed}/{total} passed
        </span>
      </div>
      {results.map((r, i) => (
        <div
          key={i}
          className={cn(
            "rounded-lg border p-3 text-xs font-mono",
            r.passed
              ? "bg-emerald-500/5 border-emerald-500/20"
              : "bg-red-500/5 border-red-500/20"
          )}
        >
          <div className="flex items-center gap-2 mb-2">
            {r.passed
              ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              : <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />}
            <span className={r.passed ? "text-emerald-400" : "text-red-400"}>
              Case {i + 1} — {r.status}
            </span>
            {r.execution_time_ms > 0 && (
              <span className="ml-auto text-slate-500 dark:text-slate-500 flex items-center gap-1">
                <Clock className="w-3 h-3" />{r.execution_time_ms.toFixed(0)}ms
              </span>
            )}
          </div>
          <div className="space-y-1 text-slate-600 dark:text-slate-400">
            <div><span className="text-slate-500 dark:text-slate-500">Input: </span>{r.input}</div>
            <div><span className="text-slate-500 dark:text-slate-500">Expected: </span>{r.expected}</div>
            {!r.passed && <div><span className="text-slate-500 dark:text-slate-500">Got: </span><span className="text-red-500 dark:text-red-300">{r.actual || r.error || "—"}</span></div>}
          </div>
        </div>
      ))}
    </div>
  )
}
