"use client"
import { useEffect, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { reportApi } from "@/lib/apiClient"
import { ProtectedLayout } from "@/components/layout/ProtectedLayout"
import { ReportCard } from "@/components/report/ReportCard"
import { Spinner } from "@/components/ui/Spinner"
import { getScoreColor } from "@/lib/utils"
import { cn } from "@/lib/utils"
import type { TestReport } from "@/types"
import { Trophy, LayoutDashboard, AlertCircle } from "lucide-react"
import Link from "next/link"

export default function ReportPage() {
  const params = useSearchParams()
  const testId = params.get("id")
  const router = useRouter()
  const [report, setReport] = useState<TestReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!testId) { router.replace("/dashboard"); return }
    reportApi.get(testId)
      .then(({ data }) => setReport(data))
      .catch(() => setError("Failed to load report"))
      .finally(() => setLoading(false))
  }, [testId, router])

  return (
    <ProtectedLayout>
      <div className="max-w-3xl mx-auto px-6 py-10">
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Spinner size="lg" />
            <p className="text-slate-600 dark:text-slate-400 text-sm">Loading your report...</p>
          </div>
        )}

        {error && (
          <div className="card p-8 text-center">
            <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
            <p className="text-slate-700 dark:text-slate-300">{error}</p>
            <Link href="/dashboard" className="btn-primary inline-flex mt-4">Back to Dashboard</Link>
          </div>
        )}

        {report && (
          <>
            {/* Summary header */}
            <div className="card p-6 mb-6 flex items-center gap-6">
              <div className="w-16 h-16 rounded-full bg-brand-500/20 border-2 border-brand-500/40 flex items-center justify-center shrink-0">
                <Trophy className="w-7 h-7 text-brand-500" />
              </div>
              <div className="flex-1">
                <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100">Assessment Complete</h1>
                <p className="text-slate-600 dark:text-slate-400 text-sm mt-0.5">
                  {report.reports.length} question{report.reports.length !== 1 ? "s" : ""} evaluated
                </p>
              </div>
              <div className="text-right">
                <div className={cn("text-4xl font-bold", getScoreColor(report.total_score))}>
                  {report.total_score.toFixed(0)}%
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">Overall Score</p>
              </div>
            </div>

            {/* Per-question reports */}
            <div className="space-y-5">
              {report.reports.map((r, i) => (
                <ReportCard key={r.id} report={r} index={i} />
              ))}
            </div>

            {/* Actions */}
            <div className="flex gap-3 mt-8">
              <Link href="/dashboard" className="btn-primary flex items-center gap-2">
                <LayoutDashboard className="w-4 h-4" />
                New Assessment
              </Link>
              <Link href="/issues" className="btn-secondary flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                Report an Issue
              </Link>
            </div>
          </>
        )}
      </div>
    </ProtectedLayout>
  )
}
