"use client"
import dynamic from "next/dynamic"
import { Spinner } from "@/components/ui/Spinner"
import type { Language } from "@/types"

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full bg-[#1e1e1e]">
      <Spinner />
    </div>
  ),
})

const MONACO_LANG_MAP: Record<Language, string> = {
  python: "python",
  cpp: "cpp",
  java: "java",
  javascript: "javascript",
}

const DEFAULT_CODE: Record<Language, string> = {
  python: `def solution():\n    # Write your solution here\n    pass\n`,
  cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    // Write your solution here\n    return 0;\n}\n`,
  java: `import java.util.*;\n\npublic class Solution {\n    public static void main(String[] args) {\n        // Write your solution here\n    }\n}\n`,
  javascript: `// Write your solution here\nfunction solution() {\n\n}\n`,
}

interface CodeEditorProps {
  language: Language
  value: string
  onChange: (value: string) => void
  readOnly?: boolean
}

export function CodeEditor({ language, value, onChange, readOnly = false }: CodeEditorProps) {
  return (
    <MonacoEditor
      height="100%"
      language={MONACO_LANG_MAP[language]}
      value={value || DEFAULT_CODE[language]}
      theme="vs-dark"
      onChange={(v) => onChange(v ?? "")}
      options={{
        fontSize: 14,
        fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
        fontLigatures: true,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        lineNumbers: "on",
        renderLineHighlight: "line",
        tabSize: 4,
        wordWrap: "on",
        readOnly,
        padding: { top: 12, bottom: 12 },
        smoothScrolling: true,
        cursorBlinking: "smooth",
      }}
    />
  )
}

export { DEFAULT_CODE }
