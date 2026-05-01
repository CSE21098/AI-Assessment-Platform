"use client"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { testApi } from "@/lib/apiClient"
import { useAuth } from "@/hooks/useAuth"
import { ProtectedLayout } from "@/components/layout/ProtectedLayout"
import { Spinner } from "@/components/ui/Spinner"
import { Play, AlertTriangle, ArrowRight, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Test } from "@/types"

const TOPICS = ["array","string","dp","graph","tree","linked_list","sorting","binary_search","stack","queue","hash_map","recursion"]

export default function DashboardPage() {
  const { user } = useAuth()
  const router = useRouter()
  const [topics, setTopics] = useState<string[]>(["array","string"])
  const [loading, setLoading] = useState(false)
  const [activeTest, setActiveTest] = useState<Test | null>(null)
  const [checkingActive, setCheckingActive] = useState(true)
  const [abandoning, setAbandoning] = useState(false)

  useEffect(() => {
    testApi.getActive()
      .then(({ data }) => setActiveTest(data.active && data.test ? data.test : null))
      .catch(() => setActiveTest(null))
      .finally(() => setCheckingActive(false))
  }, [])

  const toggleTopic = (t: string) =>
    setTopics((prev) => prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t])

  const startTest = async () => {
    if (topics.length === 0) { toast.error("Select at least one topic"); return }
    setLoading(true)
    try {
      const { data } = await testApi.start(topics)
      router.push(`/test?id=${data.id}`)
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to start test")
    } finally {
      setLoading(false)
    }
  }

  const abandonTest = async () => {
    if (!confirm("Abandon this test? This cannot be undone.")) return
    setAbandoning(true)
    try {
      await testApi.abandon()
      setActiveTest(null)
      toast.success("Test abandoned")
    } catch {
      toast.error("Failed to abandon test")
    } finally {
      setAbandoning(false)
    }
  }

  const displayName = user?.name?.trim() || user?.email?.split("@")[0] || "there"

  if (checkingActive) {
    return (
      <ProtectedLayout>
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      </ProtectedLayout>
    )
  }

  return (
    <ProtectedLayout>
      <div className="max-w-3xl mx-auto px-6 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">
            Welcome back, <span className="text-brand-500">{displayName}</span>
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1">Select topics and start a new coding assessment</p>
        </div>

        {/* Active test banner */}
        {activeTest && (
          <div className="card p-5 mb-6 border-yellow-500/30 bg-yellow-500/5">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-slate-800 dark:text-slate-200 font-medium text-sm">You have an unfinished test</p>
                <p className="text-slate-600 dark:text-slate-400 text-xs mt-0.5">
                  Topics: {activeTest.topics.map(t => t.replace("_", " ")).join(", ")}
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <button
                  onClick={() => router.push(`/test?id=${activeTest.id}`)}
                  className="btn-primary !px-3 !py-1.5 text-sm flex items-center gap-1.5"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                  Resume
                </button>
                <button
                  onClick={abandonTest}
                  disabled={abandoning}
                  className="btn-secondary !px-3 !py-1.5 text-sm flex items-center gap-1.5 text-red-400 hover:text-red-300"
                >
                  {abandoning ? <Spinner size="sm" /> : <Trash2 className="w-3.5 h-3.5" />}
                  Abandon
                </button>
              </div>
            </div>
          </div>
        )}

        <div className={cn("card p-6 space-y-6", activeTest && "opacity-50 pointer-events-none")}>
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
              Topics <span className="text-slate-500 font-normal">({topics.length} selected)</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {TOPICS.map((t) => (
                <button
                  key={t}
                  onClick={() => toggleTopic(t)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg border text-sm transition-all capitalize",
                    topics.includes(t)
                      ? "bg-brand-500/20 border-brand-500/50 text-brand-600 dark:text-brand-100"
                      : "bg-surface border-surface-border text-slate-600 dark:text-slate-400 hover:border-slate-500"
                  )}
                >
                  {t.replace("_", " ")}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-surface rounded-lg p-4 border border-surface-border text-sm text-slate-600 dark:text-slate-400 space-y-1">
            <p>• 1 question will be generated by AI of random difficulty</p>
            <p>• You have <span className="text-slate-800 dark:text-slate-200 font-medium">1 hour</span> to complete the test</p>
            <p>• AI will evaluate your code and provide detailed feedback</p>
          </div>

          <button
            onClick={startTest}
            disabled={loading || !!activeTest}
            className="btn-primary w-full flex items-center justify-center gap-2 py-3 text-base"
          >
            {loading ? (
              <><Spinner size="sm" /> Generating questions...</>
            ) : (
              <><Play className="w-5 h-5" /> Start Assessment</>
            )}
          </button>
        </div>
      </div>
    </ProtectedLayout>
  )
}
