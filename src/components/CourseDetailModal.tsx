'use client'

import React, { useEffect } from 'react'
import { Course } from '@/types/course'
import {
  X,
  Check,
  ShoppingCart,
} from 'lucide-react'

interface CourseDetailModalProps {
  course: Course | null
  isOpen: boolean
  isInCart?: boolean
  onClose: () => void
  onAddToCart?: (course: Course) => void
}

export default function CourseDetailModal({
  course,
  isOpen,
  isInCart = false,
  onClose,
  onAddToCart,
}: CourseDetailModalProps) {
  // ESC 키로 모달 닫기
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

  if (!isOpen || !course) return null

  // 순번을 제외한 '이수구분'부터 '원어강의'까지 모든 상세 필드 정의
  const detailFields = [
    { label: '이수구분', value: course.이수구분 },
    { label: '이수영역', value: course.이수영역 || '-' },
    { label: '학수번호', value: course.학수번호 },
    { label: '교과목명', value: course.교과목명 },
    { label: '교과목명(영문)', value: course['교과목명(영문)'] || '-' },
    { label: '담당교수', value: course.담당교수 || '미지정' },
    { label: '강의실', value: course.강의실 || '강의실 미정' },
    { label: '시간표(교시)', value: course['시간표(교시)'] || '-' },
    { label: '시간표(시간)', value: course['시간표(시간)'] || '-' },
    { label: '교시유형', value: course.교시유형 || '-' },
    {
      label: '수강가격',
      value:
        typeof course.수강가격 === 'number'
          ? `${course.수강가격.toLocaleString()}원`
          : '-',
      highlight: true,
    },
    {
      label: '단가',
      value:
        typeof course.단가 === 'number' ? `${course.단가.toLocaleString()}원` : '-',
    },
    { label: '학점', value: `${course.학점}학점` },
    { label: '시수', value: course.시수 != null ? `${course.시수}시간` : '-' },
    { label: '이론', value: course.이론 != null ? `${course.이론}시간` : '-' },
    { label: '실습', value: course.실습 != null ? `${course.실습}시간` : '-' },
    { label: '정원', value: course.정원 != null ? `${course.정원}명` : '-' },
    { label: '수업구분', value: course.수업구분 || '-' },
    { label: '수업유형', value: course.수업유형 || '-' },
    { label: '성적평가', value: course.성적평가 || '-' },
    { label: '원어강의', value: course.원어강의 === 'Y' ? '원어강의 (Y)' : '일반강의 (N)' },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* 백드롭 오버레이 */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* 모달 컨테이너 (design_ref1/2 다크 라운드 카드 스타일) */}
      <div className="relative w-full max-w-2xl bg-[#18181b] border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] z-10 animate-in fade-in zoom-in-95 duration-150">
        {/* 모달 헤더 */}
        <div className="flex items-start justify-between p-5 border-b border-zinc-800/80 bg-zinc-900/40">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 text-[10px] font-semibold bg-zinc-800 text-zinc-300 rounded-md border border-zinc-700/60">
                {course.이수구분}
              </span>
              {course.이수영역 && (
                <span className="text-xs text-zinc-400">
                  {course.이수영역}
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-zinc-100 tracking-tight">
              {course.교과목명}
            </h2>
            {course['교과목명(영문)'] && (
              <p className="text-xs text-zinc-400 font-sans">
                {course['교과목명(영문)']}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* 모달 바디: 스크롤 영역에 '이수구분'부터 '원어강의'까지 모든 상세 배치 */}
        <div className="p-5 overflow-y-auto space-y-4">
          <div className="bg-zinc-900/70 border border-zinc-800/70 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
            {detailFields.map((field) => (
              <div
                key={field.label}
                className={`flex flex-col gap-0.5 p-2 rounded-lg bg-zinc-950/40 border border-zinc-800/40 ${
                  field.highlight ? 'ring-1 ring-amber-500/30 bg-amber-500/5' : ''
                }`}
              >
                <span className="text-[11px] font-medium text-zinc-400">
                  {field.label}
                </span>
                <span
                  className={`font-semibold ${
                    field.highlight
                      ? 'text-amber-400 text-sm'
                      : 'text-zinc-200 text-xs'
                  } truncate`}
                  title={String(field.value)}
                >
                  {field.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 모달 풋터: 닫기 & 장바구니 담기 버튼 */}
        <div className="p-4 border-t border-zinc-800/80 bg-zinc-900/40 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/60 rounded-xl transition-colors cursor-pointer"
          >
            닫기
          </button>

          {isInCart ? (
            <button
              type="button"
              disabled
              className="px-5 py-2 text-xs font-semibold bg-zinc-800/60 border border-zinc-700/50 text-zinc-500 rounded-xl flex items-center gap-1.5 cursor-not-allowed opacity-80"
            >
              <Check size={14} className="text-emerald-500/80" />
              <span>담기 완료</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                onAddToCart?.(course)
              }}
              className="px-5 py-2 text-xs font-semibold bg-zinc-100 hover:bg-white text-zinc-900 rounded-xl transition-all shadow-md active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              <ShoppingCart size={14} />
              <span>장바구니 담기</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
