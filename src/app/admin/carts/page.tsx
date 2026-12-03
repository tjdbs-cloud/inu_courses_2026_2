'use client'

import React, { useEffect, useState } from 'react'
import {
  ShoppingCart,
  TrendingUp,
  Clock,
  User,
  BookOpen,
  Loader2,
  AlertCircle,
  Coins,
  Percent,
  Calendar,
} from 'lucide-react'

interface CartCourseStat {
  course_id: number
  학수번호: string
  교과목명: string
  담당교수: string
  이수구분: string
  학점: number
  수강가격: number
  cart_count: number
  paid_count: number
  conversion_rate: number
}

interface StaleUser {
  id: string
  email: string
  full_name: string
  avatar_url: string | null
  cart_count: number
  oldest_item_at: string
  days_passed: number
}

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

export default function AdminCartsPage() {
  const [cartStats, setCartStats] = useState<CartCourseStat[]>([])
  const [staleUsers, setStaleUsers] = useState<StaleUser[]>([])
  const [loading, setLoading] = useState(true)

  const fetchCartsData = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/carts')
      const json = await res.json()
      if (res.ok && json.ok) {
        setCartStats(json.data.cartStats || [])
        setStaleUsers(json.data.staleUsers || [])
      }
    } catch (err) {
      console.error('Fetch admin carts error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCartsData()
  }, [])

  return (
    <div className="space-y-6 pb-12">
      {/* 상단 헤더 */}
      <div>
        <h2 className="text-xl font-bold text-zinc-100 tracking-tight flex items-center gap-2">
          <ShoppingCart size={20} className="text-cyan-400" />
          <span>장바구니 현황</span>
        </h2>
        <p className="text-xs text-zinc-400">
          교과목별 장바구니 담긴 수, 결제 전환율 및 미결제 사용자 현황을 모니터링합니다.
        </p>
      </div>

      {/* 1. 교과목별 장바구니 담긴 수 & 결제 전환율 */}
      <div className="bg-[#141417] border border-zinc-800 rounded-2xl shadow-xl overflow-hidden space-y-4 p-5">
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
          <div className="flex items-center gap-2">
            <TrendingUp size={16} className="text-cyan-400" />
            <h3 className="text-sm font-bold text-zinc-200">
              교과목별 장바구니 담긴 수 및 결제 전환율
            </h3>
          </div>
          <span className="text-xs text-zinc-500 font-mono">
            총 {cartStats.length}개 과목 관심
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800/80 text-zinc-400">
                <th className="py-2.5 px-3 font-semibold">학수번호</th>
                <th className="py-2.5 px-3 font-semibold">교과목명</th>
                <th className="py-2.5 px-3 font-semibold">담당교수</th>
                <th className="py-2.5 px-3 font-semibold text-right">수강가격</th>
                <th className="py-2.5 px-3 font-semibold text-center">장바구니 담긴 수</th>
                <th className="py-2.5 px-3 font-semibold text-center">결제 완료 수</th>
                <th className="py-2.5 px-3 font-semibold text-right">전환율</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/40">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-zinc-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-cyan-400 mb-2" />
                    <span>장바구니 데이터를 분석하는 중...</span>
                  </td>
                </tr>
              ) : cartStats.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-zinc-500">
                    현재 장바구니에 담긴 교과목이 없습니다.
                  </td>
                </tr>
              ) : (
                cartStats.map((item) => (
                  <tr key={item.course_id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="py-3 px-3 font-mono text-zinc-400 font-medium">
                      {item.학수번호}
                    </td>
                    <td className="py-3 px-3 font-semibold text-zinc-100 max-w-[200px] truncate">
                      {item.교과목명}
                    </td>
                    <td className="py-3 px-3 text-zinc-400">{item.담당교수}</td>
                    <td className="py-3 px-3 text-right font-mono text-zinc-300">
                      {item.수강가격.toLocaleString()}원
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className="font-mono font-bold text-cyan-400">{item.cart_count}명</span>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span className="font-mono font-bold text-amber-400">{item.paid_count}건</span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <span
                        className={`font-mono font-extrabold ${
                          item.conversion_rate >= 50
                            ? 'text-emerald-400'
                            : item.conversion_rate > 0
                            ? 'text-amber-400'
                            : 'text-zinc-500'
                        }`}
                      >
                        {item.conversion_rate}%
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. 장바구니에 담았지만 7일 넘게 결제하지 않은 사용자 목록 */}
      <div className="bg-[#141417] border border-zinc-800 rounded-2xl shadow-xl overflow-hidden space-y-4 p-5">
        <div className="flex items-center justify-between border-b border-zinc-800/80 pb-3">
          <div className="flex items-center gap-2 text-rose-400">
            <Clock size={16} />
            <h3 className="text-sm font-bold text-zinc-200">
              장바구니 7일 이상 미결제 사용자 목록
            </h3>
          </div>
          <span className="text-xs text-rose-400/80 font-bold">
            {staleUsers.length}명 대기 중
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800/80 text-zinc-400">
                <th className="py-2.5 px-3 font-semibold">사용자</th>
                <th className="py-2.5 px-3 font-semibold">이메일</th>
                <th className="py-2.5 px-3 font-semibold text-center">담긴 과목 수</th>
                <th className="py-2.5 px-3 font-semibold">최초 담은 일시</th>
                <th className="py-2.5 px-3 font-semibold text-right">경과 일수</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/40">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-zinc-400">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto text-rose-400 mb-1" />
                    <span>조회 중...</span>
                  </td>
                </tr>
              ) : staleUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-zinc-500">
                    7일 이상 미결제 상태인 사용자가 없습니다.
                  </td>
                </tr>
              ) : (
                staleUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-zinc-800/30 transition-colors">
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-zinc-800 overflow-hidden flex items-center justify-center shrink-0">
                          {u.avatar_url ? (
                            <img src={u.avatar_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-[10px] font-bold text-zinc-400">
                              {u.full_name?.slice(0, 1) || 'U'}
                            </span>
                          )}
                        </div>
                        <span className="font-semibold text-zinc-200">{u.full_name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-zinc-400">{u.email}</td>
                    <td className="py-3 px-3 text-center font-mono font-bold text-cyan-400">
                      {u.cart_count}개
                    </td>
                    <td className="py-3 px-3 font-mono text-zinc-400">
                      {formatKST(u.oldest_item_at)}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-500/15 border border-rose-500/30 text-rose-400">
                        {u.days_passed}일 경과
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
