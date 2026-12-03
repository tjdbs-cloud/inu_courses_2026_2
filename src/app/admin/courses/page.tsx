'use client'

import React, { useEffect, useState } from 'react'
import {
  BookOpen,
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Loader2,
  X,
  AlertCircle,
  Eye,
  EyeOff,
  Coins,
  Users,
  CheckCircle2,
} from 'lucide-react'
import { COURSE_CATEGORIES } from '@/constants/courseCategories'

interface AdminCourseItem {
  순번: number
  학수번호: string
  교과목명: string
  이수구분: string
  이수영역: string
  담당교수: string
  학점: number
  정원: number
  수강가격: number
  단가: number
  '시간표(교시)'?: string
  '시간표(시간)'?: string
  enrolled_count: number
  is_visible: boolean
  is_closed: boolean
}

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<AdminCourseItem[]>([])
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState('')
  const [area, setArea] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

  // 수정 모달 상태
  const [editingCourse, setEditingCourse] = useState<AdminCourseItem | null>(null)
  const [formProfessor, setFormProfessor] = useState('')
  const [formTimetablePeriod, setFormTimetablePeriod] = useState('')
  const [formTimetableTime, setFormTimetableTime] = useState('')
  const [formCapacity, setFormCapacity] = useState<number>(40)
  const [formUnitPrice, setFormUnitPrice] = useState<number>(0)
  const [formPrice, setFormPrice] = useState<number>(0)
  const [formIsVisible, setFormIsVisible] = useState<boolean>(true)
  const [saveLoading, setSaveLoading] = useState(false)

  const fetchCourses = async () => {
    setLoading(true)
    try {
      const url = `/api/admin/courses?category=${encodeURIComponent(category)}&area=${encodeURIComponent(
        area
      )}&query=${encodeURIComponent(query)}&page=${page}`
      const res = await fetch(url)
      const json = await res.json()
      if (res.ok && json.ok) {
        setCourses(json.data.courses)
        setTotalPages(json.data.pagination.totalPages)
        setTotalCount(json.data.pagination.totalCount)
      }
    } catch (err) {
      console.error('Fetch admin courses error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCourses()
  }, [category, area, page])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
    fetchCourses()
  }

  // 수정 모달 열기
  const openEditModal = (c: AdminCourseItem) => {
    setEditingCourse(c)
    setFormProfessor(c.담당교수 || '')
    setFormTimetablePeriod(c['시간표(교시)'] || '')
    setFormTimetableTime(c['시간표(시간)'] || '')
    setFormCapacity(c.정원 || 40)
    setFormUnitPrice(c.단가 || 0)
    setFormPrice(c.수강가격 || 0)
    setFormIsVisible(c.is_visible !== false)
  }

  // 수정 저장 요청
  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingCourse) return

    setSaveLoading(true)
    try {
      const res = await fetch(`/api/admin/courses/${editingCourse.순번}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          담당교수: formProfessor,
          '시간표(교시)': formTimetablePeriod,
          '시간표(시간)': formTimetableTime,
          정원: formCapacity,
          단가: formUnitPrice,
          수강가격: formPrice,
          is_visible: formIsVisible,
        }),
      })

      const json = await res.json()
      if (res.ok && json.ok) {
        alert('교과목 정보가 성공적으로 수정되었습니다.')
        setEditingCourse(null)
        fetchCourses()
      } else {
        alert(json.message || '수정에 실패했습니다.')
      }
    } catch {
      alert('요청 중 오류가 발생했습니다.')
    } finally {
      setSaveLoading(false)
    }
  }

  // 현재 선택된 이수구분에 따른 이수영역 옵션 목록
  const currentCategoryObj = COURSE_CATEGORIES.find((c) => c.name === category)
  const availableAreas = currentCategoryObj ? currentCategoryObj.areas : []

  return (
    <div className="space-y-6 pb-12">
      {/* 상단 헤더 */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-zinc-100 tracking-tight flex items-center gap-2">
            <BookOpen size={20} className="text-amber-400" />
            <span>교과목 관리</span>
          </h2>
          <p className="text-xs text-zinc-400">
            총 <span className="text-zinc-200 font-bold">{totalCount}</span>개의 교과목이 등록되어 있습니다.
          </p>
        </div>
      </div>

      {/* 필터 & 검색 바 */}
      <div className="bg-[#141417] border border-zinc-800 rounded-2xl p-4 shadow-xl space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* 이수구분 & 이수영역 드롭다운 */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value)
                setArea('')
                setPage(1)
              }}
              className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs focus:outline-none cursor-pointer"
            >
              <option value="">이수구분 전체</option>
              {COURSE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={area}
              onChange={(e) => {
                setArea(e.target.value)
                setPage(1)
              }}
              disabled={!category}
              className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs focus:outline-none disabled:opacity-40 cursor-pointer"
            >
              <option value="">이수영역 전체</option>
              {availableAreas.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>

            {(category || area) && (
              <button
                type="button"
                onClick={() => {
                  setCategory('')
                  setArea('')
                  setPage(1)
                }}
                className="text-[11px] text-zinc-500 hover:text-zinc-300 underline cursor-pointer ml-1"
              >
                필터 초기화
              </button>
            )}
          </div>

          {/* 검색 폼 */}
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="교과목명, 담당교수 또는 학수번호"
              className="w-full md:w-64 pl-8 pr-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-xs text-zinc-100 placeholder-zinc-500"
            />
            <Search size={14} className="absolute left-2.5 text-zinc-500" />
          </form>
        </div>
      </div>

      {/* 교과목 목록 표 */}
      <div className="bg-[#141417] border border-zinc-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800/80 bg-zinc-900/40 text-zinc-400">
                <th className="py-3 px-3.5 font-semibold">학수번호</th>
                <th className="py-3 px-3.5 font-semibold">교과목명</th>
                <th className="py-3 px-3.5 font-semibold">이수구분</th>
                <th className="py-3 px-3.5 font-semibold">이수영역</th>
                <th className="py-3 px-3.5 font-semibold">담당교수</th>
                <th className="py-3 px-3.5 font-semibold text-center">학점</th>
                <th className="py-3 px-3.5 font-semibold text-center">정원</th>
                <th className="py-3 px-3.5 font-semibold text-center">신청인원</th>
                <th className="py-3 px-3.5 font-semibold text-right">수강가격</th>
                <th className="py-3 px-3.5 font-semibold text-center">노출여부</th>
                <th className="py-3 px-3.5 font-semibold text-center">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/40">
              {loading ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-zinc-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-amber-500 mb-2" />
                    <span>과목 목록을 불러오는 중...</span>
                  </td>
                </tr>
              ) : courses.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-zinc-500">
                    일치하는 교과목이 없습니다.
                  </td>
                </tr>
              ) : (
                courses.map((c) => (
                  <tr key={c.순번} className="hover:bg-zinc-800/40 transition-colors">
                    <td className="py-3 px-3.5 font-mono text-zinc-400 font-medium">{c.학수번호}</td>
                    <td className="py-3 px-3.5 font-semibold text-zinc-100 max-w-[180px] truncate">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate">{c.교과목명}</span>
                        {c.is_closed && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-rose-500/20 text-rose-400 border border-rose-500/30 shrink-0">
                            마감
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3.5 text-zinc-300">{c.이수구분}</td>
                    <td className="py-3 px-3.5 text-zinc-400">{c.이수영역 || '-'}</td>
                    <td className="py-3 px-3.5 text-zinc-300">{c.담당교수 || '-'}</td>
                    <td className="py-3 px-3.5 text-center font-mono text-zinc-300">{c.학점}학점</td>
                    <td className="py-3 px-3.5 text-center font-mono text-zinc-300">{c.정원}명</td>
                    <td className="py-3 px-3.5 text-center">
                      <span
                        className={`font-mono font-bold ${
                          c.is_closed ? 'text-rose-400' : 'text-amber-400'
                        }`}
                      >
                        {c.enrolled_count}명
                      </span>
                    </td>
                    <td className="py-3 px-3.5 text-right font-mono font-bold text-zinc-200">
                      {(c.수강가격 ?? 0).toLocaleString()}원
                    </td>
                    <td className="py-3 px-3.5 text-center">
                      {c.is_visible ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-semibold">
                          <Eye size={12} />
                          <span>노출</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 font-semibold">
                          <EyeOff size={12} />
                          <span>숨김</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => openEditModal(c)}
                        className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors cursor-pointer text-[11px] font-medium flex items-center justify-center gap-1 mx-auto"
                      >
                        <Edit2 size={11} />
                        <span>수정</span>
                      </button>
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
            {totalCount > 0 ? `${(page - 1) * 20 + 1}-${Math.min(page * 20, totalCount)} / 총 ${totalCount}개` : '0개'}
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

      {/* 교과목 수정 모달 */}
      {editingCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => !saveLoading && setEditingCourse(null)}
          />

          <div className="relative w-full max-w-md bg-[#18181b] border border-zinc-800 rounded-2xl p-6 shadow-2xl z-10 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80">
              <div>
                <h3 className="text-sm font-bold text-zinc-100">교과목 정보 수정</h3>
                <p className="text-[11px] text-zinc-400 font-semibold truncate max-w-[280px]">
                  {editingCourse.교과목명} ({editingCourse.학수번호})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCourse(null)}
                disabled={saveLoading}
                className="text-zinc-500 hover:text-zinc-300 cursor-pointer disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>

            {/* 가격 변경 안내 알림 */}
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[11px] space-y-0.5">
              <div className="flex items-center gap-1 font-bold">
                <AlertCircle size={13} />
                <span>안내 사항</span>
              </div>
              <p className="text-amber-300/80">
                수강가격을 변경하더라도 기존에 결제 완료된 주문(스냅샷)의 금액은 소급 적용되지 않습니다.
              </p>
            </div>

            <form onSubmit={handleSaveCourse} className="space-y-3.5 text-xs">
              {/* 담당교수 */}
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-zinc-400">담당교수</label>
                <input
                  type="text"
                  value={formProfessor}
                  onChange={(e) => setFormProfessor(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-zinc-100 text-xs"
                />
              </div>

              {/* 시간표 (교시 / 시간) */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-zinc-400">시간표(교시)</label>
                  <input
                    type="text"
                    value={formTimetablePeriod}
                    onChange={(e) => setFormTimetablePeriod(e.target.value)}
                    placeholder="예: 월1,2 수3"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-zinc-100 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-zinc-400">시간표(시간)</label>
                  <input
                    type="text"
                    value={formTimetableTime}
                    onChange={(e) => setFormTimetableTime(e.target.value)}
                    placeholder="예: 월 09:00~10:15"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-zinc-100 text-xs"
                  />
                </div>
              </div>

              {/* 정원 & 학점당 단가 */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-zinc-400">정원 (명)</label>
                  <input
                    type="number"
                    min="1"
                    value={formCapacity}
                    onChange={(e) => setFormCapacity(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-zinc-100 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-zinc-400">학점당 단가 (원)</label>
                  <input
                    type="number"
                    min="0"
                    value={formUnitPrice}
                    onChange={(e) => {
                      const uPrice = Number(e.target.value)
                      setFormUnitPrice(uPrice)
                      setFormPrice(uPrice * (editingCourse.학점 || 1))
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-zinc-100 text-xs"
                  />
                </div>
              </div>

              {/* 총 수강가격 */}
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-zinc-400">수강가격 (원)</label>
                <input
                  type="number"
                  min="0"
                  value={formPrice}
                  onChange={(e) => setFormPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-zinc-100 font-bold text-amber-400 text-xs"
                />
              </div>

              {/* 노출 여부 토글 */}
              <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-900 border border-zinc-800">
                <div>
                  <span className="font-semibold text-zinc-200 block">서비스 노출 여부</span>
                  <span className="text-[10px] text-zinc-500">
                    비활성화 시 학생 화면 및 검색에서 숨겨지며 장바구니에 담을 수 없습니다.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={formIsVisible}
                  onChange={(e) => setFormIsVisible(e.target.checked)}
                  className="w-4 h-4 accent-amber-500 cursor-pointer"
                />
              </div>

              {/* 모달 하단 버튼 */}
              <div className="flex items-center gap-2 pt-2 border-t border-zinc-800/80">
                <button
                  type="button"
                  onClick={() => setEditingCourse(null)}
                  disabled={saveLoading}
                  className="flex-1 py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-400 transition-colors cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={saveLoading}
                  className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold transition-colors cursor-pointer shadow-sm flex items-center justify-center gap-1.5"
                >
                  {saveLoading ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      <span>저장 중...</span>
                    </>
                  ) : (
                    <span>저장 완료</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
