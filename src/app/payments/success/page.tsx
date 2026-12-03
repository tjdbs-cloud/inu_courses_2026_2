'use client'

import React, { Suspense, useEffect, useState, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'
import { Loader2, AlertCircle, ShoppingCart, RefreshCw } from 'lucide-react'

function PaymentSuccessContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { refreshCart } = useCart()
  const { showToast } = useToast()

  const paymentKey = searchParams?.get('paymentKey')
  const orderId = searchParams?.get('orderId') // order_number
  const amount = searchParams?.get('amount')

  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // React StrictMode 등에서 중복 호출 방지
  const requestSentRef = useRef(false)

  useEffect(() => {
    if (!paymentKey || !orderId || !amount) {
      setErrorMessage('결제 승인에 필요한 파라미터가 누락되었습니다.')
      setLoading(false)
      return
    }

    if (requestSentRef.current) return
    requestSentRef.current = true

    async function processConfirm() {
      try {
        const response = await fetch('/api/payments/confirm', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            paymentKey,
            orderId,
            amount: Number(amount),
          }),
        })

        const data = await response.json()

        if (response.ok && data.ok) {
          // 결제 승인 완료: 장바구니 전역 상태 새로고침 (헤더 배지 비우기 및 카드 상태 복구)
          await refreshCart()
          showToast('결제가 성공적으로 승인되었습니다!', 'success')
          // 주문 완료 페이지로 replace 이동
          router.replace(`/orders/${data.orderId}?completed=1`)
        } else {
          setErrorMessage(data?.message || '결제 승인에 실패했습니다.')
          setLoading(false)
        }
      } catch (err: any) {
        console.error('Payment confirm fetch error:', err)
        setErrorMessage(err?.message || '결제 승인 처리 중 오류가 발생했습니다.')
        setLoading(false)
      }
    }

    processConfirm()
  }, [paymentKey, orderId, amount, refreshCart, router, showToast])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0e0e11] text-zinc-100 flex flex-col items-center justify-center p-4">
        <div className="flex flex-col items-center space-y-4 max-w-sm text-center">
          <div className="relative">
            <div className="w-16 h-16 rounded-full border-4 border-amber-500/20 border-t-amber-500 animate-spin" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-zinc-100">결제 승인 중...</h2>
            <p className="text-xs text-zinc-400">
              안전하게 결제를 승인하고 주문을 확정하고 있습니다. 잠시만 기다려 주세요.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0e0e11] text-zinc-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[#141417] border border-zinc-800 rounded-2xl p-6 sm:p-8 text-center space-y-5 shadow-2xl">
        <div className="w-14 h-14 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 mx-auto flex items-center justify-center">
          <AlertCircle size={28} />
        </div>

        <div className="space-y-1.5">
          <h2 className="text-lg font-bold text-zinc-100">결제 승인 실패</h2>
          <p className="text-xs text-rose-400 font-medium">
            {errorMessage || '결제 승인 처리 중 문제가 발생했습니다.'}
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-stretch gap-2.5">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="flex-1 py-3 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ShoppingCart size={14} />
            <span>장바구니로</span>
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="flex-1 py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 border border-amber-400/40 text-xs font-bold text-zinc-950 transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-amber-500/10"
          >
            <RefreshCw size={14} />
            <span>다시 결제하기</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0e0e11] text-zinc-100 flex flex-col items-center justify-center p-4">
          <Loader2 className="w-8 h-8 animate-spin text-amber-500 mb-3" />
          <p className="text-sm text-zinc-400">결제 승인 준비 중...</p>
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  )
}
