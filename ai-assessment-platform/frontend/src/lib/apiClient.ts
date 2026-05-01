import api from "./api"
import Cookies from "js-cookie"
import type { User, TokenResponse, Test, RunResult, SubmitResult, TestReport, Issue, IssueType, HistoryEntry } from "@/types"

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (email: string, password: string, name?: string) =>
    api.post<User>("/auth/register", { email, password, name }),

  login: async (email: string, password: string) => {
    const { data } = await api.post<TokenResponse>("/auth/login", { email, password })
    Cookies.set("access_token", data.access_token, { expires: 1 })
    Cookies.set("refresh_token", data.refresh_token, { expires: 7 })
    return data
  },

  logout: () => {
    Cookies.remove("access_token")
    Cookies.remove("refresh_token")
  },

  me: () => api.get<User>("/auth/me"),
  updateProfile: (data: { name?: string; email?: string }) =>
    api.patch<User>("/auth/profile", data),
}

// ── Test ──────────────────────────────────────────────────────────────────────
export const testApi = {
  start: (topics: string[]) =>
    api.post<Test>("/test/start", { topics }),

  getActive: () => api.get<{ active: boolean; test?: Test }>("/test/active"),

  finish: (test_id: string) =>
    api.post("/test/finish", { test_id }),

  abandon: () => api.delete("/test/abandon"),

  run: (question_id: string, code: string, language: string) =>
    api.post<RunResult>("/test/run", { question_id, code, language }),

  submit: (question_id: string, code: string, language: string, is_final = false) =>
    api.post<SubmitResult>("/test/submit", { question_id, code, language, is_final }),
}

// ── Report ────────────────────────────────────────────────────────────────────
export const reportApi = {
  get: (test_id: string) => api.get<TestReport>(`/report/${test_id}`),
  history: () => api.get<HistoryEntry[]>("/report/history"),
}

// ── Issues ────────────────────────────────────────────────────────────────────
export const issueApi = {
  create: (question_id: string | null, issue_type: IssueType, description: string) =>
    api.post<Issue>("/issues/", { question_id, issue_type, description }),

  myIssues: () => api.get<Issue[]>("/issues/my"),

  adminAll: (skip = 0, limit = 50) =>
    api.get<Issue[]>("/issues/admin/all", { params: { skip, limit } }),

  update: (id: string, status: string, admin_comment?: string) =>
    api.patch(`/issues/admin/${id}`, { status, admin_comment }),
}

// ── Admin ─────────────────────────────────────────────────────────────────────
export const adminApi = {
  stats: () => api.get("/admin/stats"),
  users: (skip = 0, limit = 50) => api.get("/admin/users", { params: { skip, limit } }),
  submissions: (skip = 0, limit = 50) => api.get("/admin/submissions", { params: { skip, limit } }),
  reports: (skip = 0, limit = 50) => api.get("/report/admin/all", { params: { skip, limit } }),
  userSubmissions: (userId: string) => api.get(`/admin/users/${userId}/submissions`),
  userReports: (userId: string) => api.get(`/admin/users/${userId}/reports`),
  submissionDetail: (submissionId: string) => api.get(`/admin/submissions/${submissionId}`),
}
