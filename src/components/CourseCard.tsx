'use client'

import React from 'react'
import { Course } from '@/types/course'
import {
  Clock,
  User,
  GraduationCap,
  Award,
  ChevronRight,
  ShoppingCart,
  Coins,
  Check,
} from 'lucide-react'

interface CourseCardProps {
  course: Course
  isInCart?: boolean
  onDetailClick?: (course: Course) => void
  onAddToCart?: (course: Course) => void
}

export default function CourseCard({
  course,
  isInCart = false,
  onDetailClick,
  onAddToCart,
}: CourseCardProps) {
  const timetable =
    course['시간표(시간)'] || course['시간표(교시)'] || '시간표 미정'

  // 수강가격 포맷팅 (원화)
  const formattedPrice =
    typeof course.수강가격 === 'number'
      ? `${course.수강가격.toLocaleString()}원`
      : '무료'

  const isClosed =
    typeof course.정원 === 'number' &&
    course.정원 > 0 &&
    typeof course.enrolled_count === 'number' &&
    course.enrolled_count >= course.정원

  return (
    <div className="bg-[#18181b] border border-zinc-800/80 hover:border-zinc-700/90 rounded-2xl p-4 shadow-lg transition-all duration-200 flex flex-col justify-between group hover:-translate-y-0.5">
      {/* 1. 상단: 이수구분/영역 태그 & '자세히' 버튼 */}
      <div>
        <div className="flex items-center justify-between gap-2 pb-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="px-2 py-0.5 text-[10px] font-semibold bg-zinc-800/90 text-zinc-300 rounded-md border border-zinc-700/60">
              {course.이수구분}
            </span>
            {course.이수영역 && (
              <span className="text-[10px] text-zinc-400 truncate max-w-[120px]">
                {course.이수영역}
              </span>
            )}
            {isClosed && (
              <span className="px-2 py-0.5 text-[10px] font-bold bg-rose-500/20 text-rose-400 rounded-md border border-rose-500/30">
                마감
              </span>
            )}
          </div>

          {/* 오른쪽 상단 '자세히' 버튼 */}
          <button
            type="button"
            onClick={() => onDetailClick?.(course)}
            className="flex items-center gap-0.5 text-[11px] font-medium text-zinc-400 hover:text-zinc-100 transition-colors py-1 px-1.5 rounded-md hover:bg-zinc-800/60 shrink-0"
          >
            <span>자세히</span>
            <ChevronRight size={13} />
          </button>
        </div>

        {/* 2. 교과목명 & 학수번호 (design_ref2.jpg의 큰 타이틀 스타일) */}
        <div className="mt-1">
          <span className="text-[11px] font-mono text-zinc-400 block tracking-tight">
            {course.학수번호}
          </span>
          <h3
            className="text-base font-bold text-zinc-100 tracking-tight leading-snug line-clamp-1 group-hover:text-white transition-colors"
            title={course.교과목명}
          >
            {course.교과목명}
          </h3>
          {course['교과목명(영문)'] && (
            <p className="text-[10px] text-zinc-400 truncate tracking-wide mt-0.5">
              {course['교과목명(영문)']}
            </p>
          )}
        </div>

        {/* 3. 주요 정보 박스 (design_ref2.jpg 스타일: 항목별 수치 및 라벨) */}
        <div className="mt-3.5 bg-zinc-900/80 rounded-xl p-3 border border-zinc-800/60 space-y-1.5 text-xs">
          {/* 수강가격 (강조 표시) */}
          <div className="flex items-center justify-between pb-1.5 mb-1 border-b border-zinc-800/60">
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
              {course.담당교수 || '미지정'}
            </span>
          </div>

          {/* 학점 & 정원 */}
          <div className="flex items-center justify-between text-zinc-400">
            <span className="flex items-center gap-1.5 text-[11px]">
              <Award size={12} className="text-zinc-400" />
              학점 / 정원
            </span>
            <span className="font-medium text-zinc-200">
              {course.학점}학점 · {course.정원}명
            </span>
          </div>

          {/* 성적평가 */}
          <div className="flex items-center justify-between text-zinc-400">
            <span className="flex items-center gap-1.5 text-[11px]">
              <GraduationCap size={12} className="text-zinc-400" />
              성적평가
            </span>
            <span className="font-medium text-emerald-400/90">
              {course.성적평가 || '상대평가'}
            </span>
          </div>

          {/* 시간표 (하단 구분선 후 배치) */}
          <div className="pt-1.5 mt-1 border-t border-zinc-800/60 flex items-start gap-1.5 text-zinc-400 text-[11px]">
            <Clock size={12} className="text-zinc-400 shrink-0 mt-0.5" />
            <span className="truncate text-zinc-300" title={timetable}>
              {timetable}
            </span>
          </div>
        </div>
      </div>

      {/* 4. 카드 하단: '장바구니 담기' / '담기 완료' / '마감' 버튼 */}
      <div className="mt-4 pt-2">
        {isClosed ? (
          <button
            type="button"
            disabled
            className="w-full py-2.5 px-3 rounded-xl bg-zinc-900/60 border border-zinc-800 text-rose-400/80 text-xs font-bold tracking-wide flex items-center justify-center gap-1.5 cursor-not-allowed opacity-80"
          >
            <span>마감되었습니다</span>
          </button>
        ) : isInCart ? (
          <button
            type="button"
            disabled
            className="w-full py-2.5 px-3 rounded-xl bg-zinc-900/60 border border-zinc-800 text-zinc-500 text-xs font-semibold tracking-wide flex items-center justify-center gap-2 cursor-not-allowed opacity-80"
          >
            <Check size={13} className="text-emerald-500/80" />
            <span>담기 완료</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onAddToCart?.(course)}
            className="w-full py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 hover:text-white text-xs font-semibold tracking-wide transition-all flex items-center justify-center gap-2 group-hover:border-zinc-700 active:scale-[0.98] cursor-pointer"
          >
            <ShoppingCart size={13} className="text-zinc-400 group-hover:text-zinc-200 transition-colors" />
            <span>장바구니 담기</span>
          </button>
        )}
      </div>
    </div>
  )
}
