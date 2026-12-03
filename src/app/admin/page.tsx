'use client'

import React, { Suspense, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import AdminDashboardClient from './AdminDashboardClient'
import { Loader2 } from 'lucide-react'

function AdminPageContent() {
  const router = useRouter()
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    async function checkAuth() {
      try {
        const res = await fetch('/api/admin/stats')
        if (res.status === 401) {
          router.replace('/')
          return
        }
      } catch {
        router.replace('/')
        return
      } finally {
        setChecking(false)
      }
    }

    checkAuth()
  }, [router])

  if (checking) {
    return (
      <div className="h-full min-h-[400px] flex flex-col items-center justify-center p-8">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500 mb-3" />
        <p className="text-sm text-zinc-400">관리자 인증 상태를 확인하고 있습니다...</p>
      </div>
    )
  }

  return <AdminDashboardClient />
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="h-full min-h-[400px] flex flex-col items-center justify-center p-8">
          <Loader2 className="w-8 h-8 animate-spin text-amber-500 mb-3" />
          <p className="text-sm text-zinc-400">관리자 화면을 준비하고 있습니다...</p>
        </div>
      }
    >
      <AdminPageContent />
    </Suspense>
  )
}
