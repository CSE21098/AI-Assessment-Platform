"use client"
import { useState, useEffect, useCallback } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import toast from "react-hot-toast"
import { testApi } from "@/lib/apiClient"
import { useAuth } from "@/hooks/useAuth"
import { useCountdown } from "@/hooks/useCountdown"
import { ProtectedLayout } from "@/components/layout/ProtectedLayout"
import { CodeEditor, DEFAULT_CODE } from "@/components/editor/CodeEditor"
import { TestResultsPanel } from "@/components/test/TestResultsPanel"
import { Spinner } from "@/components/ui/Spinner"
import { Badge } from "@/components/ui/Badge"
import { cn } from "@/lib/utils"
import type { Test, Question, RunResult, Language } from "@/types"
import {
  Play, Send, Flag, ChevronLeft, ChevronRight,
  Clock, CheckCircle2, AlertTriangle, X, Copy
} from "lucide-react"

const LANGUAGES: { value: Language; label: string }[] = [
  { value: "python",     label: "Python 3" },
  { value: "cpp",        label: "C++ (GCC)" },
  { value: "java",       label: "Java" },
  { value: "javascript", label: "JavaScript" },
]

const TEST_DURATION = 1 * 60 * 60 // 1 hour

export default function TestPage() {
  const router = useRouter()
  const params = useSearchParams()
  const testId = params.get("id")

  const [test, setTest] = useState<Test | null>(null)
  const [activeIdx, setActiveIdx] = useState(0)
  const [language, setLanguage] = useState<Language>("python")
  const [codes, setCodes] = useState<Record<string, string>>({})
  const [runResult, setRunResult] = useState<RunResult | null>(null)
  const [running, setRunning] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [showFinishModal, setShowFinishModal] = useState(false)
  const [submitted, setSubmitted] = useState<Record<string, boolean>>({})
  const [loadingTest, setLoadingTest] = useState(true)

  // Load test
  useEffect(() => {
    if (!testId) { router.replace("/dashboard"); return }
    testApi.getActive().then(({ data }) => {
      if (data.active && data.test) {
        setTest(data.test)
      } else {
        toast.error("No active test found")
        router.replace("/dashboard")
      }
    }).catch(() => {
      toast.error("Failed to load test")
      router.replace("/dashboard")
    }).finally(() => setLoadingTest(false))
  }, [testId, router])

  const activeQuestion: Question | undefined = test?.questions[activeIdx]

  const handleExpire = useCallback(async () => {
    if (!test) return
    toast("Time's up! Submitting your test...", { icon: "⏰" })
    await handleFinish(true)
  }, [test])

  const { display: timerDisplay, isWarning, isCritical } = useCountdown(TEST_DURATION, test?.start_time ?? null, handleExpire)

  const currentCode = activeQuestion ? (codes[activeQuestion.id] ?? DEFAULT_CODE[language]) : ""

  const setCode = (val: string) => {
    if (!activeQuestion) return
    setCodes((prev) => ({ ...prev, [activeQuestion.id]: val }))
  }

  const handleRun = async () => {
    if (!activeQuestion) return
    setRunning(true)
    setRunResult(null)
    try {
      const { data } = await testApi.run(activeQuestion.id, currentCode, language)
      setRunResult(data)
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Execution failed")
    } finally {
      setRunning(false)
    }
  }

  const handleSubmit = async () => {
    if (!activeQuestion) return
    setSubmitting(true)
    try {
      const { data } = await testApi.submit(activeQuestion.id, currentCode, language, false)
      setSubmitted((prev) => ({ ...prev, [activeQuestion.id]: true }))
      setRunResult({ passed: data.passed, failed: data.failed, total: data.total, results: data.results })
      toast.success(`Submitted! Score: ${data.score.toFixed(0)}%`)
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Submission failed")
    } finally {
      setSubmitting(false)
    }
  }

  const handleFinish = async (auto = false) => {
    if (!test) return
    setFinishing(true)
    try {
      // Final-submit all questions sequentially to avoid parallel LLM evaluation calls
      for (const q of test.questions) {
        await testApi.submit(q.id, codes[q.id] ?? DEFAULT_CODE[language], language, true)
      }
      await testApi.finish(test.id)
      toast.success("Test finished!")
      router.push(`/report?id=${test.id}`)
    } catch (err: any) {
      toast.error("Failed to finish test")
    } finally {
      setFinishing(false)
      setShowFinishModal(false)
    }
  }

  if (loadingTest) {
    return (
      <ProtectedLayout>
        <div className="flex items-center justify-center h-[calc(100vh-56px)]">
          <div className="text-center space-y-3">
            <Spinner size="lg" />
            <p className="text-slate-500 dark:text-slate-400 text-sm">Loading your test...</p>
          </div>
        </div>
      </ProtectedLayout>
    )
  }

  if (!test || !activeQuestion) return null

  return (
    <ProtectedLayout>
      {/* Top bar */}
      <div className="h-12 bg-surface-card border-b border-surface-border flex items-center px-4 gap-4">
        {/* Question tabs */}
        <div className="flex items-center gap-1">
          {test.questions.map((q, i) => (
            <button
              key={q.id}
              onClick={() => { setActiveIdx(i); setRunResult(null) }}
              className={cn(
                "px-3 py-1 rounded-md text-sm font-medium transition-colors",
                activeIdx === i
                  ? "bg-brand-500/20 text-brand-600 dark:text-brand-100"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              )}
            >
              Q{i + 1}
              {submitted[q.id] && (
                <CheckCircle2 className="inline w-3 h-3 ml-1 text-emerald-400" />
              )}
            </button>
          ))}
        </div>

        <div className="flex-1" />

        {/* Timer */}
        <div className={cn(
          "flex items-center gap-1.5 px-3 py-1 rounded-lg border text-sm font-mono font-semibold",
          isCritical ? "bg-red-500/20 border-red-500/40 text-red-400 animate-pulse"
          : isWarning  ? "bg-yellow-500/20 border-yellow-500/40 text-yellow-400"
                       : "bg-surface border-surface-border text-slate-700 dark:text-slate-300"
        )}>
          <Clock className="w-3.5 h-3.5" />
          {timerDisplay}
        </div>

        <button
          onClick={() => setShowFinishModal(true)}
          className="btn-danger flex items-center gap-1.5 text-sm"
        >
          <Flag className="w-4 h-4" />
          Finish Test
        </button>
      </div>

      {/* Main split layout */}
      <div className="flex h-[calc(100vh-56px-48px)]">
        {/* Left: Problem */}
        <div className="w-[42%] border-r border-surface-border overflow-y-auto p-5 space-y-5">
          <div>
            <div className="flex items-start gap-2 mb-2">
              <span className="text-xs text-slate-500 dark:text-slate-500 font-medium mt-0.5">Q{activeIdx + 1}</span>
              <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 leading-tight">{activeQuestion.title}</h2>
            </div>
            <button
              onClick={() => {
                navigator.clipboard.writeText(activeQuestion.id)
                toast.success("Question ID copied!")
              }}
              className="flex items-center gap-1.5 mb-3 px-2 py-1 rounded-md bg-surface border border-surface-border text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:border-slate-500 transition-colors font-mono"
              title="Copy question ID to report an issue"
            >
              <Copy className="w-3 h-3 shrink-0" />
              <span className="truncate max-w-[200px]">{activeQuestion.id}</span>
            </button>
            <div className="flex flex-wrap gap-1.5 mb-4">
              <Badge variant={
                activeQuestion.difficulty === "easy" ? "success"
                : activeQuestion.difficulty === "hard" ? "error" : "warning"
              } className="capitalize">
                {activeQuestion.difficulty}
              </Badge>
              {activeQuestion.tags.map((tag) => (
                <span key={tag} className="tag capitalize">{tag}</span>
              ))}
              <span className="badge bg-slate-500/20 text-slate-600 dark:text-slate-400 border border-slate-500/30">
                Time: {activeQuestion.expected_complexity.time}
              </span>
              <span className="badge bg-slate-500/20 text-slate-600 dark:text-slate-400 border border-slate-500/30">
                Space: {activeQuestion.expected_complexity.space}
              </span>
            </div>
            <p className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed whitespace-pre-wrap">
              {activeQuestion.description}
            </p>
          </div>

          {/* Constraints */}
          {activeQuestion.constraints.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Constraints</h3>
              <ul className="space-y-1">
                {activeQuestion.constraints.map((c, i) => (
                  <li key={i} className="text-sm text-slate-700 dark:text-slate-300 font-mono bg-surface rounded px-3 py-1.5 border border-surface-border">
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Examples */}
          {activeQuestion.examples.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">Examples</h3>
              <div className="space-y-3">
                {activeQuestion.examples.map((ex, i) => (
                  <div key={i} className="bg-surface rounded-lg border border-surface-border p-3 text-sm font-mono">
                    <div className="text-slate-600 dark:text-slate-400 mb-1"><span className="text-slate-500 dark:text-slate-500">Input: </span>{ex.input}</div>
                    <div className="text-slate-600 dark:text-slate-400 mb-1"><span className="text-slate-500 dark:text-slate-500">Output: </span>{ex.output}</div>
                    {ex.explanation && (
                      <div className="text-slate-500 dark:text-slate-500 text-xs mt-2 font-sans">{ex.explanation}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Editor + Results */}
        <div className="flex-1 flex flex-col">
          {/* Editor toolbar */}
          <div className="h-10 bg-surface-card border-b border-surface-border flex items-center px-3 gap-2">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="bg-surface border border-surface-border text-slate-700 dark:text-slate-300 text-sm rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              {LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>{l.label}</option>
              ))}
            </select>
            <div className="flex-1" />
            <button
              onClick={handleRun}
              disabled={running || submitting}
              className="btn-secondary flex items-center gap-1.5 text-sm !py-1"
            >
              {running ? <Spinner size="sm" /> : <Play className="w-3.5 h-3.5 text-emerald-400" />}
              Run
            </button>
            <button
              onClick={handleSubmit}
              disabled={running || submitting}
              className="btn-primary flex items-center gap-1.5 text-sm !py-1"
            >
              {submitting ? <Spinner size="sm" /> : <Send className="w-3.5 h-3.5" />}
              Submit
            </button>
          </div>

          {/* Monaco editor */}
          <div className="flex-1 min-h-0">
            <CodeEditor
              language={language}
              value={currentCode}
              onChange={setCode}
            />
          </div>

          {/* Results panel */}
          {runResult && (
            <div className="h-52 border-t border-surface-border overflow-y-auto p-3 bg-surface">
              <TestResultsPanel
                results={runResult.results}
                passed={runResult.passed}
                total={runResult.total}
              />
            </div>
          )}
        </div>
      </div>

      {/* Finish confirmation modal */}
      {showFinishModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="card p-6 w-full max-w-sm">
            <div className="flex items-start gap-3 mb-4">
              <AlertTriangle className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-slate-800 dark:text-slate-100">Finish Test?</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  This will submit all your answers and end the test. You cannot continue after this.
                </p>
              </div>
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400 bg-surface rounded-lg p-3 mb-4 border border-surface-border">
              {test.questions.map((q, i) => (
                <div key={q.id} className="flex items-center gap-2 py-0.5">
                  {submitted[q.id]
                    ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    : <div className="w-3.5 h-3.5 rounded-full border border-slate-500" />}
                  <span className={submitted[q.id] ? "text-slate-700 dark:text-slate-300" : "text-slate-500 dark:text-slate-500"}>
                    Q{i + 1}: {q.title}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowFinishModal(false)} className="btn-secondary flex-1">
                Cancel
              </button>
              <button
                onClick={() => handleFinish(false)}
                disabled={finishing}
                className="btn-primary flex-1 flex items-center justify-center gap-2"
              >
                {finishing ? <Spinner size="sm" /> : "Finish & Submit"}
              </button>
            </div>
          </div>
        </div>
      )}
    </ProtectedLayout>
  )
}
