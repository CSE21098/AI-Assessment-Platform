export interface User {
  id: string
  email: string
  name: string | null
  role: "admin" | "user"
  created_at: string
}

export interface TokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
}

export interface Example {
  input: string
  output: string
  explanation: string
}

export interface Question {
  id: string
  title: string
  difficulty: string
  description: string
  constraints: string[]
  examples: Example[]
  expected_complexity: { time: string; space: string }
  tags: string[]
  order_index: number
}

export interface Test {
  id: string
  status: "active" | "completed" | "expired"
  difficulty: string
  topics: string[]
  start_time: string
  questions: Question[]
}

export interface TestCaseResult {
  input: string
  expected: string
  actual: string
  passed: boolean
  status: string
  execution_time_ms: number
  error?: string | null
}

export interface RunResult {
  passed: number
  failed: number
  total: number
  results: TestCaseResult[]
}

export interface SubmitResult extends RunResult {
  submission_id: string
  score: number
  report_id: string
}

export interface AIFeedback {
  summary: string
  mistakes: { type: string; description: string; line_hint: string }[]
  suggested_fixes: { description: string; code_snippet: string }[]
  corrected_solution: string
  complexity_analysis: {
    submitted_time: string
    submitted_space: string
    optimal_time: string
    optimal_space: string
    is_optimal: boolean
  }
  optimal_approach: string
  improvement_tips: string[]
}

export interface QualityFeedback {
  overall_score: number
  grade: string
  category_scores: Record<string, number>
  issues: { category: string; severity: string; description: string; suggestion: string }[]
  best_practices_feedback: string[]
  security_concerns: string[]
  unnecessary_computations: string[]
  positive_aspects: string[]
}

export interface Report {
  id: string
  submission_id: string
  question_id: string
  question_title: string
  language: string
  passed_cases: number
  failed_cases: number
  total_cases: number
  score: number
  test_results: TestCaseResult[]
  ai_feedback: AIFeedback
  code_quality_feedback: QualityFeedback
  suggested_solution: string
  created_at: string
}

export interface TestReport {
  test_id: string
  total_score: number
  reports: Report[]
}

export type IssueType =
  | "incorrect_question"
  | "wrong_expected_output"
  | "evaluation_error"
  | "unclear_question"
  | "system_bug"
  | "feature_request"
  | "other"

export interface Issue {
  id: string
  user_id: string
  question_id: string
  issue_type: IssueType
  description: string
  status: "open" | "in_review" | "resolved" | "rejected"
  admin_comment?: string
  created_at: string
}

export type Language = "python" | "cpp" | "java" | "javascript"

export interface HistoryEntry {
  test_id: string
  topics: string[]
  difficulty: string
  status: string
  score: number
  question_count: number
  submitted_count: number
  created_at: string
  end_time: string | null
}
