'use client'

import React, { useEffect, useState } from 'react'
import {
  Users,
  UserPlus,
  ShoppingBag,
  Coins,
  TrendingUp,
  Award,
  ShoppingCart,
  Clock,
  Loader2,
  RefreshCw,
  AlertCircle,
} from 'lucide-react'

interface DashboardData {
  summary: {
    totalUsers: number
    todayUsers: number
    completedOrdersCount: number
    totalRevenue: number
  }
  last7DaysStats: Array<{
    date: string
    label: string
    count: number
    amount: number
  }>
  popularCoursesTop10: Array<{
    course_id: number
    교과목명: string
    담당교수: string
    orderCount: number
    capacity: number
    rate: number
  }>
  topCartCoursesTop10: Array<{
    course_id: number
    교과목명: string
    담당교수: string
    cartCount: number
  }>
  recentOrders: Array<{
    id: string
    order_number: string
    user_id: string
    user_email: string
    total_price: number
    status: string
    created_at: string
  }>
  recentLogs?: Array<{
    id: string
    action: string
    target_id: string
    detail: any
    created_at: string
  }>
}

// 한국 시간 YYYY.MM.DD HH:mm 포맷
function formatKST(dateStr: string): string {
  try {
    const d = new Date(dateStr)
    const kst = new Date(d.getTime() + 9 * 60 * 60 * 1000)
    const yyyy = kst.getUTCFullYear()
    const mm = String(kst.getUTCMonth() + 1).padStart(2, '0')
    const dd = String(kst.getUTCDate()).padStart(2, '0')
    const hh = String(kst.getUTCHours()).padStart(2, '0')
    const min = String(kst.getUTCMinutes()).padStart(2, '0')
    return `${yyyy}.${mm}.${dd} ${hh}:${min}`
  } catch {
    return dateStr
  }
}

