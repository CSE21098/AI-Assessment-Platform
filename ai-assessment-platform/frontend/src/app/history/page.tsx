"use client"
import { useEffect, useState } from "react"
import Link from "next/link"
import { reportApi } from "@/lib/apiClient"
import { ProtectedLayout } from "@/components/layout/ProtectedLayout"
import { Badge } from "@/components/ui/Badge"
import { Spinner } from "@/components/ui/Spinner"
import { cn, getScoreColor } from "@/lib/utils"
import type { HistoryEntry } from "@/types"
import { History, Trophy, ChevronRight, FileText } from "lucide-react"

export default function HistoryPage() {
  const [entries, setEntries] = useState<HistoryEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    reportApi.history()
      .then(({ data }) => setEntries(data))
      .catch(() => setEntries([]))
      .finally(() => setLoading(false))
  }, [])

  return (
    <ProtectedLayout>
      <div className="max-w-3xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <History className="w-6 h-6 text-brand-500" />
            My History
          </h1>
          <p className="text-slate-400 text-sm mt-1">All your past assessments and results</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-20"><Spinner size="lg" /></div>
        ) : entries.length === 0 ? (
          <div className="card p-16 text-center">
            <FileText className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-300 font-medium">No assessments yet</p>
            <p className="text-slate-500 text-sm mt-1">Complete a test to see your history here</p>
            <Link href="/dashboard" className="btn-primary inline-flex mt-5">Start Assessment</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => (
              <div key={entry.test_id} className="card p-5 hover:border-brand-500/30 transition-colors">
                <div className="flex items-center gap-4">
                  {/* Score circle */}
                  <div className={cn(
                    "w-14 h-14 rounded-full border-2 flex items-center justify-center shrink-0",
                    entry.status === "expired"
                      ? "bg-surface border-slate-600"
                      : "bg-surface border-surface-border"
                  )}>
                    {entry.status === "expired" ? (
                      <span className="text-xs font-semibold text-slate-500">N/A</span>
                    ) : (
                      <span className={cn("text-lg font-bold", getScoreColor(entry.score))}>
                        {entry.score.toFixed(0)}%
                      </span>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      {entry.status === "expired" ? (
                        <Badge variant="error">Abandoned</Badge>
                      ) : (
                        <Badge variant="success">Completed</Badge>
                      )}
                      <Badge variant="info" className="capitalize">{entry.difficulty}</Badge>
                      {entry.status !== "expired" && (
                        <Badge variant={entry.submitted_count === entry.question_count ? "success" : "warning"}>
                          {entry.submitted_count}/{entry.question_count} submitted
                        </Badge>
                      )}
                      <span className="text-xs text-slate-500">
                        {new Date(entry.created_at).toLocaleDateString("en-US", {
                          year: "numeric", month: "short", day: "numeric",
                        })}
                      </span>
                      {entry.end_time && (
                        <span className="text-xs text-slate-600">
                          · {Math.round(
                            (new Date(entry.end_time).getTime() - new Date(entry.created_at).getTime()) / 60000
                          )} min
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {entry.topics.map((t) => (
                        <span key={t} className="tag capitalize text-xs">{t.replace("_", " ")}</span>
                      ))}
                    </div>
                  </div>

                  {/* View report — only for completed */}
                  {entry.status !== "expired" && (
                    <Link
                      href={`/report?id=${entry.test_id}`}
                      className="flex items-center gap-1.5 text-sm text-brand-500 hover:text-brand-100 transition-colors shrink-0"
                    >
                      <Trophy className="w-4 h-4" />
                      View Report
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </ProtectedLayout>
  )
}
