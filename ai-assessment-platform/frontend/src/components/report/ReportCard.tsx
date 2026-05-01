import { cn, getScoreColor, getGradeColor, getSeverityColor } from "@/lib/utils"
import { Badge } from "@/components/ui/Badge"
import type { Report } from "@/types"
import {
  CheckCircle2, XCircle, TrendingUp, Shield,
  Lightbulb, Code2, ChevronDown, ChevronUp, AlertCircle
} from "lucide-react"
import { useState } from "react"
import Link from "next/link"

interface ReportCardProps { report: Report; index: number }

export function ReportCard({ report, index }: ReportCardProps) {
  const [showSolution, setShowSolution] = useState(false)
  const [showCases, setShowCases] = useState(false)
  const ai = report.ai_feedback
  const quality = report.code_quality_feedback

  return (
    <div className="card overflow-hidden">
      {/* Header */}
      <div className="p-5 border-b border-surface-border">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500 mb-1">Question {index + 1}</p>
            <h3 className="font-semibold text-slate-800 dark:text-slate-100 text-lg">{report.question_title}</h3>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="info">{report.language}</Badge>
              <span className="text-sm text-slate-600 dark:text-slate-400">
                {report.passed_cases}/{report.total_cases} test cases passed
              </span>
            </div>
          </div>
          <div className="text-right shrink-0">
              <div className={cn("text-3xl font-bold", getScoreColor(report.score))}>
                {report.score.toFixed(0)}%
              </div>
              {quality?.grade && (
                <div className={cn("text-sm font-semibold mt-1", getGradeColor(quality.grade))}>
                  Grade {quality.grade}
                </div>
              )}
              <Link
                href={`/issues?question_id=${report.question_id}`}
                className="mt-2 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-yellow-600 dark:hover:text-yellow-400 transition-colors"
              >
                <AlertCircle className="w-3 h-3" /> Report Issue
              </Link>
            </div>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* AI Summary */}
        {ai?.summary && (
          <div className="bg-surface rounded-lg p-4 border border-surface-border">
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{ai.summary}</p>
          </div>
        )}

        {/* Test Cases toggle */}
        <div>
          <button
            onClick={() => setShowCases(!showCases)}
            className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
          >
            {showCases ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            Test Cases ({report.passed_cases} passed, {report.failed_cases} failed)
          </button>
          {showCases && (
            <div className="mt-3 space-y-2 max-h-64 overflow-y-auto">
              {report.test_results.map((r, i) => (
                <div key={i} className={cn(
                  "rounded-lg border p-3 text-xs font-mono",
                  r.passed ? "bg-emerald-500/5 border-emerald-500/20" : "bg-red-500/5 border-red-500/20"
                )}>
                  <div className="flex items-center gap-2 mb-1.5">
                    {r.passed
                      ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      : <XCircle className="w-3.5 h-3.5 text-red-400" />}
                    <span className={r.passed ? "text-emerald-400" : "text-red-400"}>
                      Case {i + 1}
                    </span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-400 space-y-0.5">
                    <div><span className="text-slate-500">Input: </span>{r.input}</div>
                    <div><span className="text-slate-500">Expected: </span>{r.expected}</div>
                    {!r.passed && <div><span className="text-slate-500">Got: </span><span className="text-red-500 dark:text-red-300">{r.actual || r.error || "—"}</span></div>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Mistakes */}
        {ai?.mistakes?.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
              <XCircle className="w-4 h-4 text-red-500 dark:text-red-400" /> Issues Found
            </h4>
            <div className="space-y-2">
              {ai.mistakes.map((m, i) => (
                <div key={i} className="bg-red-500/5 border border-red-500/20 rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant="error">{m.type.replace(/_/g, " ")}</Badge>
                    {m.line_hint && <span className="text-xs text-slate-500">{m.line_hint}</span>}
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300">{m.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Complexity */}
        {ai?.complexity_analysis && (
          <div>
            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-blue-500 dark:text-blue-400" /> Complexity Analysis
            </h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {[
                { label: "Your Time", value: ai.complexity_analysis.submitted_time },
                { label: "Your Space", value: ai.complexity_analysis.submitted_space },
                { label: "Optimal Time", value: ai.complexity_analysis.optimal_time },
                { label: "Optimal Space", value: ai.complexity_analysis.optimal_space },
              ].map(({ label, value }) => (
                <div key={label} className="bg-surface rounded-lg p-3 border border-surface-border">
                  <p className="text-xs text-slate-600 dark:text-slate-500 mb-1">{label}</p>
                  <p className="font-mono font-semibold text-slate-800 dark:text-slate-200">{value}</p>
                </div>
              ))}
            </div>
            {ai.complexity_analysis.is_optimal && (
              <p className="text-xs text-emerald-400 mt-2 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Optimal solution!
              </p>
            )}
          </div>
        )}

        {/* Optimal approach */}
        {ai?.optimal_approach && (
          <div>
            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-yellow-600 dark:text-yellow-400" /> Optimal Approach
            </h4>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed bg-surface rounded-lg p-3 border border-surface-border">
              {ai.optimal_approach}
            </p>
          </div>
        )}

        {/* Code Quality */}
        {quality && (
          <div>
            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
              <Shield className="w-4 h-4 text-purple-500 dark:text-purple-400" /> Code Quality
            </h4>
            <div className="grid grid-cols-3 gap-2 mb-3">
              {Object.entries(quality.category_scores).map(([cat, score]) => (
                <div key={cat} className="bg-surface rounded-lg p-2 border border-surface-border text-center">
                  <div className={cn("text-lg font-bold", score >= 7 ? "text-emerald-400" : score >= 5 ? "text-yellow-400" : "text-red-400")}>
                    {score}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-500 capitalize mt-0.5">{cat.replace(/_/g, " ")}</div>
                </div>
              ))}
            </div>
            {quality.issues?.length > 0 && (
              <div className="space-y-2">
                {quality.issues.slice(0, 4).map((issue, i) => (
                  <div key={i} className={cn("rounded-lg border px-3 py-2 text-xs", getSeverityColor(issue.severity))}>
                    <span className="font-medium capitalize">{issue.severity}</span>
                    <span className="text-slate-600 dark:text-slate-400 mx-1">·</span>
                    <span>{issue.description}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Improvement tips */}
        {ai?.improvement_tips?.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Improvement Tips</h4>
            <ul className="space-y-1.5">
              {ai.improvement_tips.map((tip, i) => (
                <li key={i} className="text-sm text-slate-600 dark:text-slate-400 flex gap-2">
                  <span className="text-brand-500 shrink-0">•</span>{tip}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Suggested solution toggle */}
        {report.suggested_solution && (
          <div>
            <button
              onClick={() => setShowSolution(!showSolution)}
              className="flex items-center gap-2 text-sm font-medium text-brand-600 dark:text-brand-500 hover:text-brand-700 dark:hover:text-brand-100 transition-colors"
            >
              <Code2 className="w-4 h-4" />
              {showSolution ? "Hide" : "Show"} Suggested Solution
            </button>
            {showSolution && (
              <pre className="mt-3 bg-[#1e1e1e] rounded-lg p-4 text-xs font-mono text-slate-300 overflow-x-auto border border-surface-border">
                {report.suggested_solution}
              </pre>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
