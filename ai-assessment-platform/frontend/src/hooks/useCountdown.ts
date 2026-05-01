"use client"
import { useEffect, useRef, useState } from "react"
import { formatTime } from "@/lib/utils"

export function useCountdown(durationSeconds: number, startTime: string | null, onExpire: () => void) {
  const getRemaining = () => {
    if (!startTime) return durationSeconds
    // Ensure UTC parsing — append 'Z' if no timezone info present
    const normalized = startTime.includes('Z') || startTime.includes('+') ? startTime : startTime.replace(' ', 'T') + 'Z'
    const elapsed = Math.floor((Date.now() - new Date(normalized).getTime()) / 1000)
    return Math.max(0, durationSeconds - elapsed)
  }

  const [remaining, setRemaining] = useState(getRemaining)
  const expireRef = useRef(onExpire)
  expireRef.current = onExpire

  useEffect(() => {
    if (remaining <= 0) { expireRef.current(); return }
    const id = setInterval(() => {
      const r = getRemaining()
      setRemaining(r)
      if (r <= 0) { clearInterval(id); expireRef.current() }
    }, 1000)
    return () => clearInterval(id)
  }, [startTime])

  const isWarning = remaining <= 300  // last 5 minutes
  const isCritical = remaining <= 60  // last 1 minute

  return { remaining, display: formatTime(remaining), isWarning, isCritical }
}
