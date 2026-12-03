'use client'

import React, { Suspense, useEffect, useState, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import SidebarNav from '@/components/SidebarNav'
import SearchBar from '@/components/SearchBar'
import CartDrawer from '@/components/CartDrawer'
import UserProfilePopover from '@/components/UserProfilePopover'
import LoginModal from '@/components/LoginModal'
import { useAuth } from '@/context/AuthContext'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'
import { getOrderDetail, Order } from '@/lib/orders'
import { loadTossPayments } from '@tosspayments/tosspayments-sdk'
import {
  CreditCard,
  ShoppingCart,
  LogIn,
  Loader2,
  Receipt,
  BookOpen,
  ArrowLeft,
  AlertCircle,
  Coins,
  Award,
} from 'lucide-react'

function CheckoutContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const orderId = searchParams?.get('orderId')
  const { user, loading: authLoading } = useAuth()
  const { cartCount } = useCart()
  const { showToast } = useToast()

  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isProcessingPayment, setIsProcessingPayment] = useState(false)
  const [widgetsReady, setWidgetsReady] = useState(false)

  // Drawer 및 LoginModal 상태
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false)
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)

  // Toss widgets 인스턴스 보관
  const widgetsRef = useRef<any>(null)

  // 1. 비로그인 접근 차단
  useEffect(() => {
    if (!authLoading && !user) {
      showToast('로그인이 필요한 서비스입니다.', 'info')
      router.replace('/')
    }
  }, [user, authLoading, router, showToast])

  // 2. 주문 정보 로드 및 검증 (본인 주문 및 status === 'pending')
  useEffect(() => {
    if (!user || !orderId) return

    async function fetchCheckoutOrder() {
      setLoading(true)
      const res = await getOrderDetail(orderId!)
      if (!res.success || !res.data) {
        showToast('주문 정보를 찾을 수 없습니다.', 'error')
        router.replace('/orders')
        return
      }

      const orderData = res.data
      // 내 주문이 아니거나 pending 상태가 아닌 경우 /orders로 redirect
      if (orderData.user_id !== user!.id || orderData.status !== 'pending') {
        showToast('결제 대기 중인 주문이 아니거나 권한이 없습니다.', 'info')
        router.replace('/orders')
        return
      }

      setOrder(orderData)
      setLoading(false)
    }

    fetchCheckoutOrder()
  }, [user, orderId, router, showToast])

  // 3. 토스 결제위젯 초기화 및 렌더링
  useEffect(() => {
    if (loading || !order || !user || widgetsRef.current) return

    let isMounted = true
    let cleanupWidgets: { paymentMethodWidget?: any; agreementWidget?: any } = {}

    async function initTossWidgets() {
      const clientKey = process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY
      if (!clientKey) {
        console.error('NEXT_PUBLIC_TOSS_CLIENT_KEY가 설정되지 않았습니다.')
        setErrorMsg('결제 클라이언트 키 설정이 누락되었습니다.')
        return
      }

      // DOM 요소가 렌더링될 때까지 폴링 대기 (최대 2초)
      const start = Date.now()
      while (isMounted) {
        const pmEl = document.getElementById('payment-method')
        const agEl = document.getElementById('agreement')
        if (pmEl && agEl) break

        if (Date.now() - start > 2000) {
          console.warn('DOM elements #payment-method or #agreement not found after 2s.')
          return
        }
        await new Promise((resolve) => setTimeout(resolve, 50))
      }

      if (!isMounted) return

      try {
        const tossPayments = await loadTossPayments(clientKey)
        const widgets = tossPayments.widgets({
          customerKey: user!.id,
        })

        // 금액 설정 (DB의 orders.total_price 사용)
        await widgets.setAmount({
          currency: 'KRW',
          value: order!.total_price,
        })

        if (!isMounted) return

        // 결제수단 및 약관 위젯 렌더링
        const [paymentMethodWidget, agreementWidget] = await Promise.all([
          widgets.renderPaymentMethods({
            selector: '#payment-method',
            variantKey: 'DEFAULT',
          }),
          widgets.renderAgreement({
            selector: '#agreement',
            variantKey: 'AGREEMENT',
          }),
        ])

        if (isMounted) {
          widgetsRef.current = widgets
          cleanupWidgets = { paymentMethodWidget, agreementWidget }
          setWidgetsReady(true)
        } else {
          // 마운트 해제된 경우 즉시 파괴
          try {
            await paymentMethodWidget?.destroy?.()
            await agreementWidget?.destroy?.()
          } catch (e) {
            // ignore
          }
        }
      } catch (err: any) {
        console.error('Failed to initialize Toss widgets:', err)
        if (isMounted) {
          setErrorMsg(err?.message || '결제 위젯 로딩 중 오류가 발생했습니다.')
        }
      }
    }

    initTossWidgets()

    return () => {
      isMounted = false
      if (cleanupWidgets.paymentMethodWidget || cleanupWidgets.agreementWidget) {
        cleanupWidgets.paymentMethodWidget?.destroy?.().catch(() => {})
        cleanupWidgets.agreementWidget?.destroy?.().catch(() => {})
      }
      widgetsRef.current = null
      setWidgetsReady(false)
    }
  }, [loading, order, user])

  // 4. 결제하기 버튼 클릭
  const handleRequestPayment = async () => {
    if (!widgetsRef.current || !order || isProcessingPayment) return

    setIsProcessingPayment(true)

    try {
      // 대표 과목명 구성: 대표 과목명 외 N건
      const items = order.order_items || []
      const repName = items[0]?.교과목명 || '수강 신청 교과목'
      const orderName =
        order.total_count > 1 ? `${repName} 외 ${order.total_count - 1}건` : repName

      const origin = window.location.origin

      await widgetsRef.current.requestPayment({
        orderId: order.order_number,
        orderName,
        successUrl: `${origin}/payments/success`,
        failUrl: `${origin}/payments/fail`,
        customerEmail: user?.email || undefined,
        customerName: user?.user_metadata?.full_name || undefined,
      })
    } catch (err: any) {
      console.error('Payment request cancelled or failed:', err)
      // 결제창 닫기 등 사용자 취소의 경우
      if (err?.code !== 'USER_CANCEL') {
        showToast(err?.message || '결제 요청 중 오류가 발생했습니다.', 'error')
      }
      setIsProcessingPayment(false)
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-[#0e0e11] text-zinc-100 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500 mb-3" />
        <p className="text-sm text-zinc-400">주문 및 결제 정보를 준비하고 있습니다...</p>
      </div>
    )
  }

  if (errorMsg || !order) {
    return (
      <div className="min-h-screen bg-[#0e0e11] text-zinc-100 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#141417] border border-zinc-800 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 mx-auto flex items-center justify-center">
            <AlertCircle size={24} />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-zinc-200">결제를 진행할 수 없습니다</h2>
            <p className="text-xs text-zinc-400">{errorMsg || '주문 정보를 찾을 수 없습니다.'}</p>
          </div>
          <button
            type="button"
            onClick={() => router.push('/orders')}
            className="w-full py-2.5 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
          >
            주문내역으로 돌아가기
          </button>
        </div>
      </div>
    )
  }

  const items = order.order_items || []

  return (
    <div className="min-h-screen bg-[#0e0e11] text-zinc-100 flex p-4 gap-4">
      {/* 1. 좌측 사이드바 네비게이션 유지 */}
      <SidebarNav
        selectedCategory=""
        selectedArea=""
        onSelectCategory={(cat) => router.push(`/?category=${encodeURIComponent(cat)}`)}
        onResetSelection={() => router.push('/')}
      />

      {/* 2. 우측 메인 영역 */}
      <main className="flex-1 flex flex-col gap-6 min-w-0">
        {/* 상단 헤더 */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1">
            <SearchBar
              initialParams={{ query: '', searchField: 'name', category: '', area: '' }}
              onSearch={() => router.push('/')}
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => router.push('/orders')}
              className="flex items-center justify-center gap-2 px-3.5 py-3 bg-[#18181b] hover:bg-zinc-800 border border-zinc-800/80 hover:border-zinc-700 text-zinc-300 hover:text-white rounded-2xl text-xs font-semibold tracking-wide transition-all shadow-lg shrink-0 cursor-pointer active:scale-95 group"
            >
              <Receipt size={15} className="text-zinc-400 group-hover:text-zinc-200 transition-colors" />
              <span>주문내역</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCartDrawerOpen(true)}
              className="flex items-center justify-center gap-2 px-3.5 py-3 bg-[#18181b] hover:bg-zinc-800 border border-zinc-800/80 hover:border-zinc-700 text-zinc-300 hover:text-white rounded-2xl text-xs font-semibold tracking-wide transition-all shadow-lg shrink-0 cursor-pointer active:scale-95 group relative"
            >
              <ShoppingCart size={15} className="text-zinc-400 group-hover:text-zinc-200 transition-colors" />
              <span>장바구니</span>
              {user && cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-amber-500 text-zinc-950 text-[10px] font-extrabold flex items-center justify-center shadow-lg border-2 border-[#0e0e11] animate-in zoom-in-75 duration-150">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </button>

            {user ? (
              <UserProfilePopover />
            ) : (
              <button
                type="button"
                onClick={() => setIsLoginModalOpen(true)}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-[#18181b] hover:bg-zinc-800 border border-zinc-800/80 hover:border-zinc-700 text-zinc-300 hover:text-white rounded-2xl text-xs font-semibold tracking-wide transition-all shadow-lg shrink-0 cursor-pointer active:scale-95"
              >
                <LogIn size={15} className="text-zinc-400" />
                <span>로그인</span>
              </button>
            )}
          </div>
        </div>

        {/* 3. 체크아웃 본문 영역 */}
        <div className="max-w-3xl w-full mx-auto space-y-6 pb-12">
          {/* 뒤로가기 버튼 */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => router.push('/orders')}
              className="flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft size={16} />
              <span>주문내역으로 돌아가기</span>
            </button>
          </div>

          {/* 위쪽: 주문 정보 및 과목 목록 */}
          <div className="bg-[#141417] border border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-800/80">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Receipt size={16} className="text-amber-400" />
                  <span className="text-xs text-zinc-400">주문번호</span>
                  <span className="text-sm font-bold font-mono text-zinc-100 tracking-wider">
                    {order.order_number}
                  </span>
                </div>
                <p className="text-xs text-zinc-400">
                  신청 정보를 확인하신 후 하단에서 결제를 진행해 주세요.
                </p>
              </div>

              <span className="px-3 py-1 rounded-full text-xs font-bold border bg-amber-500/15 border-amber-500/30 text-amber-400 self-start sm:self-auto">
                결제 대기
              </span>
            </div>

            {/* 과목 목록 */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                <BookOpen size={14} className="text-zinc-500" />
                <span>주문 과목 ({items.length}개)</span>
              </h3>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="bg-zinc-900/80 border border-zinc-800/70 rounded-xl p-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        {item.이수구분 && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-zinc-800 text-zinc-300 border border-zinc-700/60">
                            {item.이수구분}
                          </span>
                        )}
                        <span className="font-bold text-zinc-100 truncate">
                          {item.교과목명}
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        {item.담당교수 || '교수 미지정'} · {item.학점}학점
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="font-bold text-zinc-200">
                        {(item.수강가격 ?? 0).toLocaleString()}원
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 총 학점 및 총 결제금액 요약 박스 */}
            <div className="bg-zinc-900/90 rounded-xl p-4 border border-zinc-800/80 grid grid-cols-2 gap-4">
              <div className="space-y-0.5">
                <span className="text-xs text-zinc-400">총 신청학점</span>
                <p className="text-lg font-bold text-zinc-200 flex items-center gap-1">
                  <Award size={16} className="text-amber-400" />
                  <span>{order.total_credits}학점</span>
                </p>
              </div>

              <div className="text-right space-y-0.5">
                <span className="text-xs text-zinc-400">총 결제금액</span>
                <p className="text-xl font-extrabold text-amber-400 flex items-center justify-end gap-1">
                  <Coins size={18} className="text-amber-400" />
                  <span>{order.total_price.toLocaleString()}원</span>
                </p>
              </div>
            </div>
          </div>

          {/* 아래쪽: 토스 결제위젯 영역 */}
          <div className="bg-[#141417] border border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-zinc-800/80">
              <CreditCard size={18} className="text-amber-400" />
              <h2 className="text-sm font-bold text-zinc-100">결제 수단 선택</h2>
            </div>

            {/* 위젯 컨테이너 (결제수단 UI와 약관 UI를 감싸는 카드) */}
            <div className="bg-white rounded-2xl p-2 sm:p-4 shadow-inner text-zinc-900">
              <div id="payment-method" className="w-full" />
              <div id="agreement" className="w-full" />
            </div>

            {/* 결제하기 액션 버튼 */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleRequestPayment}
                disabled={!widgetsReady || isProcessingPayment}
                className="w-full py-4 px-6 rounded-2xl bg-amber-500 hover:bg-amber-400 disabled:bg-zinc-800/80 border border-amber-400/40 disabled:border-zinc-800 text-zinc-950 disabled:text-zinc-500 text-base font-extrabold tracking-wide transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed shadow-xl shadow-amber-500/10 active:scale-98"
              >
                {isProcessingPayment ? (
                  <>
                    <Loader2 size={18} className="animate-spin text-zinc-950" />
                    <span>결제 처리 창으로 이동 중...</span>
                  </>
                ) : !widgetsReady ? (
                  <>
                    <Loader2 size={18} className="animate-spin text-zinc-500" />
                    <span>결제 모듈 준비 중...</span>
                  </>
                ) : (
                  <span>₩{order.total_price.toLocaleString()} 결제하기</span>
                )}
              </button>
            </div>
          </div>
        </div>
      </main>

      <CartDrawer isOpen={isCartDrawerOpen} onClose={() => setIsCartDrawerOpen(false)} />
      <LoginModal isOpen={isLoginModalOpen} onClose={() => setIsLoginModalOpen(false)} />
    </div>
  )
}

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0e0e11] text-zinc-100 flex flex-col items-center justify-center p-4">
          <Loader2 className="w-8 h-8 animate-spin text-amber-500 mb-3" />
          <p className="text-sm text-zinc-400">결제 페이지를 불러오는 중입니다...</p>
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  )
}