export default function AdminDashboardClient() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchStats = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/stats')
      const json = await res.json()
      if (res.ok && json.ok) {
        setData(json.data)
      } else {
        setError(json.message || '통계 데이터를 불러오지 못했습니다.')
      }
    } catch {
      setError('네트워크 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStats()
  }, [])

  if (loading && !data) {
    return (
      <div className="h-full min-h-[400px] flex flex-col items-center justify-center p-8">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500 mb-3" />
        <p className="text-sm text-zinc-400">관리자 대시보드 통계를 집계하고 있습니다...</p>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="h-full min-h-[400px] flex flex-col items-center justify-center p-8">
        <div className="max-w-md w-full bg-[#141417] border border-zinc-800 rounded-2xl p-6 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
          <p className="text-sm text-zinc-300">{error || '데이터를 불러올 수 없습니다.'}</p>
          <button
            onClick={fetchStats}
            className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 transition-colors"
          >
            다시 시도
          </button>
        </div>
      </div>
    )
  }

  const { summary, last7DaysStats, popularCoursesTop10, topCartCoursesTop10, recentOrders } = data

  // 일별 통계 막대그래프 최대값 계산 (스케일용)
  const maxDailyAmount = Math.max(...last7DaysStats.map((d) => d.amount), 1)
  const maxDailyCount = Math.max(...last7DaysStats.map((d) => d.count), 1)

  return (
    <div className="space-y-6 pb-12">
      {/* 대시보드 헤더 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-zinc-100 tracking-tight">대시보드</h2>
          <p className="text-xs text-zinc-400">
            실시간 수강 신청 및 결제 통계를 한눈에 확인합니다.
          </p>
        </div>
        <button
          onClick={fetchStats}
          disabled={loading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          <span>새로고침</span>
        </button>
      </div>

      {/* 1. 요약 카드 4개 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 전체 가입자 수 */}
        <div className="bg-[#141417] border border-zinc-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">전체 가입자 수</span>
            <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <Users size={16} />
            </div>
          </div>
          <div>
            <span className="text-2xl font-black text-zinc-100">
              {summary.totalUsers.toLocaleString()}
            </span>
            <span className="text-xs text-zinc-500 ml-1">명</span>
          </div>
        </div>

        {/* 오늘 가입자 수 */}
        <div className="bg-[#141417] border border-zinc-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">오늘 가입자 수</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <UserPlus size={16} />
            </div>
          </div>
          <div>
            <span className="text-2xl font-black text-emerald-400">
              +{summary.todayUsers.toLocaleString()}
            </span>
            <span className="text-xs text-zinc-500 ml-1">명</span>
          </div>
        </div>

        {/* 결제 완료 주문 수 */}
        <div className="bg-[#141417] border border-zinc-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">결제 완료 주문 수</span>
            <div className="p-2 rounded-xl bg-violet-500/10 border border-violet-500/20 text-violet-400">
              <ShoppingBag size={16} />
            </div>
          </div>
          <div>
            <span className="text-2xl font-black text-zinc-100">
              {summary.completedOrdersCount.toLocaleString()}
            </span>
            <span className="text-xs text-zinc-500 ml-1">건</span>
          </div>
        </div>

        {/* 총 결제금액 (취소 금액 제외) */}
        <div className="bg-[#141417] border border-zinc-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">총 결제금액 (취소 제외)</span>
            <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <Coins size={16} />
            </div>
          </div>
          <div>
            <span className="text-2xl font-black text-amber-400">
              {summary.totalRevenue.toLocaleString()}
            </span>
            <span className="text-xs text-zinc-500 ml-1">원</span>
          </div>
        </div>
      </div>

      {/* 2. 최근 7일 일별 주문 건수 & 결제금액 막대 그래프 */}
      <div className="bg-[#141417] border border-zinc-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
          <div className="flex items-center gap-2">
            <TrendingUp size={16} className="text-amber-400" />
            <h3 className="text-sm font-bold text-zinc-200">최근 7일 일별 주문 및 매출 현황</h3>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-zinc-400">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" />
              <span>결제금액</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-zinc-600" />
              <span>주문건수</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-3 pt-6 pb-2 items-end h-56">
          {last7DaysStats.map((day) => {
            const amountPercent = Math.max((day.amount / maxDailyAmount) * 100, 4)
            const countPercent = Math.max((day.count / maxDailyCount) * 100, 4)

            return (
              <div key={day.date} className="flex flex-col items-center h-full justify-end group">
                <div className="text-[10px] text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity mb-1 font-mono text-center">
                  <div>{day.amount.toLocaleString()}원</div>
                  <div className="text-zinc-500">({day.count}건)</div>
                </div>

                <div className="w-full flex items-end justify-center gap-1 sm:gap-1.5 h-36 bg-zinc-900/60 rounded-xl p-1.5 border border-zinc-800/40">
                  {/* 결제금액 막대 */}
                  <div
                    style={{ height: `${day.amount > 0 ? amountPercent : 4}%` }}
                    className={`w-1/2 rounded-lg transition-all ${
                      day.amount > 0 ? 'bg-amber-400 group-hover:bg-amber-300' : 'bg-zinc-800'
                    }`}
                  />
                  {/* 주문건수 막대 */}
                  <div
                    style={{ height: `${day.count > 0 ? countPercent : 4}%` }}
                    className={`w-1/2 rounded-lg transition-all ${
                      day.count > 0 ? 'bg-zinc-500 group-hover:bg-zinc-400' : 'bg-zinc-800'
                    }`}
                  />
                </div>

                <span className="text-[11px] font-mono text-zinc-400 mt-2 font-medium">
                  {day.label}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* 3. 인기 교과목 TOP 10 & 장바구니 많이 담긴 TOP 10 (2열 그리드) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 인기 교과목 TOP 10 */}
        <div className="bg-[#141417] border border-zinc-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-3">
            <Award size={16} className="text-amber-400" />
            <h3 className="text-sm font-bold text-zinc-200">인기 교과목 TOP 10 (주문 많은 순)</h3>
          </div>

          <div className="space-y-2">
            {popularCoursesTop10.length === 0 ? (
              <p className="text-xs text-zinc-500 py-6 text-center">결제 완료된 교과목 데이터가 없습니다.</p>
            ) : (
              popularCoursesTop10.map((c, index) => (
                <div
                  key={c.course_id}
                  className="bg-zinc-900/70 border border-zinc-800/60 rounded-xl p-2.5 flex items-center justify-between text-xs hover:border-zinc-700/80 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center font-bold text-[11px] shrink-0 ${
                        index === 0
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          : index === 1
                          ? 'bg-zinc-700/50 text-zinc-200'
                          : index === 2
                          ? 'bg-amber-800/30 text-amber-500'
                          : 'text-zinc-500'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-zinc-100 truncate">{c.교과목명}</p>
                      <p className="text-[11px] text-zinc-500">{c.담당교수}</p>
                    </div>
                  </div>

                  <div className="text-right shrink-0 space-y-0.5">
                    <div className="font-bold text-zinc-200">
                      <span>{c.orderCount}건</span>
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      정원 대비 <span className="text-amber-400 font-semibold">{c.rate}%</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 장바구니에 많이 담긴 교과목 TOP 10 */}
        <div className="bg-[#141417] border border-zinc-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-3">
            <ShoppingCart size={16} className="text-cyan-400" />
            <h3 className="text-sm font-bold text-zinc-200">장바구니 담긴 교과목 TOP 10</h3>
          </div>

          <div className="space-y-2">
            {topCartCoursesTop10.length === 0 ? (
              <p className="text-xs text-zinc-500 py-6 text-center">현재 장바구니에 담긴 교과목이 없습니다.</p>
            ) : (
              topCartCoursesTop10.map((c, index) => (
                <div
                  key={c.course_id}
                  className="bg-zinc-900/70 border border-zinc-800/60 rounded-xl p-2.5 flex items-center justify-between text-xs hover:border-zinc-700/80 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center font-bold text-[11px] shrink-0 ${
                        index === 0
                          ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                          : index === 1
                          ? 'bg-zinc-700/50 text-zinc-200'
                          : index === 2
                          ? 'bg-cyan-900/30 text-cyan-500'
                          : 'text-zinc-500'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-zinc-100 truncate">{c.교과목명}</p>
                      <p className="text-[11px] text-zinc-500">{c.담당교수}</p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-bold text-cyan-400">{c.cartCount}명</span>
                    <span className="text-[10px] text-zinc-500 ml-1">담음</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* 4. 최근 주문 5건 */}
      <div className="bg-[#141417] border border-zinc-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-3">
          <Clock size={16} className="text-amber-400" />
          <h3 className="text-sm font-bold text-zinc-200">최근 주문 5건</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800/80 text-zinc-500 pb-2">
                <th className="py-2 px-3 font-semibold">주문번호</th>
                <th className="py-2 px-3 font-semibold">사용자</th>
                <th className="py-2 px-3 font-semibold">금액</th>
                <th className="py-2 px-3 font-semibold">상태</th>
                <th className="py-2 px-3 font-semibold text-right">일시 (KST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/40">
              {recentOrders.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-zinc-500">
                    주문 내역이 없습니다.
                  </td>
                </tr>
              ) : (
                recentOrders.map((o) => {
                  const isCompleted = o.status === 'completed'
                  const isCancelled = o.status === 'cancelled'
                  const isPending = o.status === 'pending'

                  return (
                    <tr key={o.id} className="hover:bg-zinc-800/30 transition-colors">
                      <td className="py-3 px-3 font-mono font-medium text-zinc-200">
                        {o.order_number}
                      </td>
                      <td className="py-3 px-3 text-zinc-400 max-w-[180px] truncate">
                        {o.user_email}
                      </td>
                      <td className="py-3 px-3 font-bold text-zinc-100">
                        {o.total_price.toLocaleString()}원
                      </td>
                      <td className="py-3 px-3">
                        {isCompleted && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                            주문완료
                          </span>
                        )}
                        {isCancelled && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-zinc-800 border border-zinc-700 text-zinc-400">
                            주문취소
                          </span>
                        )}
                        {isPending && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-500/15 border border-amber-500/30 text-amber-400">
                            결제대기
                          </span>
                        )}
                        {!isCompleted && !isCancelled && !isPending && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-500/15 border border-rose-500/30 text-rose-400">
                            {o.status}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-zinc-500 text-[11px]">
                        {formatKST(o.created_at)}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. 최근 관리자 활동 10건 (admin_logs) */}
      <div className="bg-[#141417] border border-zinc-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-3">
          <Clock size={16} className="text-amber-400" />
          <h3 className="text-sm font-bold text-zinc-200">최근 관리자 활동 10건</h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800/80 text-zinc-500 pb-2">
                <th className="py-2 px-3 font-semibold">활동 구분</th>
                <th className="py-2 px-3 font-semibold">대상 ID / 번호</th>
                <th className="py-2 px-3 font-semibold">상세 내용</th>
                <th className="py-2 px-3 font-semibold text-right">일시 (KST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/40">
              {!data.recentLogs || data.recentLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-zinc-500">
                    기록된 관리자 활동이 없습니다.
                  </td>
                </tr>
              ) : (
                data.recentLogs.map((log) => {
                  let badge = (
                    <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-zinc-800 text-zinc-300">
                      {log.action}
                    </span>
                  )
                  if (log.action === 'order_cancel') {
                    badge = (
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-500/15 border border-rose-500/30 text-rose-400">
                        주문 취소
                      </span>
                    )
                  } else if (log.action === 'course_update') {
                    badge = (
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-500/15 border border-amber-500/30 text-amber-400">
                        교과목 수정
                      </span>
                    )
                  } else if (log.action === 'user_block') {
                    badge = (
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-violet-500/15 border border-violet-500/30 text-violet-400">
                        계정 상태 변경
                      </span>
                    )
                  }

                  return (
                    <tr key={log.id} className="hover:bg-zinc-800/30 transition-colors">
                      <td className="py-2.5 px-3">{badge}</td>
                      <td className="py-2.5 px-3 font-mono text-zinc-300">{log.target_id || '-'}</td>
                      <td className="py-2.5 px-3 text-zinc-400 font-mono text-[11px]">
                        {JSON.stringify(log.detail || {})}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-zinc-500 text-[11px]">
                        {formatKST(log.created_at)}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
