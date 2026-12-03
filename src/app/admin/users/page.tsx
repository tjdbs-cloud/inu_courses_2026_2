'use client'

import React, { useEffect, useState } from 'react'
import {
  Users,
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  ShieldCheck,
  Loader2,
  X,
  Receipt,
  ShoppingCart,
  Calendar,
  Clock,
  Coins,
  AlertCircle,
  ExternalLink,
} from 'lucide-react'

interface AdminUser {
  id: string
  email: string
  full_name: string
  avatar_url: string | null
  provider: string
  created_at: string
  last_sign_in_at: string
  is_blocked: boolean
  completed_orders_count: number
  total_spent: number
  cart_count: number
}

interface UserDetailData {
  user: any
  orders: any[]
  cartItems: any[]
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

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [sortBy, setSortBy] = useState<'created_at' | 'total_spent'>('created_at')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  // Drawer 상태
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null)
  const [detailData, setDetailData] = useState<UserDetailData | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [blockLoading, setBlockLoading] = useState(false)

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const url = `/api/admin/users?query=${encodeURIComponent(query)}&sortBy=${sortBy}&page=${page}`
      const res = await fetch(url)
      const json = await res.json()
      if (res.ok && json.ok) {
        setUsers(json.data.users)
        setTotalPages(json.data.pagination.totalPages)
        setTotalCount(json.data.pagination.totalCount)
      }
    } catch (err) {
      console.error('Fetch users error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [page, sortBy])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
    fetchUsers()
  }

  // Drawer 상세 조회
  const openUserDrawer = async (userId: string) => {
    setSelectedUserId(userId)
    setDetailLoading(true)
    setDetailData(null)
    try {
      const res = await fetch(`/api/admin/users/${userId}`)
      const json = await res.json()
      if (res.ok && json.ok) {
        setDetailData(json.data)
      }
    } catch (err) {
      console.error('Fetch user detail error:', err)
    } finally {
      setDetailLoading(false)
    }
  }

  // 계정 정지 / 해제 토글
  const toggleBlockStatus = async () => {
    if (!detailData?.user) return
    const currentBlocked = !!detailData.user.is_blocked
    const targetBlocked = !currentBlocked

    const confirmMsg = targetBlocked
      ? '해당 사용자를 정지하시겠습니까? 정지된 사용자는 장바구니 담기 및 결제가 차단됩니다.'
      : '해당 사용자의 정지를 해제하시겠습니까?'

    if (!window.confirm(confirmMsg)) return

    setBlockLoading(true)
    try {
      const res = await fetch(`/api/admin/users/${detailData.user.id}/block`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_blocked: targetBlocked }),
      })
      const json = await res.json()
      if (res.ok && json.ok) {
        setDetailData((prev) =>
          prev ? { ...prev, user: { ...prev.user, is_blocked: targetBlocked } } : null
        )
        setUsers((prev) =>
          prev.map((u) => (u.id === detailData.user.id ? { ...u, is_blocked: targetBlocked } : u))
        )
      } else {
        alert(json.message || '상태 변경에 실패했습니다.')
      }
    } catch {
      alert('요청 중 오류가 발생했습니다.')
    } finally {
      setBlockLoading(false)
    }
  }

  return (
    <div className="space-y-6 pb-12">
      {/* 상단 헤더 & 검색/정렬 */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-zinc-100 tracking-tight flex items-center gap-2">
            <Users size={20} className="text-amber-400" />
            <span>사용자 관리</span>
          </h2>
          <p className="text-xs text-zinc-400">
            총 <span className="text-zinc-200 font-bold">{totalCount}</span>명의 사용자가 등록되어 있습니다.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          {/* 정렬 버튼 */}
          <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 p-1 rounded-xl">
            <button
              onClick={() => {
                setSortBy('created_at')
                setPage(1)
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                sortBy === 'created_at'
                  ? 'bg-zinc-800 text-zinc-100 font-bold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              가입일순
            </button>
            <button
              onClick={() => {
                setSortBy('total_spent')
                setPage(1)
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                sortBy === 'total_spent'
                  ? 'bg-zinc-800 text-zinc-100 font-bold'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              결제금액순
            </button>
          </div>

          {/* 검색 폼 */}
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="이름 또는 이메일 검색"
              className="w-full sm:w-60 pl-8 pr-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-xs text-zinc-100 placeholder-zinc-500"
            />
            <Search size={14} className="absolute left-2.5 text-zinc-500" />
          </form>
        </div>
      </div>

      {/* 사용자 표 */}
      <div className="bg-[#141417] border border-zinc-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800/80 bg-zinc-900/40 text-zinc-400">
                <th className="py-3 px-4 font-semibold">사용자</th>
                <th className="py-3 px-4 font-semibold">이메일</th>
                <th className="py-3 px-4 font-semibold">가입일</th>
                <th className="py-3 px-4 font-semibold">마지막 활동</th>
                <th className="py-3 px-4 font-semibold text-center">결제 주문수</th>
                <th className="py-3 px-4 font-semibold text-right">총 결제금액</th>
                <th className="py-3 px-4 font-semibold text-center">장바구니</th>
                <th className="py-3 px-4 font-semibold text-center">상태</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/40">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-zinc-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-amber-500 mb-2" />
                    <span>사용자 목록을 불러오는 중...</span>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-zinc-500">
                    일치하는 사용자가 없습니다.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr
                    key={u.id}
                    onClick={() => openUserDrawer(u.id)}
                    className="hover:bg-zinc-800/40 transition-colors cursor-pointer group"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700/80 overflow-hidden shrink-0 flex items-center justify-center">
                          {u.avatar_url ? (
                            <img src={u.avatar_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-xs font-bold text-zinc-400">
                              {u.full_name?.slice(0, 1) || 'U'}
                            </span>
                          )}
                        </div>
                        <span className="font-semibold text-zinc-100 group-hover:text-amber-400 transition-colors">
                          {u.full_name}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-zinc-400 font-mono">{u.email}</td>
                    <td className="py-3 px-4 text-zinc-400 font-mono">{formatKST(u.created_at)}</td>
                    <td className="py-3 px-4 text-zinc-500 font-mono">{formatKST(u.last_sign_in_at)}</td>
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full bg-zinc-800 font-mono font-bold text-zinc-200">
                        {u.completed_orders_count}건
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-amber-400 font-mono">
                      {u.total_spent.toLocaleString()}원
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className="text-zinc-400 font-mono">{u.cart_count}개</span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      {u.is_blocked ? (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-500/15 border border-rose-500/30 text-rose-400">
                          정지됨
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                          정상
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* 페이지네이션 */}
        <div className="flex items-center justify-between p-4 border-t border-zinc-800/80 bg-zinc-900/30 text-xs text-zinc-400">
          <span>
            {totalCount > 0 ? `${(page - 1) * 20 + 1}-${Math.min(page * 20, totalCount)} / 총 ${totalCount}명` : '0명'}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              disabled={page <= 1 || loading}
              className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="px-2 font-mono font-semibold text-zinc-200">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              disabled={page >= totalPages || loading}
              className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* 오른쪽 상세 패널 (Drawer) */}
      {selectedUserId && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={() => setSelectedUserId(null)}
          />

          <div className="relative w-full max-w-lg bg-[#141417] border-l border-zinc-800 shadow-2xl h-full flex flex-col z-10 animate-in slide-in-from-right duration-200">
            {/* 드로어 헤더 */}
            <div className="p-5 border-b border-zinc-800/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users size={18} className="text-amber-400" />
                <h3 className="text-base font-bold text-zinc-100">사용자 상세 정보</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUserId(null)}
                className="text-zinc-500 hover:text-zinc-300 p-1.5 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* 드로어 본문 */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {detailLoading || !detailData ? (
                <div className="py-20 text-center text-zinc-400">
                  <Loader2 className="w-8 h-8 animate-spin mx-auto text-amber-500 mb-2" />
                  <p className="text-xs">상세 정보를 불러오는 중입니다...</p>
                </div>
              ) : (
                <>
                  {/* 1. 기본 프로필 카드 */}
                  <div className="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-zinc-800 border border-zinc-700 overflow-hidden flex items-center justify-center">
                          {detailData.user.avatar_url ? (
                            <img src={detailData.user.avatar_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-base font-bold text-zinc-400">
                              {detailData.user.full_name?.slice(0, 1) || 'U'}
                            </span>
                          )}
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-zinc-100">
                            {detailData.user.full_name || '이름 없음'}
                          </h4>
                          <p className="text-xs text-zinc-400 font-mono">{detailData.user.email}</p>
                        </div>
                      </div>

                      {/* 계정 정지 토글 버튼 */}
                      <button
                        type="button"
                        onClick={toggleBlockStatus}
                        disabled={blockLoading}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm ${
                          detailData.user.is_blocked
                            ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30'
                            : 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 border border-rose-500/30'
                        }`}
                      >
                        {blockLoading ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : detailData.user.is_blocked ? (
                          <ShieldCheck size={13} />
                        ) : (
                          <ShieldAlert size={13} />
                        )}
                        <span>{detailData.user.is_blocked ? '정지 해제' : '계정 정지'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-zinc-800/80 text-zinc-400">
                      <div>
                        <span className="text-zinc-500 block text-[11px]">가입일시</span>
                        <span className="font-mono text-zinc-300">{formatKST(detailData.user.created_at)}</span>
                      </div>
                      <div>
                        <span className="text-zinc-500 block text-[11px]">계정 상태</span>
                        <span
                          className={`font-semibold ${
                            detailData.user.is_blocked ? 'text-rose-400' : 'text-emerald-400'
                          }`}
                        >
                          {detailData.user.is_blocked ? '정지됨' : '정상 이용 중'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 2. 주문 내역 목록 (사용자 주문 삭제 기능은 비활성화) */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                      <Receipt size={14} className="text-amber-400" />
                      <span>주문 내역 ({detailData.orders.length}건)</span>
                    </h4>

                    {detailData.orders.length === 0 ? (
                      <p className="text-xs text-zinc-500 py-3 text-center bg-zinc-900/40 rounded-xl border border-zinc-800/40">
                        주문 내역이 없습니다.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                        {detailData.orders.map((o) => (
                          <div
                            key={o.id}
                            className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3 text-xs space-y-1.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-mono font-bold text-zinc-200">{o.order_number}</span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  o.status === 'completed'
                                    ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400'
                                    : o.status === 'cancelled'
                                    ? 'bg-zinc-800 border border-zinc-700 text-zinc-400'
                                    : 'bg-amber-500/15 border border-amber-500/30 text-amber-400'
                                }`}
                              >
                                {o.status === 'completed' ? '완료' : o.status === 'cancelled' ? '취소' : o.status}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-zinc-400 text-[11px]">
                              <span>{o.order_items?.length || 0}개 과목 · {o.total_credits}학점</span>
                              <span className="font-bold text-amber-400">
                                {o.total_price.toLocaleString()}원
                              </span>
                            </div>
                            <div className="text-[10px] text-zinc-500 font-mono text-right">
                              {formatKST(o.created_at)}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 3. 현재 장바구니 과목 목록 */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                      <ShoppingCart size={14} className="text-cyan-400" />
                      <span>현재 장바구니 ({detailData.cartItems.length}개)</span>
                    </h4>

                    {detailData.cartItems.length === 0 ? (
                      <p className="text-xs text-zinc-500 py-3 text-center bg-zinc-900/40 rounded-xl border border-zinc-800/40">
                        장바구니가 비어 있습니다.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {detailData.cartItems.map((ci) => {
                          const course = ci.course
                          return (
                            <div
                              key={ci.id}
                              className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3 text-xs flex items-center justify-between"
                            >
                              <div className="min-w-0">
                                <p className="font-bold text-zinc-200 truncate">
                                  {course?.교과목명 || `과목코드 #${ci.course_id}`}
                                </p>
                                <p className="text-[11px] text-zinc-500">
                                  {course?.담당교수 || '교수 미지정'} · {course?.학점 || 0}학점
                                </p>
                              </div>
                              <span className="font-bold text-zinc-300 shrink-0">
                                {(course?.수강가격 || 0).toLocaleString()}원
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
