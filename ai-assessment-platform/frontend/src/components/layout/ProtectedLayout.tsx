"use client"
import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/hooks/useAuth"
import { Navbar } from "@/components/layout/Navbar"
import { PageLoader } from "@/components/ui/Spinner"

export function ProtectedLayout({ children, adminOnly = false }: {
  children: React.ReactNode
  adminOnly?: boolean
}) {
  const { user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading) {
      if (!user) router.replace("/login")
      else if (adminOnly && user.role !== "admin") router.replace("/dashboard")
    }
  }, [user, loading, adminOnly, router])

  if (loading || !user) return <PageLoader />
  if (adminOnly && user.role !== "admin") return <PageLoader />

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">{children}</main>
    </div>
  )
}
