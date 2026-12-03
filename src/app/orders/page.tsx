'use client'

import React, { useEffect, useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import SidebarNav from '@/components/SidebarNav'
import SearchBar, { SearchFilterParams } from '@/components/SearchBar'
import LoginModal from '@/components/LoginModal'
import CartDrawer from '@/components/CartDrawer'
import UserProfilePopover from '@/components/UserProfilePopover'
import { useAuth } from '@/context/AuthContext'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'
import { getOrders, Order } from '@/lib/orders'
import {
  Receipt,
  ShoppingCart,
  LogIn,
  Loader2,
  Calendar,
  ChevronRight,
  ChevronLeft,
  RotateCcw,
  BookOpen,
  ArrowRight,
  Filter,
} from 'lucide-react'

const ORDERS_PER_PAGE = 10
type FilterTab = 'all' | 'completed' | 'cancelled'

export default function OrdersPage() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const { cartCount } = useCart()
  const { showToast } = useToast()

  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [filterTab, setFilterTab] = useState<FilterTab>('all')
  const [currentPage, setCurrentPage] = useState(1)

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false)

  // 1. 비로그인 접근 시 메인 페이지 redirect 및 로그인 팝업 유도
  useEffect(() => {
    if (!authLoading && !user) {
      showToast('로그인이 필요한 서비스입니다.', 'info')
      // 메인으로 이동 후 로그인 모달을 띄우거나 이동
      router.replace('/')
    }
  }, [user, authLoading, router, showToast])

  // 2. 주문 내역 목록 로드
  useEffect(() => {
    if (user) {
      fetchOrders()
    }
  }, [user])

  const fetchOrders = async () => {
    setLoading(true)
    const res = await getOrders()
    if (res.success && res.data) {
      setOrders(res.data)
    } else {
      showToast(res.message || '주문 내역을 불러오지 못했습니다.', 'error')
    }
    setLoading(false)
  }

  // 3. 필터 탭에 따른 주문 필터링
  const filteredOrders = useMemo(() => {
    if (filterTab === 'all') return orders
    return orders.filter((o) => o.status === filterTab)
  }, [orders, filterTab])

  // 4. 페이지네이션 계산 (한 페이지에 10건)
  const totalPages = Math.ceil(filteredOrders.length / ORDERS_PER_PAGE) || 1
  const paginatedOrders = useMemo(() => {
    const startIdx = (currentPage - 1) * ORDERS_PER_PAGE
    return filteredOrders.slice(startIdx, startIdx + ORDERS_PER_PAGE)
  }, [filteredOrders, currentPage])

  // 탭 변경 시 1페이지로 리셋
  const handleTabChange = (tab: FilterTab) => {
    setFilterTab(tab)
    setCurrentPage(1)
  }

  // 상단 검색바나 사이드바 클릭 시 메인으로 이동 처리
  const handleSelectCategory = (cat: string) => {
    router.push(`/?category=${encodeURIComponent(cat)}`)
  }

  const handleResetSelection = () => {
    router.push('/')
  }

  if (authLoading || (!user && loading)) {
    return (
      <div className="min-h-screen bg-[#0e0e11] text-zinc-100 flex flex-col items-center justify-center p-4">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500 mb-3" />
        <p className="text-sm text-zinc-400">인증 및 주문 정보를 확인하고 있습니다...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#0e0e11] text-zinc-100 flex p-4 gap-4">
      {/* 1. 좌측 사이드바 네비게이션 */}
      <SidebarNav
        selectedCategory=""
        selectedArea=""
        onSelectCategory={handleSelectCategory}
        onResetSelection={handleResetSelection}
      />

      {/* 2. 우측 메인 컨텐츠 영역 */}
      <main className="flex-1 flex flex-col gap-6 min-w-0">
        {/* 상단 네비게이션 헤더 */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1">
            <SearchBar
              initialParams={{ query: '', searchField: 'name', category: '', area: '' }}
              onSearch={() => router.push('/')}
            />
          </div>

          {/* 오른쪽 상단 액션 그룹: 주문내역 링크(선택된 스타일) + 장바구니 링크 + 프로필 */}
          <div className="flex items-center gap-2 shrink-0">
            {/* 주문내역 링크 (현재 /orders 페이지이므로 선택된 스타일 적용) */}
            <button
              type="button"
              className="flex items-center justify-center gap-2 px-3.5 py-3 bg-zinc-100 text-zinc-950 border border-zinc-200 rounded-2xl text-xs font-bold tracking-wide transition-all shadow-md shrink-0 cursor-default"
              title="현재 주문내역 페이지입니다"
            >
              <Receipt size={15} className="text-zinc-900" />
              <span>주문내역</span>
            </button>

            {/* 장바구니 링크 */}
            <button
              type="button"
              onClick={() => setIsCartDrawerOpen(true)}
              className="flex items-center justify-center gap-2 px-3.5 py-3 bg-[#18181b] hover:bg-zinc-800 border border-zinc-800/80 hover:border-zinc-700 text-zinc-300 hover:text-white rounded-2xl text-xs font-semibold tracking-wide transition-all shadow-lg shrink-0 cursor-pointer active:scale-95 group relative"
              title="장바구니 열기"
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

        {/* 3. 주문내역 본문 영역 */}
        <div className="space-y-5 pb-12">
          {/* 상단 제목 헤더: 과목 목록 화면과 동일한 스타일 */}
          <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-zinc-800 text-zinc-200 border border-zinc-700/60">
                <Receipt size={16} />
              </div>
              <div>
                <h2 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                  <span>주문내역</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700/50 font-normal">
                    총 {filteredOrders.length}건
                  </span>
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  수강 신청 완료 및 취소된 모든 주문 내역을 확인하세요. (한 페이지당 10건)
                </p>
              </div>
            </div>

            {/* 오른쪽 상단: 과목 목록으로 버튼 (추천 목록으로 돌아가기와 동일 스타일) */}
            <button
              type="button"
              onClick={() => router.push('/')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-300 hover:text-zinc-100 transition-colors cursor-pointer"
            >
              <RotateCcw size={12} />
              <span>과목 목록으로</span>
            </button>
          </div>

          {/* 필터 탭 (전체 / 주문완료 / 취소) */}
          <div className="flex items-center gap-2 border-b border-zinc-800/60 pb-3">
            {[
              { id: 'all', label: '전체' },
              { id: 'completed', label: '주문완료' },
              { id: 'cancelled', label: '취소' },
            ].map((tab) => {
              const isActive = filterTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id as FilterTab)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-zinc-100 text-zinc-900 shadow-sm font-bold'
                      : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-800/80'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          {/* 목록 표시 */}
          {loading ? (
            <div className="flex-1 flex flex-col items-center justify-center p-20 text-zinc-500">
              <Loader2 className="w-8 h-8 animate-spin text-zinc-400 mb-3" />
              <p className="text-sm">주문 정보를 불러오는 중입니다...</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            /* 주문 내역이 없을 때 */
            <div className="p-16 text-center border border-zinc-800/60 rounded-2xl bg-[#141417] space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-500 mx-auto">
                <Receipt size={22} />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-zinc-200">주문 내역이 없습니다.</p>
                <p className="text-xs text-zinc-500">
                  {filterTab === 'all'
                    ? '장바구니에서 원하는 교과목을 담고 수강 신청을 진행해보세요.'
                    : `'${filterTab === 'completed' ? '주문완료' : '취소'}' 상태의 주문 내역이 없습니다.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.push('/')}
                className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 hover:text-white transition-all cursor-pointer shadow-sm"
              >
                <span>과목 둘러보기</span>
                <ArrowRight size={13} />
              </button>
            </div>
          ) : (
            /* 주문 카드 목록 (최신순, 한 줄에 1개씩) */
            <div className="space-y-3">
              {paginatedOrders.map((order) => {
                const isCancelled = order.status === 'cancelled'
                const formattedDate = new Date(order.created_at)
                  .toLocaleString('ko-KR', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: false,
                  })
                  .replace(/\. /g, '.')
                  .replace(/\./g, '.')

                return (
                  <div
                    key={order.id}
                    className="bg-[#141417] hover:bg-[#18181c] border border-zinc-800/80 hover:border-zinc-700/80 rounded-2xl p-4 sm:p-5 transition-all shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
                  >
                    {/* 좌측 정보: 주문번호, 일시, 대표과목명 외 N건 */}
                    <div className="space-y-2 min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-mono text-xs font-bold text-zinc-200 tracking-wider">
                          {order.order_number}
                        </span>
                        <span className="text-[11px] text-zinc-500 flex items-center gap-1">
                          <Calendar size={12} />
                          <span>{formattedDate}</span>
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            isCancelled
                              ? 'bg-zinc-800 border-zinc-700 text-zinc-400'
                              : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                          }`}
                        >
                          {isCancelled ? '취소' : '주문완료'}
                        </span>
                      </div>

                      {/* 대표 과목명 외 N건 요약 표시 */}
                      <div className="flex items-center gap-2 text-sm font-bold text-zinc-100">
                        <BookOpen size={15} className="text-amber-400 shrink-0" />
                        <span className="truncate">
                          {(() => {
                            const firstItem = order.order_items?.[0]
                            const firstTitle = firstItem?.교과목명 || '신청 교과목'
                            if (order.total_count > 1) {
                              return `${firstTitle} 외 ${order.total_count - 1}건`
                            }
                            return firstTitle
                          })()}
                        </span>
                      </div>
                    </div>

                    {/* 우측 정보: 학점, 수강가격, 자세히 > 버튼 */}
                    <div className="flex items-center justify-between sm:justify-end gap-5 pt-3 sm:pt-0 border-t sm:border-t-0 border-zinc-800/60 shrink-0">
                      <div className="text-left sm:text-right">
                        <div className="text-sm sm:text-base font-extrabold text-amber-400">
                          {order.total_price.toLocaleString()}원
                        </div>
                        <div className="text-[11px] text-zinc-400 font-medium">
                          총 {order.total_credits}학점
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => router.push(`/orders/${order.id}`)}
                        className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 hover:text-white transition-all cursor-pointer group-hover:border-zinc-700 active:scale-95 shadow-sm"
                      >
                        <span>자세히</span>
                        <ChevronRight size={13} className="text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    </div>
                  </div>
                )
              })}

              {/* 페이지네이션 (16단계와 동일 디자인) */}
              {totalPages > 1 && (
                <div className="pt-6 pb-2 flex items-center justify-center gap-1.5 select-none">
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentPage((prev) => Math.max(prev - 1, 1))
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    disabled={currentPage === 1}
                    className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-30 disabled:hover:bg-zinc-900 border border-zinc-800 text-zinc-300 transition-colors cursor-pointer disabled:cursor-not-allowed"
                    title="이전 페이지"
                  >
                    <ChevronLeft size={16} />
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                    const isActive = pageNum === currentPage
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => {
                          setCurrentPage(pageNum)
                          window.scrollTo({ top: 0, behavior: 'smooth' })
                        }}
                        className={`min-w-[36px] h-9 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                          isActive
                            ? 'bg-zinc-100 text-zinc-900 shadow-md font-bold'
                            : 'bg-zinc-900 hover:bg-zinc-800 border border-zinc-800/80 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {pageNum}
                      </button>
                    )
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                      window.scrollTo({ top: 0, behavior: 'smooth' })
                    }}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-30 disabled:hover:bg-zinc-900 border border-zinc-800 text-zinc-300 transition-colors cursor-pointer disabled:cursor-not-allowed"
                    title="다음 페이지"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* 장바구니 패널 (Drawer) */}
      <CartDrawer
        isOpen={isCartDrawerOpen}
        onClose={() => setIsCartDrawerOpen(false)}
      />

      {/* 로그인 팝업 모달 */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
      />
    </div>
  )
}
