'use client'

import React, { Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { AlertCircle, ShoppingCart, RefreshCw, XCircle } from 'lucide-react'

function PaymentFailContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const code = searchParams?.get('code')
  const message = searchParams?.get('message')

  // 사용자가 결제창을 닫은 경우(PAY_PROCESS_CANCELED)
  const isCanceledByUser = code === 'PAY_PROCESS_CANCELED'

  return (
    <div className="min-h-screen bg-[#0e0e11] text-zinc-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[#141417] border border-zinc-800 rounded-2xl p-6 sm:p-8 text-center space-y-5 shadow-2xl">
        <div
          className={`w-14 h-14 rounded-full mx-auto flex items-center justify-center border ${
            isCanceledByUser
              ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
              : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
          }`}
        >
          {isCanceledByUser ? <XCircle size={28} /> : <AlertCircle size={28} />}
        </div>

        <div className="space-y-2">
          <h2 className="text-lg font-bold text-zinc-100">
            {isCanceledByUser ? '결제를 취소했습니다' : '결제에 실패했습니다'}
          </h2>

          <div className="bg-zinc-900/80 rounded-xl p-3 border border-zinc-800/80 space-y-1 text-xs">
            {code && (
              <p className="text-zinc-500 font-mono text-[11px]">
                오류 코드: {code}
              </p>
            )}
            <p className="text-zinc-300">
              {isCanceledByUser
                ? '결제 진행 중 사용자에 의해 결제창이 닫혔습니다.'
                : message || '결제 진행 중 알 수 없는 오류가 발생했습니다.'}
            </p>
          </div>

          <p className="text-[11px] text-zinc-500">
            * 장바구니에 담긴 교과목은 그대로 유지되어 있습니다.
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

export default function PaymentFailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0e0e11] text-zinc-100 flex flex-col items-center justify-center p-4">
          <p className="text-sm text-zinc-400">결제 정보 확인 중...</p>
        </div>
      }
    >
      <PaymentFailContent />
    </Suspense>
  )
}
