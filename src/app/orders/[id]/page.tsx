'use client'

import React, { Suspense, useEffect, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'
import { getOrderDetail, cancelOrder, Order, OrderItem } from '@/lib/orders'
import { CART_LIMITS } from '@/constants/cart'
import { checkScheduleConflict } from '@/lib/utils/schedule'
import { Course } from '@/types/course'
import {
  CheckCircle2,
  Calendar,
  BookOpen,
  User,
  Clock,
  ArrowLeft,
  Loader2,
  AlertCircle,
  Receipt,
  Award,
  Coins,
  Ban,
  ShoppingCart,
  X,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react'

interface ReAddResultModalData {
  addedCount: number
  addedCourses: string[]
  skippedCourses: {
    name: string
    reason: string
  }[]
}

function OrderDetailContent() {
  const params = useParams()
  const searchParams = useSearchParams()
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const { cartItems, addToCart, isInCart, totalCredits, refreshCart } = useCart()
  const { showToast } = useToast()

  const orderId = params?.id as string
  const isCompletedJustNow = searchParams?.get('completed') === '1'

  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // 주문 취소 모달 & 상태
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)

  // 장바구니 다시 담기 처리 상태 & 결과 모달
  const [isReAdding, setIsReAdding] = useState(false)
  const [reAddResult, setReAddResult] = useState<ReAddResultModalData | null>(null)

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/')
      return
    }

    if (user && orderId) {
      fetchOrder()
    }
  }, [user, authLoading, orderId])

  const fetchOrder = async () => {
    setLoading(true)
    setErrorMsg(null)
    const res = await getOrderDetail(orderId)
    if (res.success && res.data) {
      setOrder(res.data)
    } else {
      setErrorMsg(res.message || '주문 정보를 불러오지 못했습니다.')
    }
    setLoading(false)
  }

  // 주문 취소 실행 핸들러 (확인 팝업에서 실행)
  const handleConfirmCancel = async () => {
    if (!order) return
    if (order.status === 'cancelled') {
      showToast('이미 취소된 주문입니다.', 'info')
      setIsCancelModalOpen(false)
      return
    }

    setIsCancelling(true)
    try {
      const res = await cancelOrder(order.id)
      if (res.success) {
        showToast('결제가 정상적으로 취소되었습니다.', 'success')
        setIsCancelModalOpen(false)
        // 화면 상태 갱신
        await fetchOrder()
      } else {
        showToast(res.message || '결제 취소에 실패했습니다.', 'error')
      }
    } catch (err: any) {
      showToast(err?.message || '결제 취소 중 오류가 발생했습니다.', 'error')
    } finally {
      setIsCancelling(false)
    }
  }

  // 취소된 주문의 과목들을 장바구니에 다시 담기
  const handleReAddToCart = async () => {
    if (!order || !order.order_items || order.order_items.length === 0) return

    setIsReAdding(true)

    let currentCredits = totalCredits
    // 현재 장바구니에 있는 과목 목록을 기준으로 점진적 충돌 검사
    const currentCartCourses: Course[] = cartItems.map((item) => item.course)

    const addedList: string[] = []
    const skippedList: { name: string; reason: string }[] = []

    for (const item of order.order_items) {
      const courseId = item.course_id
      const courseName = item.교과목명
      const courseCredit = item.학점 || 0

      // OrderItem -> Course 변환
      const courseObj: Course = {
        순번: courseId,
        학수번호: item.학수번호 || '',
        교과목명: courseName,
        담당교수: item.담당교수 || '',
        '시간표(시간)': item.시간표 || '',
        '시간표(교시)': item.시간표 || '',
        이수구분: item.이수구분 || '',
        이수영역: item.이수영역 || '',
        학점: courseCredit,
        수강가격: item.수강가격 ?? 0,
        정원: 0,
        성적평가: '',
      }

      // 1. 이미 장바구니에 담긴 과목인지 검사
      const isAlreadyInCart =
        isInCart(courseId) ||
        currentCartCourses.some((c) => Number(c.순번) === Number(courseId))

      if (isAlreadyInCart) {
        skippedList.push({
          name: courseName,
          reason: '이미 장바구니에 담겨 있습니다.',
        })
        continue
      }

      // 2. 최대 학점 초과 검사
      if (currentCredits + courseCredit > CART_LIMITS.MAX_CREDITS) {
        skippedList.push({
          name: courseName,
          reason: `최대 신청 가능 학점(${CART_LIMITS.MAX_CREDITS}학점)을 초과합니다.`,
        })
        continue
      }

      // 3. 시간표 중복 검사
      const conflict = checkScheduleConflict(courseObj, currentCartCourses)
      if (conflict) {
        skippedList.push({
          name: courseName,
          reason: `'${conflict.교과목명}' 과목과 수업 시간이 겹칩니다.`,
        })
        continue
      }

      // 4. CartContext의 addToCart 호출
      const addRes = await addToCart(courseObj)
      if (addRes.success) {
        addedList.push(courseName)
        currentCredits += courseCredit
        currentCartCourses.push(courseObj)
      } else {
        skippedList.push({
          name: courseName,
          reason: addRes.message || '담기에 실패했습니다.',
        })
      }
    }

    await refreshCart()
    setIsReAdding(false)

    // 결과 팝업 표시
    setReAddResult({
      addedCount: addedList.length,
      addedCourses: addedList,
      skippedCourses: skippedList,
    })

    if (addedList.length > 0) {
      showToast(`${addedList.length}개 과목이 장바구니에 담겼습니다.`, 'success')
    } else {
      showToast('규칙에 의해 장바구니에 담긴 과목이 없습니다.', 'info')
    }
  }

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-[#0e0e11] text-zinc-100 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500 mb-3" />
        <p className="text-sm text-zinc-400">주문 내역을 불러오는 중입니다...</p>
      </div>
    )
  }

  // 다른 사용자의 주문 id이거나 없는 id인 경우
  if (errorMsg || !order) {
    return (
      <div className="min-h-screen bg-[#0e0e11] text-zinc-100 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#141417] border border-zinc-800 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
          <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 mx-auto flex items-center justify-center">
            <AlertCircle size={24} />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-zinc-200">주문을 찾을 수 없습니다</h2>
            <p className="text-xs text-zinc-400">
              존재하지 않거나 접근 권한이 없는 주문 정보입니다.
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push('/orders')}
            className="w-full py-2.5 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 hover:text-white transition-colors cursor-pointer"
          >
            주문내역으로
          </button>
        </div>
      </div>
    )
  }

  const isCancelled = order.status === 'cancelled'
  const items = order.order_items || []

  // 취소 가능 기간(7일) 검사
  const createdTime = new Date(order.created_at).getTime()
  const nowTime = Date.now()
  const cancelLimitTime = createdTime + CART_LIMITS.ORDER_CANCEL_AVAILABLE_DAYS * 24 * 60 * 60 * 1000
  const isPeriodExpired = nowTime > cancelLimitTime

  const formattedCreatedDate = new Date(order.created_at).toLocaleString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })

  const formattedCancelledDate = order.cancelled_at
    ? new Date(order.cancelled_at).toLocaleString('ko-KR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

  return (
    <div className="min-h-screen bg-[#0e0e11] text-zinc-100 p-4 sm:p-6 md:p-8 flex justify-center">
      <div className="w-full max-w-3xl space-y-6">
        {/* 상단 네비게이션 헤더 */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.push('/orders')}
            className="flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft size={16} />
            <span>주문내역 목록으로</span>
          </button>
        </div>

        {/* 1. URL에 completed=1이 있으면 상단에 '주문이 완료되었습니다' 안내 배너 표시 */}
        {isCompletedJustNow && !isCancelled && (
          <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-amber-500/10 via-zinc-900/80 to-[#141417] border border-amber-500/30 shadow-2xl flex items-start sm:items-center gap-4 animate-in fade-in duration-300">
            <div className="p-3.5 rounded-2xl bg-amber-500/20 border border-amber-500/30 text-amber-400 shrink-0">
              <CheckCircle2 size={30} />
            </div>
            <div className="space-y-1.5 flex-1 min-w-0">
              <h1 className="text-base sm:text-lg font-extrabold text-zinc-100 tracking-tight">
                주문이 완료되었습니다
              </h1>
              <p className="text-xs sm:text-sm text-zinc-400">
                수강 신청 내역이 데이터베이스에 안전하게 등록되었습니다.
              </p>

              {/* 결제수단 및 결제일시 배너 정보 추가 */}
              <div className="pt-1 flex items-center gap-3 text-xs text-zinc-400 flex-wrap">
                {order.payment_method && (
                  <span className="flex items-center gap-1.5 bg-zinc-900/80 px-2.5 py-1 rounded-lg border border-zinc-800 text-[11px] text-zinc-300">
                    <Coins size={12} className="text-amber-400" />
                    <span>결제수단: <strong className="text-zinc-100">{order.payment_method}</strong></span>
                  </span>
                )}
                {order.paid_at && (
                  <span className="flex items-center gap-1.5 bg-zinc-900/80 px-2.5 py-1 rounded-lg border border-zinc-800 text-[11px] text-zinc-300">
                    <Calendar size={12} className="text-amber-400" />
                    <span>결제일시: <strong className="text-zinc-100">{new Date(order.paid_at).toLocaleString('ko-KR', {
                      year: 'numeric',
                      month: '2-digit',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}</strong></span>
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. 주문 정보 카드 (주문번호, 주문일시, 결제수단, 결제일시, 결제금액, 상태 배지, 취소일시) */}
        <div className="bg-[#141417] border border-zinc-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-800/80">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <Receipt size={16} className="text-amber-400" />
                <span className="text-xs text-zinc-400">주문번호</span>
                <span className="text-sm font-bold font-mono text-zinc-100 tracking-wider">
                  {order.order_number}
                </span>
              </div>
              <div className="flex items-center gap-4 text-xs text-zinc-500 flex-wrap">
                <span className="flex items-center gap-1.5">
                  <Calendar size={13} />
                  <span>주문일시: {formattedCreatedDate}</span>
                </span>
                {isCancelled && formattedCancelledDate && (
                  <span className="flex items-center gap-1.5 text-zinc-400 font-medium">
                    <Ban size={13} className="text-zinc-500" />
                    <span>취소일시: {formattedCancelledDate}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  isCancelled
                    ? 'bg-zinc-800 border-zinc-700 text-zinc-400'
                    : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                }`}
              >
                {isCancelled ? '취소' : '주문완료'}
              </span>
            </div>
          </div>

          {/* 결제 정보 (결제수단, 결제일시, 결제금액) */}
          <div className="bg-zinc-900/60 rounded-xl p-3.5 border border-zinc-800/60 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="space-y-1">
              <span className="text-zinc-500 text-[11px] flex items-center gap-1">
                <Coins size={12} className="text-amber-400" />
                결제수단
              </span>
              <p className="font-semibold text-zinc-200">
                {order.payment_method || (order.status === 'completed' ? '일반결제' : '-')}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-zinc-500 text-[11px] flex items-center gap-1">
                <Calendar size={12} className="text-amber-400" />
                결제일시
              </span>
              <p className="font-semibold text-zinc-200">
                {order.paid_at
                  ? new Date(order.paid_at).toLocaleString('ko-KR', {
                      year: 'numeric',
                      month: '2-digit',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : formattedCreatedDate}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-zinc-500 text-[11px] flex items-center gap-1">
                <Coins size={12} className="text-amber-400" />
                결제금액
              </span>
              <p className="font-extrabold text-amber-400 text-sm">
                {order.total_price.toLocaleString()}원
              </p>
            </div>
          </div>

          {/* 결제 요약: 총 과목 수, 총 학점, 총 수강가격 */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-zinc-900/80 rounded-xl p-3 border border-zinc-800/80 text-center space-y-1">
              <span className="text-[11px] text-zinc-500">총 과목 수</span>
              <p className="text-base sm:text-lg font-bold text-zinc-200">{order.total_count}개</p>
            </div>
            <div className="bg-zinc-900/80 rounded-xl p-3 border border-zinc-800/80 text-center space-y-1">
              <span className="text-[11px] text-zinc-500">총 학점</span>
              <p className="text-base sm:text-lg font-bold text-amber-400">{order.total_credits}학점</p>
            </div>
            <div className="bg-zinc-900/80 rounded-xl p-3 border border-zinc-800/80 text-center space-y-1">
              <span className="text-[11px] text-zinc-500">총 수강가격</span>
              <p className="text-base sm:text-lg font-extrabold text-amber-400">
                {order.total_price.toLocaleString()}원
              </p>
            </div>
          </div>
        </div>

        {/* 3. 과목 목록: order_items 스냅샷 값 (교과목 카드와 같은 아이콘 행 스타일) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-200 flex items-center gap-2">
              <BookOpen size={16} className="text-zinc-400" />
              <span>신청 과목 목록 ({items.length})</span>
            </h3>
          </div>

          <div className="space-y-3">
            {items.map((item) => {
              const formattedPrice =
                typeof item.수강가격 === 'number'
                  ? `${item.수강가격.toLocaleString()}원`
                  : '무료'

              return (
                <div
                  key={item.id}
                  className="bg-[#18181b] border border-zinc-800/80 rounded-2xl p-4 shadow-lg space-y-3 transition-colors hover:border-zinc-700/80"
                >
                  {/* 상단: 이수구분, 이수영역, 학수번호 */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {item.이수구분 && (
                        <span className="px-2 py-0.5 text-[10px] font-semibold bg-zinc-800/90 text-zinc-300 rounded-md border border-zinc-700/60">
                          {item.이수구분}
                        </span>
                      )}
                      {item.이수영역 && (
                        <span className="text-[10px] text-zinc-400 truncate max-w-[140px]">
                          {item.이수영역}
                        </span>
                      )}
                    </div>
                    {item.학수번호 && (
                      <span className="text-[11px] font-mono text-zinc-500">
                        {item.학수번호}
                      </span>
                    )}
                  </div>

                  {/* 교과목명 */}
                  <div>
                    <h4 className="text-base font-bold text-zinc-100 tracking-tight leading-snug">
                      {item.교과목명}
                    </h4>
                  </div>

                  {/* 주요 정보 박스 (교과목 카드와 동일한 아이콘 행 스타일) */}
                  <div className="bg-zinc-900/80 rounded-xl p-3 border border-zinc-800/60 space-y-2 text-xs">
                    {/* 수강가격 */}
                    <div className="flex items-center justify-between pb-1.5 border-b border-zinc-800/60">
                      <span className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                        <Coins size={12} className="text-amber-400" />
                        수강가격
                      </span>
                      <span className="font-bold text-zinc-100 text-sm">
                        {formattedPrice}
                      </span>
                    </div>

                    {/* 담당교수 */}
                    <div className="flex items-center justify-between text-zinc-400">
                      <span className="flex items-center gap-1.5 text-[11px]">
                        <User size={12} className="text-zinc-400" />
                        담당교수
                      </span>
                      <span className="font-medium text-zinc-200">
                        {item.담당교수 || '미지정'}
                      </span>
                    </div>

                    {/* 학점 */}
                    <div className="flex items-center justify-between text-zinc-400">
                      <span className="flex items-center gap-1.5 text-[11px]">
                        <Award size={12} className="text-zinc-400" />
                        학점
                      </span>
                      <span className="font-semibold text-zinc-200">
                        {item.학점}학점
                      </span>
                    </div>

                    {/* 시간표 */}
                    <div className="flex items-center justify-between text-zinc-400 pt-1 border-t border-zinc-800/40">
                      <span className="flex items-center gap-1.5 text-[11px] shrink-0">
                        <Clock size={12} className="text-zinc-400" />
                        시간표
                      </span>
                      <span className="font-medium text-zinc-300 truncate max-w-[280px] text-right">
                        {item.시간표 || '시간표 미정'}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* 4. 하단 버튼 영역 */}
        <div className="pt-2 pb-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => router.push('/orders')}
            className="px-5 py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 transition-colors cursor-pointer text-center"
          >
            목록으로
          </button>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* 이미 취소된 주문: '주문 취소' 버튼은 숨기고 '장바구니에 다시 담기' 버튼 노출 */}
            {isCancelled ? (
              <button
                type="button"
                onClick={handleReAddToCart}
                disabled={isReAdding}
                className="px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 border border-amber-400/40 text-xs font-bold text-zinc-950 transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 shadow-md shadow-amber-500/10"
              >
                {isReAdding ? (
                  <>
                    <Loader2 size={14} className="animate-spin text-zinc-950" />
                    <span>장바구니에 담는 중...</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart size={14} />
                    <span>장바구니에 다시 담기</span>
                  </>
                )}
              </button>
            ) : (
              /* 미취소 주문: 기간 내 결제 취소 가능 / 기간 만료 시 비활성화 안내 */
              <div className="flex flex-col items-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsCancelModalOpen(true)}
                  disabled={isPeriodExpired || isCancelling}
                  className="w-full sm:w-auto px-5 py-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 disabled:bg-zinc-900/60 border border-rose-500/30 disabled:border-zinc-800 text-xs font-bold text-rose-400 disabled:text-zinc-500 transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed active:scale-95 shadow-sm"
                >
                  <Ban size={14} />
                  <span>결제 취소</span>
                </button>
                {isPeriodExpired && (
                  <span className="text-[11px] text-zinc-500">
                    주문 후 {CART_LIMITS.ORDER_CANCEL_AVAILABLE_DAYS}일이 지나 취소할 수 없습니다.
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5. 결제 취소 확인 팝업 모달 */}
      {isCancelModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => !isCancelling && setIsCancelModalOpen(false)}
          />
          <div className="relative w-full max-w-sm bg-[#18181b] border border-zinc-800 rounded-2xl p-5 shadow-2xl z-10 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400 border border-rose-500/30">
                  <Ban size={16} />
                </div>
                <h3 className="text-sm font-bold text-zinc-100">결제 취소 확인</h3>
              </div>
              <button
                type="button"
                onClick={() => !isCancelling && setIsCancelModalOpen(false)}
                disabled={isCancelling}
                className="text-zinc-500 hover:text-zinc-300 disabled:opacity-40"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-zinc-300">
                주문번호 <span className="font-mono font-bold text-zinc-100">[{order.order_number}]</span>의 수강 신청 결제를 취소하시겠습니까?
              </p>
              <p className="text-[11px] text-zinc-500">
                * 주문 내역은 삭제되지 않으며 상태만 &apos;취소&apos;로 변경되고 결제 승인이 취소됩니다.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCancelModalOpen(false)}
                disabled={isCancelling}
                className="flex-1 py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                닫기
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={isCancelling}
                className="flex-1 py-2.5 px-3 rounded-xl bg-rose-500 hover:bg-rose-600 border border-rose-400/40 text-xs font-bold text-white transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-rose-500/10"
              >
                {isCancelling ? (
                  <>
                    <Loader2 size={13} className="animate-spin text-white" />
                    <span>취소 처리 중...</span>
                  </>
                ) : (
                  <span>결제 취소 확정</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. 장바구니 다시 담기 결과 팝업 모달 */}
      {reAddResult && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => setReAddResult(null)}
          />
          <div className="relative w-full max-w-md bg-[#18181b] border border-zinc-800 rounded-2xl p-5 shadow-2xl z-10 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  <ShoppingCart size={16} />
                </div>
                <h3 className="text-sm font-bold text-zinc-100">장바구니 다시 담기 결과</h3>
              </div>
              <button
                type="button"
                onClick={() => setReAddResult(null)}
                className="text-zinc-500 hover:text-zinc-300 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              {/* 정상 담긴 과목 */}
              <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-3 space-y-1.5">
                <div className="flex items-center justify-between text-emerald-400 font-bold">
                  <span>담기 성공</span>
                  <span>{reAddResult.addedCount}개 과목</span>
                </div>
                {reAddResult.addedCourses.length > 0 ? (
                  <ul className="text-zinc-300 text-[11px] space-y-0.5 list-disc list-inside">
                    {reAddResult.addedCourses.map((cName, i) => (
                      <li key={i} className="truncate">{cName}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-zinc-500 text-[11px]">담긴 과목이 없습니다.</p>
                )}
              </div>

              {/* 규칙에 의해 제외된 과목 목록 */}
              {reAddResult.skippedCourses.length > 0 && (
                <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-rose-400 font-bold">
                    <span>제외된 과목 (규칙 미충족)</span>
                    <span>{reAddResult.skippedCourses.length}개 과목</span>
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {reAddResult.skippedCourses.map((item, idx) => (
                      <div key={idx} className="bg-zinc-900/80 p-2 rounded-lg border border-zinc-800/60 text-[11px] space-y-0.5">
                        <p className="font-bold text-zinc-200 truncate">{item.name}</p>
                        <p className="text-rose-400/90 text-[10px] flex items-center gap-1">
                          <AlertTriangle size={11} className="shrink-0" />
                          <span>{item.reason}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setReAddResult(null)}
                className="w-full py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function OrderDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0e0e11] text-zinc-100 flex flex-col items-center justify-center p-4">
          <Loader2 className="w-8 h-8 animate-spin text-amber-500 mb-3" />
          <p className="text-sm text-zinc-400">주문 내역을 불러오는 중입니다...</p>
        </div>
      }
    >
      <OrderDetailContent />
    </Suspense>
  )
}
