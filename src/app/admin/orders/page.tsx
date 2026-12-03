'use client'

import React, { useEffect, useState } from 'react'
import {
  CreditCard,
  Search,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  X,
  Receipt,
  BookOpen,
  AlertCircle,
  Ban,
  Clock,
  ShieldAlert,
} from 'lucide-react'

interface AdminOrder {
  id: string
  order_number: string
  user_id: string
  user_email: string
  user_name: string
  rep_title: string
  total_count: number
  total_credits: number
  total_price: number
  payment_method: string
  payment_key: string | null
  status: string
  fail_reason: string | null
  cancel_reason: string | null
  cancelled_by: string | null
  paid_at: string | null
  cancelled_at: string | null
  created_at: string
  order_items: any[]
}

function formatKST(dateStr: string | null): string {
  if (!dateStr) return '-'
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

function maskPaymentKey(key: string | null): string {
  if (!key) return '-'
  if (key.length <= 6) return key + '***'
  return key.slice(0, 6) + '***'
}

const statusTabs = [
  { id: 'all', label: '전체' },
  { id: 'pending', label: '결제대기' },
  { id: 'completed', label: '주문완료' },
  { id: 'failed', label: '실패' },
  { id: 'cancelled', label: '취소' },
]

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [allFilteredOrders, setAllFilteredOrders] = useState<AdminOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  // 상세 모달
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null)

  // 관리자 취소 모달
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false)
  const [cancelReasonInput, setCancelReasonInput] = useState('')
  const [cancelLoading, setCancelLoading] = useState(false)

  const fetchOrders = async () => {
    setLoading(true)
    try {
      const url = `/api/admin/orders?status=${statusFilter}&startDate=${startDate}&endDate=${endDate}&query=${encodeURIComponent(
        query
      )}&page=${page}`
      const res = await fetch(url)
      const json = await res.json()
      if (res.ok && json.ok) {
        setOrders(json.data.orders)
        setAllFilteredOrders(json.data.allFilteredOrders || [])
        setTotalPages(json.data.pagination.totalPages)
        setTotalCount(json.data.pagination.totalCount)
      }
    } catch (err) {
      console.error('Fetch admin orders error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [statusFilter, startDate, endDate, page])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
    fetchOrders()
  }

  // CSV 다운로드 (UTF-8 BOM 포함)
  const handleDownloadCSV = () => {
    if (allFilteredOrders.length === 0) {
      alert('내려받을 주문 데이터가 없습니다.')
      return
    }

    const headers = [
      '주문번호',
      '사용자이메일',
      '대표과목명',
      '총과목수',
      '총학점',
      '결제금액',
      '결제수단',
      '상태',
      '주문일시(KST)',
      '결제일시(KST)',
      '취소일시(KST)',
      '취소주체',
      '취소사유',
      '실패사유',
    ]

    const rows = allFilteredOrders.map((o) => [
      `"${o.order_number}"`,
      `"${o.user_email}"`,
      `"${o.rep_title.replace(/"/g, '""')}"`,
      o.total_count,
      o.total_credits,
      o.total_price,
      `"${o.payment_method}"`,
      `"${o.status}"`,
      `"${formatKST(o.created_at)}"`,
      `"${formatKST(o.paid_at)}"`,
      `"${formatKST(o.cancelled_at)}"`,
      `"${o.cancelled_by || '-'}"`,
      `"${(o.cancel_reason || '').replace(/"/g, '""')}"`,
      `"${(o.fail_reason || '').replace(/"/g, '""')}"`,
    ])

    const csvContent =
      '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `주문결제목록_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // 관리자 결제 취소 요청
  const handleAdminCancelOrder = async () => {
    if (!selectedOrder) return
    if (!cancelReasonInput.trim()) {
      alert('취소 사유를 입력해 주세요.')
      return
    }

    setCancelLoading(true)
    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: cancelReasonInput.trim() }),
      })
      const json = await res.json()
      if (res.ok && json.ok) {
        alert('관리자 결제 취소가 완료되었습니다.')
        setIsCancelModalOpen(false)
        setCancelReasonInput('')
        setSelectedOrder((prev) =>
          prev
            ? {
                ...prev,
                status: 'cancelled',
                cancelled_at: new Date().toISOString(),
                cancelled_by: 'admin',
                cancel_reason: cancelReasonInput.trim(),
              }
            : null
        )
        fetchOrders()
      } else {
        alert(json.message || '취소 처리에 실패했습니다.')
      }
    } catch {
      alert('취소 요청 중 오류가 발생했습니다.')
    } finally {
      setCancelLoading(false)
    }
  }

  return (
    <div className="space-y-6 pb-12">
      {/* 상단 헤더 & CSV 다운로드 */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-zinc-100 tracking-tight flex items-center gap-2">
            <CreditCard size={20} className="text-amber-400" />
            <span>주문·결제 관리</span>
          </h2>
          <p className="text-xs text-zinc-400">
            총 <span className="text-zinc-200 font-bold">{totalCount}</span>건의 주문 내역이 조회되었습니다.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadCSV}
          className="flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-200 transition-colors cursor-pointer shadow-sm shrink-0"
        >
          <Download size={14} className="text-amber-400" />
          <span>CSV 내려받기</span>
        </button>
      </div>

      {/* 필터 탭 & 기간 & 검색창 */}
      <div className="bg-[#141417] border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-3">
        {/* 필터 탭 */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-zinc-800/80 pb-3">
          {statusTabs.map((tab) => {
            const isActive = statusFilter === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id)
                  setPage(1)
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-zinc-800 text-amber-400 border border-zinc-700 shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* 기간 및 검색 바 */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pt-1">
          {/* 기간 필터 */}
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Calendar size={14} className="text-zinc-500 shrink-0" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value)
                setPage(1)
              }}
              className="px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs focus:outline-none"
            />
            <span>~</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value)
                setPage(1)
              }}
              className="px-2.5 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs focus:outline-none"
            />
            {(startDate || endDate) && (
              <button
                type="button"
                onClick={() => {
                  setStartDate('')
                  setEndDate('')
                  setPage(1)
                }}
                className="text-[11px] text-zinc-500 hover:text-zinc-300 ml-1 underline cursor-pointer"
              >
                초기화
              </button>
            )}
          </div>

          {/* 검색 폼 */}
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="주문번호 또는 사용자 이메일"
              className="w-full md:w-64 pl-8 pr-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-xs text-zinc-100 placeholder-zinc-500"
            />
            <Search size={14} className="absolute left-2.5 text-zinc-500" />
          </form>
        </div>
      </div>

      {/* 주문 목록 표 */}
      <div className="bg-[#141417] border border-zinc-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800/80 bg-zinc-900/40 text-zinc-400">
                <th className="py-3 px-4 font-semibold">주문번호</th>
                <th className="py-3 px-4 font-semibold">사용자</th>
                <th className="py-3 px-4 font-semibold">주문 과목</th>
                <th className="py-3 px-4 font-semibold text-center">총 학점</th>
                <th className="py-3 px-4 font-semibold text-right">결제금액</th>
                <th className="py-3 px-4 font-semibold text-center">결제수단</th>
                <th className="py-3 px-4 font-semibold text-center">상태</th>
                <th className="py-3 px-4 font-semibold text-right">주문일시</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/40">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-zinc-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-amber-500 mb-2" />
                    <span>주문 목록을 불러오는 중...</span>
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-zinc-500">
                    조회된 주문 내역이 없습니다.
                  </td>
                </tr>
              ) : (
                orders.map((o) => {
                  const isCompleted = o.status === 'completed'
                  const isCancelled = o.status === 'cancelled'
                  const isPending = o.status === 'pending'
                  const isFailed = o.status === 'failed'

                  return (
                    <tr
                      key={o.id}
                      onClick={() => setSelectedOrder(o)}
                      className="hover:bg-zinc-800/40 transition-colors cursor-pointer group"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-zinc-200 group-hover:text-amber-400 transition-colors">
                        {o.order_number}
                      </td>
                      <td className="py-3 px-4 text-zinc-400 max-w-[160px] truncate font-mono">
                        {o.user_email}
                      </td>
                      <td className="py-3 px-4 text-zinc-200 max-w-[200px] truncate">
                        {o.rep_title}
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-zinc-300">
                        {o.total_credits}학점
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-amber-400 font-mono">
                        {o.total_price.toLocaleString()}원
                      </td>
                      <td className="py-3 px-4 text-center text-zinc-400">
                        {o.payment_method || '-'}
                      </td>
                      <td className="py-3 px-4 text-center">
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
                        {isFailed && (
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-500/15 border border-rose-500/30 text-rose-400">
                            실패
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right text-zinc-500 font-mono text-[11px]">
                        {formatKST(o.created_at)}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 페이지네이션 */}
        <div className="flex items-center justify-between p-4 border-t border-zinc-800/80 bg-zinc-900/30 text-xs text-zinc-400">
          <span>
            {totalCount > 0 ? `${(page - 1) * 20 + 1}-${Math.min(page * 20, totalCount)} / 총 ${totalCount}건` : '0건'}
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

      {/* 주문 상세 모달 */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => setSelectedOrder(null)}
          />

          <div className="relative w-full max-w-xl bg-[#141417] border border-zinc-800 rounded-2xl p-6 shadow-2xl z-10 space-y-5 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            {/* 모달 헤더 */}
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80">
              <div className="flex items-center gap-2">
                <Receipt size={18} className="text-amber-400" />
                <div>
                  <h3 className="text-sm font-bold text-zinc-100">주문 상세 정보</h3>
                  <p className="text-[11px] text-zinc-400 font-mono">{selectedOrder.order_number}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="text-zinc-500 hover:text-zinc-300 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* 결제 및 주문 정보 그리드 */}
            <div className="bg-zinc-900/70 border border-zinc-800 rounded-xl p-4 grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-zinc-500 block text-[11px]">사용자 이메일</span>
                <span className="font-mono text-zinc-200">{selectedOrder.user_email}</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[11px]">주문 상태</span>
                <span className="font-bold text-amber-400 uppercase">{selectedOrder.status}</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[11px]">총 결제금액</span>
                <span className="font-bold text-zinc-100 text-sm">
                  {selectedOrder.total_price.toLocaleString()}원
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[11px]">결제수단</span>
                <span className="text-zinc-300">{selectedOrder.payment_method || '-'}</span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[11px]">결제키 (paymentKey)</span>
                <span className="font-mono text-zinc-400">
                  {maskPaymentKey(selectedOrder.payment_key)}
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[11px]">주문일시 (KST)</span>
                <span className="font-mono text-zinc-400">{formatKST(selectedOrder.created_at)}</span>
              </div>
              {selectedOrder.paid_at && (
                <div>
                  <span className="text-zinc-500 block text-[11px]">결제일시 (KST)</span>
                  <span className="font-mono text-emerald-400">{formatKST(selectedOrder.paid_at)}</span>
                </div>
              )}
              {selectedOrder.cancelled_at && (
                <div>
                  <span className="text-zinc-500 block text-[11px]">취소일시 (KST)</span>
                  <span className="font-mono text-rose-400">
                    {formatKST(selectedOrder.cancelled_at)} ({selectedOrder.cancelled_by === 'admin' ? '관리자' : '사용자'})
                  </span>
                </div>
              )}
              {selectedOrder.cancel_reason && (
                <div className="col-span-2 pt-1 border-t border-zinc-800">
                  <span className="text-zinc-500 block text-[11px]">취소 사유</span>
                  <span className="text-zinc-300">{selectedOrder.cancel_reason}</span>
                </div>
              )}
              {selectedOrder.fail_reason && (
                <div className="col-span-2 pt-1 border-t border-zinc-800">
                  <span className="text-zinc-500 block text-[11px]">실패 사유</span>
                  <span className="text-rose-400">{selectedOrder.fail_reason}</span>
                </div>
              )}
            </div>

            {/* 교과목 스냅샷 목록 */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                <BookOpen size={14} className="text-zinc-500" />
                <span>주문 교과목 스냅샷 ({selectedOrder.order_items?.length || 0}개)</span>
              </h4>

              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {(selectedOrder.order_items || []).map((item) => (
                  <div
                    key={item.id}
                    className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-2.5 flex items-center justify-between text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {item.이수구분 && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] bg-zinc-800 text-zinc-300 border border-zinc-700">
                            {item.이수구분}
                          </span>
                        )}
                        <span className="font-bold text-zinc-100 truncate">{item.교과목명}</span>
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        {item.담당교수 || '교수 미지정'} · {item.학점}학점 · {item.시간표 || '시간 미지정'}
                      </div>
                    </div>
                    <span className="font-bold text-zinc-200 shrink-0">
                      {(item.수강가격 ?? 0).toLocaleString()}원
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 관리자 결제 취소 액션 버튼 (completed 상태일 때만 노출) */}
            {selectedOrder.status === 'completed' && (
              <div className="pt-2 border-t border-zinc-800/80 flex justify-end">
                <button
                  type="button"
                  onClick={() => setIsCancelModalOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
                >
                  <Ban size={14} />
                  <span>관리자 결제 취소</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 관리자 취소 사유 입력 모달 */}
      {isCancelModalOpen && selectedOrder && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setIsCancelModalOpen(false)}
          />

          <div className="relative w-full max-w-sm bg-[#18181b] border border-zinc-800 rounded-2xl p-5 shadow-2xl z-10 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-zinc-800/80">
              <div className="flex items-center gap-2 text-rose-400">
                <ShieldAlert size={18} />
                <h4 className="text-sm font-bold text-zinc-100">관리자 취소 확인</h4>
              </div>
              <button
                type="button"
                onClick={() => setIsCancelModalOpen(false)}
                className="text-zinc-500 hover:text-zinc-300 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs text-zinc-300">
                주문번호 <span className="font-mono font-bold text-amber-400">{selectedOrder.order_number}</span>을
                취소합니다. 토스페이먼츠 승인 결제가 즉시 취소 처리됩니다.
              </p>
              <label className="text-[11px] text-zinc-400 font-medium block">
                취소 사유 입력 <span className="text-rose-400">*</span>
              </label>
              <textarea
                value={cancelReasonInput}
                onChange={(e) => setCancelReasonInput(e.target.value)}
                placeholder="예: 관리자 직권 취소, 학사 일정 변경 등"
                rows={3}
                className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-xs text-zinc-100 placeholder-zinc-600 resize-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsCancelModalOpen(false)}
                disabled={cancelLoading}
                className="flex-1 py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-400 transition-colors cursor-pointer"
              >
                닫기
              </button>
              <button
                type="button"
                onClick={handleAdminCancelOrder}
                disabled={cancelLoading}
                className="flex-1 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors cursor-pointer shadow-sm flex items-center justify-center gap-1.5"
              >
                {cancelLoading ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    <span>취소 처리 중...</span>
                  </>
                ) : (
                  <span>취소 확정</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
