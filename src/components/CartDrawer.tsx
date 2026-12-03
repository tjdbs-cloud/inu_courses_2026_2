'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'
import { createOrder } from '@/lib/orders'
import {
  X,
  ShoppingCart,
  Trash2,
  Clock,
  User,
  Award,
  Coins,
  ArrowRight,
  BookOpen,
  AlertTriangle,
  Receipt,
  CreditCard,
  Loader2,
  CheckCircle2,
} from 'lucide-react'

interface CartDrawerProps {
  isOpen: boolean
  onClose: () => void
}

export default function CartDrawer({ isOpen, onClose }: CartDrawerProps) {
  const router = useRouter()
  const {
    cartItems,
    removeFromCart,
    clearCart,
    conflictingCourseIds,
    cartCount,
    totalCredits,
    totalPrice,
    refreshCart,
  } = useCart()
  const { showToast } = useToast()

  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false)
  const [isOrdering, setIsOrdering] = useState(false)

  // ESC 키로 서랍 닫기
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden'
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'auto'
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  // 개별 과목 삭제
  const handleRemove = async (courseId: number, courseName: string) => {
    const res = await removeFromCart(courseId)
    if (res.success) {
      showToast(`'${courseName}' 교과목을 장바구니에서 삭제했습니다.`, 'info')
    } else {
      showToast(res.message || '삭제에 실패했습니다.', 'error')
    }
  }

  // 전체 비우기
  const handleClear = async () => {
    if (cartCount === 0) return
    if (!confirm('장바구니의 모든 교과목을 비우시겠습니까?')) return

    const res = await clearCart()
    if (res.success) {
      showToast('장바구니를 모두 비웠습니다.', 'info')
    } else {
      showToast(res.message || '장바구니 비우기에 실패했습니다.', 'error')
    }
  }

  // 시간표 충돌 여부 및 주문 가능 여부
  const hasConflict = conflictingCourseIds.size > 0
  const isOrderDisabled = cartCount === 0 || hasConflict || isOrdering

  let disabledReason = ''
  if (cartCount === 0) {
    disabledReason = '장바구니에 담긴 과목이 없습니다.'
  } else if (hasConflict) {
    disabledReason = '시간표가 겹치는 과목이 있어 주문할 수 없습니다.'
  }

  // 주문 확정 실행 -> 결제 페이지로 이동
  const handleConfirmOrder = async () => {
    if (isOrderDisabled) return

    setIsOrdering(true)
    try {
      const res = await createOrder()
      if (res.success && res.data) {
        // 모달 닫기
        setIsConfirmModalOpen(false)
        onClose()

        // /checkout?orderId={id} 페이지로 이동
        router.push(`/checkout?orderId=${res.data.id}`)
      } else {
        showToast(res.message || '주문 생성에 실패했습니다.', 'error')
      }
    } catch (err: any) {
      showToast(err?.message || '주문 처리 중 오류가 발생했습니다.', 'error')
    } finally {
      setIsOrdering(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* 1. 백드롭 오버레이 (클릭 시 닫힘) */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* 2. 오른쪽 슬라이드 패널 (Drawer) - 메인 카드와 일치하는 다크 테마 */}
      <div className="relative w-full max-w-md h-full bg-[#141417] border-l border-zinc-800/90 shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-300 ease-out">
        {/* 상단 헤더: 제목, 담은 과목 수, 닫기 버튼 */}
        <div className="p-5 border-b border-zinc-800/80 bg-[#18181b] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-amber-400">
              <ShoppingCart size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-zinc-100 tracking-tight">
                  장바구니
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  {cartCount}개 과목
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                선택한 교과목의 총 학점과 수강가격을 확인하세요.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose()
                router.push('/orders')
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white text-xs font-medium transition-colors cursor-pointer group"
              title="주문내역"
            >
              <Receipt size={13} className="text-zinc-400 group-hover:text-zinc-200" />
              <span>주문내역</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
              title="닫기 (ESC)"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* 중간 목록 영역 */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {cartCount === 0 ? (
            /* 장바구니가 비어 있을 때 */
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3.5 text-zinc-500">
              <div className="w-14 h-14 rounded-2xl bg-zinc-900/80 border border-zinc-800 flex items-center justify-center text-zinc-600">
                <ShoppingCart size={24} />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-zinc-300">
                  장바구니가 비어 있습니다.
                </p>
                <p className="text-xs text-zinc-500 max-w-[200px]">
                  개설된 교과목을 살펴보고 원하는 과목을 담아보세요.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 hover:text-white transition-all shadow-sm active:scale-95 cursor-pointer"
              >
                <span>과목 둘러보기</span>
                <ArrowRight size={13} />
              </button>
            </div>
          ) : (
            /* 담긴 과목 목록 */
            cartItems.map((item) => {
              const c = item.course
              const isConflicting = conflictingCourseIds.has(Number(c.순번))
              const timetable =
                c['시간표(시간)'] || c['시간표(교시)'] || '시간표 미정'
              const priceText =
                typeof c.수강가격 === 'number'
                  ? `${c.수강가격.toLocaleString()}원`
                  : '무료'

              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-2xl transition-all shadow-sm flex flex-col gap-2 relative group ${
                    isConflicting
                      ? 'bg-rose-950/20 border-2 border-rose-500/80 shadow-rose-950/30'
                      : 'bg-[#18181b] border border-zinc-800/80 hover:border-zinc-700/80'
                  }`}
                >
                  {/* 상단 태그 및 삭제 버튼 */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 text-[10px] font-semibold bg-zinc-900 text-zinc-300 rounded-md border border-zinc-800">
                        {c.이수구분}
                      </span>
                      {c.이수영역 && (
                        <span className="text-[10px] text-zinc-400 truncate max-w-[130px]">
                          {c.이수영역}
                        </span>
                      )}
                      {isConflicting && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-rose-500/20 text-rose-400 border border-rose-500/40">
                          <AlertTriangle size={10} />
                          시간 겹침
                        </span>
                      )}
                    </div>

                    {/* 개별 삭제(X) 버튼 */}
                    <button
                      type="button"
                      onClick={() => handleRemove(c.순번, c.교과목명)}
                      className="p-1 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      title="장바구니에서 삭제"
                    >
                      <X size={15} />
                    </button>
                  </div>

                  {/* 교과목명 & 학수번호 */}
                  <div>
                    <span className="text-[10px] font-mono text-zinc-500 block leading-tight">
                      {c.학수번호}
                    </span>
                    <h4
                      className={`text-sm font-bold line-clamp-1 mt-0.5 ${
                        isConflicting ? 'text-rose-200' : 'text-zinc-100'
                      }`}
                      title={c.교과목명}
                    >
                      {c.교과목명}
                    </h4>
                  </div>

                  {/* 세부 정보 박스 */}
                  <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-zinc-850/80 text-[11px] text-zinc-400">
                    <div className="flex items-center gap-1.5 truncate">
                      <User size={12} className="text-zinc-500 shrink-0" />
                      <span className="truncate">{c.담당교수 || '미지정'}</span>
                    </div>

                    <div className="flex items-center gap-1.5 justify-end">
                      <Award size={12} className="text-zinc-500 shrink-0" />
                      <span className="font-semibold text-zinc-200">
                        {c.학점}학점
                      </span>
                    </div>

                    <div className={`flex items-center gap-1.5 truncate col-span-2 ${
                      isConflicting ? 'text-rose-400 font-semibold' : 'text-zinc-500'
                    }`}>
                      <Clock size={12} className={isConflicting ? 'text-rose-400 shrink-0' : 'text-zinc-500 shrink-0'} />
                      <span className="truncate">{timetable}</span>
                    </div>
                  </div>

                  {/* 가격 */}
                  <div className="flex items-center justify-between pt-1.5 border-t border-zinc-800/60 text-xs">
                    <span className="text-[11px] text-zinc-500 flex items-center gap-1">
                      <Coins size={12} className="text-amber-400" />
                      수강가격
                    </span>
                    <span className="font-bold text-zinc-100">{priceText}</span>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* 하단 요약 영역 (총 과목 수, 총 학점, 총 수강가격, 전체 비우기 버튼) */}
        {cartCount > 0 && (
          <div className="p-4 border-t border-zinc-800/80 bg-[#18181b] space-y-3">
            <div className="bg-zinc-900/90 rounded-xl p-3 border border-zinc-800/70 space-y-2 text-xs">
              <div className="flex items-center justify-between text-zinc-400">
                <span>총 신청 과목 수</span>
                <span className="font-semibold text-zinc-200">{cartCount}개</span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span>총 신청 학점</span>
                <span className="font-semibold text-zinc-200">{totalCredits}학점</span>
              </div>
              <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-300">총 수강가격</span>
                <span className="text-base font-extrabold text-amber-400">
                  {totalPrice.toLocaleString()}원
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClear}
                  disabled={isOrdering}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-rose-500/10 border border-zinc-800 hover:border-rose-500/30 text-zinc-400 hover:text-rose-400 text-xs font-semibold tracking-wide transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-98"
                >
                  <Trash2 size={13} />
                  <span>전체 비우기</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsConfirmModalOpen(true)}
                  disabled={isOrderDisabled}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-zinc-800/80 border border-amber-400/40 disabled:border-zinc-800 text-zinc-950 disabled:text-zinc-500 text-xs font-bold tracking-wide transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed shadow-lg shadow-amber-500/10 disabled:shadow-none active:scale-98"
                >
                  {isOrdering ? (
                    <>
                      <Loader2 size={13} className="animate-spin text-zinc-950" />
                      <span>주문 처리 중...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard size={13} />
                      <span>주문하기</span>
                    </>
                  )}
                </button>
              </div>

              {/* 비활성화 이유 안내 */}
              {disabledReason && (
                <p className="text-[11px] text-rose-400/90 text-center flex items-center justify-center gap-1">
                  <AlertTriangle size={12} className="shrink-0" />
                  <span>{disabledReason}</span>
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 3. 주문 확인 팝업 모달 */}
      {isConfirmModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => !isOrdering && setIsConfirmModalOpen(false)}
          />
          <div className="relative w-full max-w-sm bg-[#18181b] border border-zinc-800 rounded-2xl p-5 shadow-2xl z-10 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  <CreditCard size={16} />
                </div>
                <h3 className="text-sm font-bold text-zinc-100">수강 신청 결제 확인</h3>
              </div>
              <button
                type="button"
                onClick={() => !isOrdering && setIsConfirmModalOpen(false)}
                disabled={isOrdering}
                className="text-zinc-500 hover:text-zinc-300 disabled:opacity-40"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-zinc-400">
              아래 내용으로 수강 신청 결제를 진행하시겠습니까?
            </p>

            {/* 주문 요약 박스 */}
            <div className="bg-zinc-900/90 rounded-xl p-3.5 border border-zinc-800/80 space-y-2.5 text-xs">
              <div className="flex items-center justify-between text-zinc-400">
                <span>주문 과목 수</span>
                <span className="font-semibold text-zinc-200">{cartCount}개 과목</span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span>총 신청 학점</span>
                <span className="font-semibold text-zinc-200">{totalCredits}학점</span>
              </div>
              <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-300">총 수강가격</span>
                <span className="text-base font-extrabold text-amber-400">
                  {totalPrice.toLocaleString()}원
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsConfirmModalOpen(false)}
                disabled={isOrdering}
                className="flex-1 py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmOrder}
                disabled={isOrdering}
                className="flex-1 py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 border border-amber-400/40 text-xs font-bold text-zinc-950 transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-md shadow-amber-500/10"
              >
                {isOrdering ? (
                  <>
                    <Loader2 size={13} className="animate-spin text-zinc-950" />
                    <span>주문 생성 중...</span>
                  </>
                ) : (
                  <>
                    <CreditCard size={14} />
                    <span>결제하기</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
