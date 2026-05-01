"use client"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import toast from "react-hot-toast"
import { adminApi, issueApi } from "@/lib/apiClient"
import { ProtectedLayout } from "@/components/layout/ProtectedLayout"
import { Badge } from "@/components/ui/Badge"
import { Spinner } from "@/components/ui/Spinner"
import { cn, getScoreColor } from "@/lib/utils"
import {
  Users, FileText, AlertCircle, BarChart3, CheckCircle2, X,
  ChevronRight, Code2, ChevronDown, ChevronUp, Trophy, ClipboardList,
} from "lucide-react"

type Tab = "overview" | "users" | "submissions" | "issues"

const STATUS_VARIANT: Record<string, "default" | "success" | "error" | "warning" | "info"> = {
  open: "warning", in_review: "info", resolved: "success", rejected: "error",
}

function shortId(id: string) {
  return "SUB-" + id.replace(/-/g, "").slice(0, 6).toUpperCase()
}

// ── User Profile Drawer ───────────────────────────────────────────────────────
function UserProfileDrawer({ userId, onClose }: { userId: string; onClose: () => void }) {
  const router = useRouter()
  const [profileTab, setProfileTab] = useState<"submissions" | "reports">("submissions")
  const [data, setData] = useState<any>(null)
  const [reports, setReports] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedReport, setExpandedReport] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    Promise.all([
      adminApi.userSubmissions(userId),
      adminApi.userReports(userId),
    ]).then(([subRes, repRes]) => {
      setData(subRes.data)
      setReports(repRes.data)
    }).catch(() => toast.error("Failed to load user profile"))
      .finally(() => setLoading(false))
  }, [userId])

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div className="flex-1 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Drawer */}
      <div className="w-full max-w-2xl bg-surface-card border-l border-surface-border flex flex-col h-full overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-surface-border shrink-0">
          <div>
            <p className="text-xs text-slate-500 mb-0.5">User Profile</p>
            <h2 className="font-semibold text-slate-800 dark:text-slate-100 text-sm truncate">
              {data?.user?.email ?? "Loading..."}
            </h2>
          </div>
          <button onClick={onClose} className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <Spinner size="lg" />
          </div>
        ) : (
          <>
            {/* Tests summary strip */}
            {data?.tests?.length > 0 && (
              <div className="px-5 py-3 border-b border-surface-border shrink-0 flex gap-3 overflow-x-auto">
                {data.tests.map((t: any) => (
                  <div key={t.id} className="shrink-0 bg-surface rounded-lg border border-surface-border px-3 py-2 text-xs">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Badge variant={t.status === "completed" ? "success" : "warning"} >{t.status}</Badge>
                      <span className="text-slate-600 dark:text-slate-400 capitalize">{t.difficulty}</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-500">{t.topics?.join(", ")}</p>
                    <p className="text-slate-500 dark:text-slate-600 mt-0.5">{new Date(t.created_at).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Sub-tabs */}
            <div className="flex gap-1 px-5 py-3 border-b border-surface-border shrink-0">
              {([
                { key: "submissions", label: "Submitted Code", icon: Code2 },
                { key: "reports",     label: "AI Reports",     icon: Trophy },
              ] as const).map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  onClick={() => setProfileTab(key)}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
                    profileTab === key
                      ? "bg-brand-500/20 text-brand-600 dark:text-brand-100"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />{label}
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">

              {/* Submissions tab */}
              {profileTab === "submissions" && (
                data?.submissions?.length === 0 ? (
                  <div className="text-center py-12 text-slate-500">No final submissions yet</div>
                ) : (
                  data?.submissions?.map((s: any) => (
                    <div key={s.id} className="card overflow-hidden">
                      <button
                        className="w-full flex items-center justify-between px-4 py-3 hover:bg-surface-border/20 transition-colors"
                        onClick={() => { onClose(); router.push(`/admin/submission/${s.id}`) }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Badge variant="info">{s.language}</Badge>
                          <span className="text-sm text-slate-800 dark:text-slate-200 truncate font-medium">{s.question_title}</span>
                          <span className="font-mono text-xs text-slate-500 shrink-0">{shortId(s.id)}</span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className={cn("text-sm font-semibold", getScoreColor(s.score))}>
                            {s.score.toFixed(0)}%
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-500">{s.passed_cases}/{s.total_cases} passed</span>
                          <ChevronRight className="w-4 h-4 text-slate-400 dark:text-slate-400" />
                        </div>
                      </button>
                    </div>
                  ))
                )
              )}

              {/* Reports tab */}
              {profileTab === "reports" && (
                reports.length === 0 ? (
                  <div className="text-center py-12 text-slate-500">No reports available yet</div>
                ) : (
                  reports.map((r: any) => (
                    <div key={r.id} className="card overflow-hidden">
                      {/* Report header */}
                      <button
                        className="w-full flex items-center justify-between px-4 py-3 hover:bg-surface-border/20 transition-colors"
                        onClick={() => setExpandedReport(expandedReport === r.id ? null : r.id)}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Badge variant="info">{r.language}</Badge>
                          <span className="text-sm text-slate-800 dark:text-slate-200 truncate font-medium">{r.question_title}</span>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className={cn("text-sm font-semibold", getScoreColor(r.score))}>
                            {r.score.toFixed(0)}%
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-500">{r.passed_cases}/{r.total_cases} passed</span>
                          {expandedReport === r.id
                            ? <ChevronUp className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                            : <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400" />}
                        </div>
                      </button>

                      {expandedReport === r.id && (
                        <div className="border-t border-surface-border p-4 space-y-4">
                          {/* Submitted code */}
                          <div>
                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Submitted Code</p>
                            <pre className="bg-[#1e1e1e] rounded-lg p-3 text-xs font-mono text-slate-300 overflow-x-auto max-h-64 overflow-y-auto border border-surface-border">
                              {r.code}
                            </pre>
                          </div>

                          {/* AI summary */}
                          {r.ai_feedback?.summary && (
                            <div>
                              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">AI Summary</p>
                              <p className="text-sm text-slate-300 bg-surface rounded-lg p-3 border border-surface-border leading-relaxed">
                                {r.ai_feedback.summary}
                              </p>
                            </div>
                          )}

                          {/* Complexity */}
                          {r.ai_feedback?.complexity_analysis && (
                            <div>
                              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Complexity</p>
                              <div className="grid grid-cols-2 gap-2 text-xs">
                                {[
                                  ["Submitted Time",  r.ai_feedback.complexity_analysis.submitted_time],
                                  ["Submitted Space", r.ai_feedback.complexity_analysis.submitted_space],
                                  ["Optimal Time",    r.ai_feedback.complexity_analysis.optimal_time],
                                  ["Optimal Space",   r.ai_feedback.complexity_analysis.optimal_space],
                                ].map(([label, val]) => (
                                  <div key={label} className="bg-surface rounded p-2 border border-surface-border">
                                    <p className="text-slate-500 mb-0.5">{label}</p>
                                    <p className="font-mono font-semibold text-slate-200">{val}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Code quality */}
                          {r.code_quality_feedback?.overall_score != null && (
                            <div>
                              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                                Code Quality — Grade {r.code_quality_feedback.grade}
                              </p>
                              <div className="grid grid-cols-3 gap-2">
                                {Object.entries(r.code_quality_feedback.category_scores ?? {}).map(([cat, score]: any) => (
                                  <div key={cat} className="bg-surface rounded p-2 border border-surface-border text-center">
                                    <p className={cn("text-base font-bold", score >= 7 ? "text-emerald-400" : score >= 5 ? "text-yellow-400" : "text-red-400")}>
                                      {score}
                                    </p>
                                    <p className="text-xs text-slate-500 capitalize mt-0.5">{cat.replace(/_/g, " ")}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Suggested solution */}
                          {r.suggested_solution && (
                            <div>
                              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Suggested Solution</p>
                              <pre className="bg-[#1e1e1e] rounded-lg p-3 text-xs font-mono text-slate-300 overflow-x-auto max-h-64 overflow-y-auto border border-surface-border">
                                {r.suggested_solution}
                              </pre>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

// ── Main Admin Page ───────────────────────────────────────────────────────────
export default function AdminPage() {
  const [tab, setTab] = useState<Tab>("overview")
  const router = useRouter()
  const [stats, setStats] = useState<any>(null)
  const [users, setUsers] = useState<any[]>([])
  const [submissions, setSubmissions] = useState<any[]>([])
  const [issues, setIssues] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [resolving, setResolving] = useState<string | null>(null)
  const [commentMap, setCommentMap] = useState<Record<string, string>>({})
  const [profileUserId, setProfileUserId] = useState<string | null>(null)

  useEffect(() => {
    adminApi.stats().then(({ data }) => setStats(data)).catch(() => {})
  }, [])

  useEffect(() => {
    setLoading(true)
    const fetchers: Record<Tab, () => Promise<void>> = {
      overview:    async () => {},
      users:       async () => { const { data } = await adminApi.users();       setUsers(data) },
      submissions: async () => { const { data } = await adminApi.submissions(); setSubmissions(data) },
      issues:      async () => { const { data } = await issueApi.adminAll();    setIssues(data) },
    }
    fetchers[tab]().catch(() => toast.error("Failed to load data")).finally(() => setLoading(false))
  }, [tab])

  const resolveIssue = async (id: string, status: string) => {
    setResolving(id)
    try {
      await issueApi.update(id, status, commentMap[id])
      setIssues((prev) => prev.map((i) => i.id === id ? { ...i, status, admin_comment: commentMap[id] } : i))
      toast.success("Issue updated")
    } catch {
      toast.error("Failed to update issue")
    } finally {
      setResolving(null)
    }
  }

  const TABS: { key: Tab; label: string; icon: React.ElementType }[] = [
    { key: "overview",    label: "Overview",    icon: BarChart3 },
    { key: "users",       label: "Users",       icon: Users },
    { key: "submissions", label: "Submissions", icon: FileText },
    { key: "issues",      label: "Issues",      icon: AlertCircle },
  ]

  return (
    <ProtectedLayout adminOnly>
      <div className="max-w-6xl mx-auto px-6 py-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Admin Dashboard</h1>
          <p className="text-slate-600 dark:text-slate-400 text-sm mt-1">Platform management and oversight</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-surface-card border border-surface-border rounded-xl p-1 w-fit">
          {TABS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                "flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors",
                tab === key ? "bg-brand-500/20 text-brand-600 dark:text-brand-100" : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              )}
            >
              <Icon className="w-4 h-4" />{label}
            </button>
          ))}
        </div>

        {/* Overview */}
        {tab === "overview" && stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Total Users",      value: stats.total_users,      color: "text-blue-400" },
              { label: "Total Tests",       value: stats.total_tests,       color: "text-purple-400" },
              { label: "Total Submissions", value: stats.total_submissions, color: "text-emerald-400" },
              { label: "Open Issues",       value: stats.open_issues,       color: "text-yellow-400" },
            ].map(({ label, value, color }) => (
              <div key={label} className="card p-5">
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">{label}</p>
                <p className={cn("text-3xl font-bold", color)}>{value ?? "—"}</p>
              </div>
            ))}
            <div className="card p-5 col-span-2 md:col-span-4">
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">Average Score</p>
              <p className={cn("text-3xl font-bold", getScoreColor(stats.average_score))}>
                {stats.average_score?.toFixed(1)}%
              </p>
            </div>
          </div>
        )}

        {loading && tab !== "overview" && (
          <div className="flex justify-center py-16"><Spinner size="lg" /></div>
        )}

        {/* Users */}
        {tab === "users" && !loading && (
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-surface-border">
                  {["Email", "Role", "Status", "Joined", ""].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-surface-border/30 transition-colors">
                    <td className="px-4 py-3 text-slate-800 dark:text-slate-200">{u.email}</td>
                    <td className="px-4 py-3">
                      <Badge variant={u.role === "admin" ? "warning" : "default"}>{u.role}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={u.is_active ? "success" : "error"}>{u.is_active ? "Active" : "Disabled"}</Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{new Date(u.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => setProfileUserId(u.id)}
                        className="flex items-center gap-1 text-xs text-brand-600 dark:text-brand-500 hover:text-brand-700 dark:hover:text-brand-100 transition-colors"
                      >
                        View Profile <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Submissions */}
        {tab === "submissions" && !loading && (
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-surface-border">
                  {["ID", "Language", "Score", "Passed", "Final", "Date", ""].map((h) => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {submissions.map((s) => (
                  <tr
                    key={s.id}
                    className="hover:bg-surface-border/30 transition-colors cursor-pointer"
                    onClick={() => router.push(`/admin/submission/${s.id}`)}
                  >
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-400">{shortId(s.id)}</td>
                    <td className="px-4 py-3"><Badge variant="info">{s.language}</Badge></td>
                    <td className="px-4 py-3 font-semibold">
                      <span className={getScoreColor(s.score)}>{s.score.toFixed(0)}%</span>
                    </td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{s.passed_cases}/{s.total_cases}</td>
                    <td className="px-4 py-3">
                      {s.is_final
                        ? <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        : <X className="w-4 h-4 text-slate-500" />}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{new Date(s.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-1 text-xs text-brand-600 dark:text-brand-500">
                        View <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Issues */}
        {tab === "issues" && !loading && (
          <div className="space-y-3">
            {issues.length === 0 && (
              <div className="card p-12 text-center">
                <AlertCircle className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                <p className="text-slate-400">No issues found</p>
              </div>
            )}
            {issues.map((issue) => (
              <div key={issue.id} className="card p-4">
                <div className="flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <Badge variant={STATUS_VARIANT[issue.status] ?? "default"}>
                        {issue.status.replace("_", " ")}
                      </Badge>
                      <span className="text-xs text-slate-600 dark:text-slate-500">{issue.issue_type.replace(/_/g, " ")}</span>
                      <span className="text-xs text-slate-400 dark:text-slate-600">·</span>
                      <span className="text-xs text-slate-600 dark:text-slate-500">{new Date(issue.created_at).toLocaleDateString()}</span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300 mb-3">{issue.description}</p>

                    {issue.status === "open" || issue.status === "in_review" ? (
                      <div className="flex gap-2 items-end">
                        <div className="flex-1">
                          <input
                            className="input text-sm"
                            placeholder="Admin comment (optional)"
                            value={commentMap[issue.id] ?? ""}
                            onChange={(e) => setCommentMap((p) => ({ ...p, [issue.id]: e.target.value }))}
                          />
                        </div>
                        <button
                          onClick={() => resolveIssue(issue.id, "resolved")}
                          disabled={resolving === issue.id}
                          className="btn-primary text-sm !py-2 flex items-center gap-1.5 shrink-0"
                        >
                          {resolving === issue.id ? <Spinner size="sm" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                          Resolve
                        </button>
                        <button
                          onClick={() => resolveIssue(issue.id, "rejected")}
                          disabled={resolving === issue.id}
                          className="btn-danger text-sm !py-2 flex items-center gap-1.5 shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      </div>
                    ) : issue.admin_comment ? (
                      <div className="bg-surface rounded p-2 border border-surface-border">
                        <p className="text-xs text-slate-500 mb-0.5">Admin comment:</p>
                        <p className="text-sm text-slate-300">{issue.admin_comment}</p>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* User profile drawer */}
      {profileUserId && (
        <UserProfileDrawer
          userId={profileUserId}
          onClose={() => setProfileUserId(null)}
        />
      )}
    </ProtectedLayout>
  )
}
