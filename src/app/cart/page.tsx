'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import CartDrawer from '@/components/CartDrawer'
import { Loader2 } from 'lucide-react'

export default function CartPage() {
  const { user, loading } = useAuth()
  const router = useRouter()
  const { showToast } = useToast()

  useEffect(() => {
    if (!loading && !user) {
      showToast('로그인이 필요한 서비스입니다.', 'info')
      router.replace('/')
    }
  }, [user, loading, router, showToast])

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-[#0e0e11] flex flex-col items-center justify-center text-zinc-400">
        <Loader2 className="w-8 h-8 animate-spin text-zinc-500 mb-3" />
        <p className="text-sm">인증 상태를 확인하고 있습니다...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0e0e11] text-zinc-100 flex items-center justify-center p-4">
      <CartDrawer isOpen={true} onClose={() => router.push('/')} />
    </div>
  )
}
