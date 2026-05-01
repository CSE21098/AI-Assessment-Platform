"use client"
import { useRouter, usePathname } from "next/navigation"
import { useAuth } from "@/hooks/useAuth"
import { useState, useRef, useEffect } from "react"
import { Code2, LayoutDashboard, Shield, AlertCircle, History, UserCircle2, LogOut, Pencil, Sun, Moon } from "lucide-react"
import { cn } from "@/lib/utils"
import Link from "next/link"
import { EditProfileModal } from "./EditProfileModal"
import { useTheme } from "@/hooks/useTheme"

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/history",   label: "History",   icon: History },
  { href: "/issues",    label: "My Issues",  icon: AlertCircle },
]

const adminItems = [
  { href: "/admin", label: "Admin Panel", icon: Shield },
]

export function Navbar() {
  const { user, logout } = useAuth()
  const pathname = usePathname()
  const router = useRouter()
  const { dark, toggle: toggleTheme } = useTheme()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [])

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  const displayName = user?.name?.trim() || user?.email?.split("@")[0] || "Account"

  return (
    <>
      <nav className="h-14 bg-surface-card border-b border-surface-border flex items-center px-6 gap-6 sticky top-0 z-50">
        <Link href="/dashboard" className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100 mr-4">
          <Code2 className="w-5 h-5 text-brand-500" />
          <span>AssessAI</span>
        </Link>

        <div className="flex items-center gap-1 flex-1">
          {navItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-colors",
                pathname === href
                  ? "bg-brand-500/20 text-brand-600 dark:text-brand-100"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-surface-border"
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
          {user?.role === "admin" && adminItems.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm transition-colors",
                pathname.startsWith(href)
                  ? "bg-brand-500/20 text-brand-600 dark:text-brand-100"
                  : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-surface-border"
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
        </div>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-surface-border transition-colors"
          title={dark ? "Switch to light mode" : "Switch to dark mode"}
        >
          {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Profile dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen((o) => !o)}
            className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-surface-border transition-colors"
          >
            <UserCircle2 className="w-6 h-6 text-brand-500" />
            <span className="text-sm text-slate-700 dark:text-slate-200 max-w-[140px] truncate">{displayName}</span>
          </button>

          {dropdownOpen && (
            <div className="absolute right-0 top-full mt-2 w-52 bg-surface-card border border-surface-border rounded-xl shadow-xl py-1 z-50">
              <div className="px-4 py-2.5 border-b border-surface-border">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-100 truncate">{displayName}</p>
                <p className="text-xs text-slate-500 dark:text-slate-500 truncate">{user?.email}</p>
              </div>
              <button
                onClick={() => { setDropdownOpen(false); setEditOpen(true) }}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-surface-border hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
              >
                <Pencil className="w-4 h-4" />
                Edit Profile
              </button>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-red-400 hover:bg-surface-border hover:text-red-300 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          )}
        </div>
      </nav>

      {editOpen && <EditProfileModal onClose={() => setEditOpen(false)} />}
    </>
  )
}
