"use client"
import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { adminApi } from "@/lib/apiClient"
import { ProtectedLayout } from "@/components/layout/ProtectedLayout"
import { Badge } from "@/components/ui/Badge"
import { Spinner } from "@/components/ui/Spinner"
import { cn, getScoreColor } from "@/lib/utils"
import { ArrowLeft, CheckCircle2, XCircle, AlertTriangle, Lightbulb, Code2, Trophy } from "lucide-react"
import toast from "react-hot-toast"

function shortId(id: string) {
  return "SUB-" + id.replace(/-/g, "").slice(0, 6).toUpperCase()
}

export default function SubmissionDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [report, setReport] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    adminApi.submissionDetail(id)
      .then(({ data }) => setReport(data))
      .catch(() => { toast.error("Failed to load submission"); router.back() })
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return (
    <ProtectedLayout adminOnly>
      <div className="flex justify-center py-20"><Spinner size="lg" /></div>
    </ProtectedLayout>
  )

  if (!report) return null

  const ai = report.ai_feedback
  const quality = report.code_quality_feedback

  return (
    <ProtectedLayout adminOnly>
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <button onClick={() => router.back()} className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-xl font-bold text-slate-800 dark:text-slate-100 truncate">{report.question_title}</h1>
              <span className="font-mono text-xs bg-surface border border-surface-border text-slate-600 dark:text-slate-400 px-2 py-1 rounded">
                {shortId(report.submission_id)}
              </span>
              <Badge variant="info">{report.language}</Badge>
              <span className={cn("text-lg font-bold", getScoreColor(report.score))}>
                {report.score.toFixed(0)}%
              </span>
              <span className="text-sm text-slate-600 dark:text-slate-500">{report.passed_cases}/{report.total_cases} passed</span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-500 mt-1">
              User: {report.user_email} · {new Date(report.created_at).toLocaleString()}
            </p>
          </div>
        </div>

        {/* Two-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Left: Submitted Code */}
          <div className="space-y-4">
            <div className="card overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-3 border-b border-surface-border">
                <Code2 className="w-4 h-4 text-brand-500" />
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">Submitted Code</span>
              </div>
              <pre className="bg-[#1e1e1e] p-4 text-xs font-mono text-slate-300 overflow-x-auto max-h-[500px] overflow-y-auto">
                {report.code}
              </pre>
            </div>

            {/* Test results */}
            {report.test_results?.length > 0 && (
              <div className="card overflow-hidden">
                <div className="px-4 py-3 border-b border-surface-border">
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">Test Results</span>
                </div>
                <div className="divide-y divide-surface-border max-h-64 overflow-y-auto">
                  {report.test_results.map((r: any, i: number) => (
                    <div key={i} className="px-4 py-2.5 flex items-center gap-3 text-xs">
                      {r.passed
                        ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        : <XCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />}
                      <span className={r.passed ? "text-emerald-400" : "text-red-400"}>
                        Case {i + 1}
                      </span>
                      <span className="text-slate-600 dark:text-slate-500 font-mono truncate">in: {r.input}</span>
                      {!r.passed && (
                        <span className="text-slate-600 dark:text-slate-500 font-mono truncate ml-auto">
                          got: {r.actual}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: AI Review */}
          <div className="space-y-4">
            {/* Summary */}
            {ai?.summary && (
              <div className="card p-4">
                <div className="flex items-center gap-2 mb-2">
                  <Trophy className="w-4 h-4 text-brand-500" />
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">AI Summary</span>
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{ai.summary}</p>
              </div>
            )}

            {/* Complexity */}
            {ai?.complexity_analysis && (
              <div className="card p-4">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">Complexity Analysis</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    ["Submitted Time",  ai.complexity_analysis.submitted_time],
                    ["Submitted Space", ai.complexity_analysis.submitted_space],
                    ["Optimal Time",    ai.complexity_analysis.optimal_time],
                    ["Optimal Space",   ai.complexity_analysis.optimal_space],
                  ].map(([label, val]) => (
                    <div key={label} className="bg-surface rounded p-2 border border-surface-border">
                      <p className="text-slate-600 dark:text-slate-500 mb-0.5">{label}</p>
                      <p className="font-mono font-semibold text-slate-800 dark:text-slate-200">{val}</p>
                    </div>
                  ))}
                </div>
                {ai.complexity_analysis.is_optimal && (
                  <p className="text-xs text-emerald-400 mt-2 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Optimal solution
                  </p>
                )}
              </div>
            )}

            {/* Mistakes */}
            {ai?.mistakes?.length > 0 && (
              <div className="card p-4">
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-4 h-4 text-yellow-400" />
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">Issues Found</span>
                </div>
                <div className="space-y-2">
                  {ai.mistakes.map((m: any, i: number) => (
                    <div key={i} className="bg-surface rounded-lg p-3 border border-surface-border text-xs">
                      <p className="text-yellow-400 font-medium mb-1">{m.type}</p>
                      <p className="text-slate-700 dark:text-slate-300">{m.description}</p>
                      {m.line_hint && <p className="text-slate-600 dark:text-slate-500 mt-1 font-mono">{m.line_hint}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Improvement tips */}
            {ai?.improvement_tips?.length > 0 && (
              <div className="card p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Lightbulb className="w-4 h-4 text-brand-500" />
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">Improvement Tips</span>
                </div>
                <ul className="space-y-1.5">
                  {ai.improvement_tips.map((tip: string, i: number) => (
                    <li key={i} className="text-sm text-slate-700 dark:text-slate-300 flex gap-2">
                      <span className="text-brand-500 shrink-0">·</span>{tip}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Code quality */}
            {quality?.overall_score != null && (
              <div className="card p-4">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
                  Code Quality — Grade {quality.grade} ({quality.overall_score}/10)
                </p>
                <div className="grid grid-cols-3 gap-2 mb-3">
                  {Object.entries(quality.category_scores ?? {}).map(([cat, score]: any) => (
                    <div key={cat} className="bg-surface rounded p-2 border border-surface-border text-center">
                      <p className={cn("text-base font-bold",
                        score >= 7 ? "text-emerald-400" : score >= 5 ? "text-yellow-400" : "text-red-400"
                      )}>{score}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-500 capitalize mt-0.5">{cat.replace(/_/g, " ")}</p>
                    </div>
                  ))}
                </div>
                {quality.positive_aspects?.length > 0 && (
                  <div className="space-y-1">
                    {quality.positive_aspects.map((p: string, i: number) => (
                      <p key={i} className="text-xs text-emerald-400 flex gap-1.5">
                        <CheckCircle2 className="w-3 h-3 shrink-0 mt-0.5" />{p}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Suggested solution */}
            {report.suggested_solution && (
              <div className="card overflow-hidden">
                <div className="px-4 py-3 border-b border-surface-border">
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">Suggested Solution</span>
                </div>
                <pre className="bg-[#1e1e1e] p-4 text-xs font-mono text-slate-300 overflow-x-auto max-h-80 overflow-y-auto">
                  {report.suggested_solution}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>
    </ProtectedLayout>
  )
}
