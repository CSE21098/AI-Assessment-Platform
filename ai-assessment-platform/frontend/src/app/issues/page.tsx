"use client"
import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import toast from "react-hot-toast"
import { issueApi } from "@/lib/apiClient"
import { ProtectedLayout } from "@/components/layout/ProtectedLayout"
import { Badge } from "@/components/ui/Badge"
import { Spinner } from "@/components/ui/Spinner"
import type { Issue, IssueType } from "@/types"
import { AlertCircle, Plus, X } from "lucide-react"

// Issue categories — question-related vs general
const QUESTION_TYPES: { value: IssueType; label: string }[] = [
  { value: "incorrect_question",    label: "Incorrect Question" },
  { value: "wrong_expected_output", label: "Wrong Expected Output" },
  { value: "evaluation_error",      label: "Evaluation Error" },
  { value: "unclear_question",      label: "Unclear / Ambiguous Question" },
]

const GENERAL_TYPES: { value: IssueType; label: string }[] = [
  { value: "system_bug",       label: "System Bug" },
  { value: "feature_request",  label: "Feature Request" },
  { value: "other",            label: "Other" },
]

const ALL_TYPES = [...QUESTION_TYPES, ...GENERAL_TYPES]

const STATUS_VARIANT: Record<string, "default" | "success" | "error" | "warning" | "info"> = {
  open:      "warning",
  in_review: "info",
  resolved:  "success",
  rejected:  "error",
}

type Category = "question" | "general" | ""

export default function IssuesPage() {
  const searchParams = useSearchParams()
  const [issues, setIssues] = useState<Issue[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [category, setCategory] = useState<Category>("")
  const [form, setForm] = useState({
    question_id: "",
    issue_type: "" as IssueType | "",
    description: "",
  })

  const fetchIssues = () => {
    issueApi.myIssues()
      .then(({ data }) => setIssues(data))
      .catch(() => toast.error("Failed to load issues"))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchIssues() }, [])

  // Pre-fill from URL param e.g. /issues?question_id=...
  useEffect(() => {
    const qid = searchParams.get("question_id")
    if (qid) {
      setForm((f) => ({ ...f, question_id: qid, issue_type: "incorrect_question" }))
      setCategory("question")
      setShowForm(true)
    }
  }, [searchParams])

  const isQuestionCategory = category === "question"
  const availableTypes = isQuestionCategory ? QUESTION_TYPES : GENERAL_TYPES

  const handleCategoryChange = (cat: Category) => {
    setCategory(cat)
    setForm((f) => ({ ...f, issue_type: "" }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.issue_type) { toast.error("Select an issue type"); return }
    setSubmitting(true)
    try {
      await issueApi.create(
        isQuestionCategory ? form.question_id || null : null,
        form.issue_type as IssueType,
        form.description,
      )
      toast.success("Issue submitted successfully")
      setShowForm(false)
      setCategory("")
      setForm({ question_id: "", issue_type: "", description: "" })
      fetchIssues()
    } catch (err: any) {
      const detail = err.response?.data?.detail
      toast.error(Array.isArray(detail) ? detail[0]?.msg : detail || "Failed to submit issue")
    } finally {
      setSubmitting(false)
    }
  }

  const closeForm = () => {
    setShowForm(false)
    setCategory("")
    setForm({ question_id: "", issue_type: "", description: "" })
  }

  return (
    <ProtectedLayout>
      <div className="max-w-3xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">My Issues</h1>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-1">Report problems or share feedback</p>
          </div>
          <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" /> Raise Issue
          </button>
        </div>

        {/* Issue form modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="card p-6 w-full max-w-md">
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-semibold text-slate-800 dark:text-slate-100">Raise an Issue</h2>
                <button onClick={closeForm} className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Step 1: Category */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Category</label>
                  <select
                    className="input"
                    value={category}
                    onChange={(e) => handleCategoryChange(e.target.value as Category)}
                    required
                  >
                    <option value="" disabled>Select a category...</option>
                    <option value="question">Question / Evaluation Issue</option>
                    <option value="general">General / System Issue</option>
                  </select>
                </div>

                {/* Step 2: Issue type (shown after category selected) */}
                {category && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Issue Type</label>
                    <select
                      className="input"
                      value={form.issue_type}
                      onChange={(e) => setForm({ ...form, issue_type: e.target.value as IssueType })}
                      required
                    >
                      <option value="" disabled>Select issue type...</option>
                      {availableTypes.map((t) => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Step 3: Question ID (only for question category) */}
                {isQuestionCategory && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Question ID
                      <span className="text-slate-500 font-normal ml-1">(copy from the test page)</span>
                    </label>
                    <input
                      className="input font-mono text-sm"
                      placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                      value={form.question_id}
                      onChange={(e) => setForm({ ...form, question_id: e.target.value })}
                      required
                    />
                  </div>
                )}

                {/* Step 4: Description */}
                {category && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Description</label>
                    <textarea
                      className="input min-h-[100px] resize-none"
                      placeholder="Describe the issue in detail (min 10 characters)"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      required
                    />
                  </div>
                )}

                <div className="flex gap-3 pt-1">
                  <button type="button" onClick={closeForm} className="btn-secondary flex-1">Cancel</button>
                  <button
                    type="submit"
                    disabled={submitting || !category || !form.issue_type}
                    className="btn-primary flex-1 flex items-center justify-center gap-2"
                  >
                    {submitting ? <Spinner size="sm" /> : "Submit Issue"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Issues list */}
        {loading ? (
          <div className="flex justify-center py-16"><Spinner size="lg" /></div>
        ) : issues.length === 0 ? (
          <div className="card p-12 text-center">
            <AlertCircle className="w-10 h-10 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-400">No issues raised yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {issues.map((issue) => (
              <div key={issue.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <Badge variant={STATUS_VARIANT[issue.status] ?? "default"}>
                        {issue.status.replace("_", " ")}
                      </Badge>
                      <span className="text-xs text-slate-600 dark:text-slate-500">
                        {ALL_TYPES.find((t) => t.value === issue.issue_type)?.label ?? issue.issue_type}
                      </span>
                      {issue.question_id && (
                        <span className="text-xs font-mono text-slate-500 dark:text-slate-600 truncate max-w-[160px]">
                          {issue.question_id}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{issue.description}</p>
                    {issue.admin_comment && (
                      <div className="mt-2 bg-surface rounded p-2 border border-surface-border">
                        <p className="text-xs text-slate-500 mb-0.5">Admin response:</p>
                        <p className="text-sm text-slate-700 dark:text-slate-300">{issue.admin_comment}</p>
                      </div>
                    )}
                  </div>
                  <span className="text-xs text-slate-500 shrink-0">
                    {new Date(issue.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </ProtectedLayout>
  )
}
