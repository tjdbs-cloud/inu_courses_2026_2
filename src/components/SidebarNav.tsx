'use client'

import React, { useState } from 'react'
import AdminPasswordModal from '@/components/AdminPasswordModal'
import { COURSE_CATEGORIES, CourseCategory } from '@/constants/courseCategories'
import {
  ChevronDown,
  GraduationCap,
  BookOpen,
  Compass,
  Plus,
  Lock,
} from 'lucide-react'

interface SidebarNavProps {
  selectedCategory?: string | null
  selectedArea?: string | null
  onSelectCategory?: (category: string, area?: string) => void
  onResetSelection?: () => void
}

export default function SidebarNav({
  selectedCategory,
  selectedArea,
  onSelectCategory,
  onResetSelection,
}: SidebarNavProps) {
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false)

  // 아코디언 열림/닫힘 상태
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({
    '핵심교양': true,
    '심화교양': true,
    '기초교양': true,
  })

  const toggleCategory = (categoryName: string) => {
    setOpenCategories((prev) => ({
      ...prev,
      [categoryName]: !prev[categoryName],
    }))
  }

  const handleAreaClick = (categoryName: string, areaName: string) => {
    onSelectCategory?.(categoryName, areaName)
  }

  const handleCategoryViewAll = (categoryName: string, e: React.MouseEvent) => {
    e.stopPropagation()
    onSelectCategory?.(categoryName, '') // 해당 이수구분의 전체 과목 나열
  }

  return (
    <aside className="w-72 shrink-0 p-3 flex flex-col gap-3 font-sans select-none text-zinc-300">
      {/* 첨부 이미지 레퍼런스 스타일: 다크 톤, 둥근 라운드 보더, 은은한 서브 패널 */}
      <div className="bg-[#18181b] border border-zinc-800/80 rounded-2xl p-3.5 shadow-xl flex flex-col gap-3.5 sticky top-4">
        {/* 안내 뱃지 / 스타일 요약 카드 */}
        <div className="bg-zinc-900/90 rounded-xl p-2.5 border border-zinc-800/50 flex items-center justify-between text-xs">
          <div className="flex flex-col">
            <span className="text-[11px] text-zinc-400">현재 보기</span>
            <span className="font-medium text-zinc-200 truncate max-w-[170px]">
              {selectedCategory
                ? `${selectedCategory} ${selectedArea ? `› ${selectedArea}` : '(전체)'}`
                : '추천 전체 교과목'}
            </span>
          </div>
          {selectedCategory ? (
            <button
              type="button"
              onClick={onResetSelection}
              className="px-2 py-0.5 text-[10px] bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white rounded-md border border-zinc-700/50 transition-colors"
            >
              전체 추천
            </button>
          ) : (
            <span className="px-2 py-0.5 text-[10px] bg-zinc-800 text-zinc-400 rounded-md border border-zinc-700/50">
              INU
            </span>
          )}
        </div>

        {/* 카테고리 (이수구분 - 상위메뉴) 및 이수영역 (하위메뉴) 리스트 */}
        <div className="flex flex-col gap-1.5">
          <div className="px-1 text-[11px] font-medium tracking-wider text-zinc-400 uppercase">
            이수구분 분류
          </div>

          <div className="space-y-1.5">
            {COURSE_CATEGORIES.map((cat: CourseCategory) => {
              const isOpen = !!openCategories[cat.name]
              const isCatActive = selectedCategory === cat.name && !selectedArea

              return (
                <div
                  key={cat.id}
                  className="rounded-xl border border-zinc-800/60 bg-zinc-900/40 overflow-hidden transition-all duration-200"
                >
                  {/* 상위 메뉴 헤더 (이수구분) */}
                  <div
                    className={`flex items-center justify-between px-3 py-2.5 cursor-pointer text-xs font-medium transition-colors ${
                      isCatActive
                        ? 'text-zinc-100 bg-zinc-800/80 font-bold'
                        : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/30'
                    }`}
                    onClick={() => toggleCategory(cat.name)}
                  >
                    <div className="flex items-center gap-2">
                      {cat.id === 'core' && <GraduationCap size={15} className="text-amber-400/90" />}
                      {cat.id === 'depth' && <BookOpen size={15} className="text-cyan-400/90" />}
                      {cat.id === 'basic' && <Compass size={15} className="text-violet-400/90" />}
                      <span className="text-[13px]">{cat.name}</span>

                      {/* 오른쪽 '+' 기호 링크: 누르면 해당 이수구분 교과목 전체 나열 */}
                      <button
                        type="button"
                        onClick={(e) => handleCategoryViewAll(cat.name, e)}
                        className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-700/80 transition-all ml-0.5"
                        title={`${cat.name} 전체 교과목 모두 보기`}
                      >
                        <Plus size={13} className="stroke-[2.5]" />
                      </button>

                      <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-zinc-800 text-zinc-400 ml-0.5">
                        {cat.areas.length}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-zinc-400">
                      <ChevronDown
                        size={14}
                        className={`transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-zinc-200' : ''
                        }`}
                      />
                    </div>
                  </div>

                  {/* 하위 메뉴 영역 (이수영역) */}
                  {isOpen && (
                    <div className="px-2 pt-1 pb-2 space-y-0.5 bg-zinc-950/40 border-t border-zinc-800/40">
                      {cat.areas.map((area) => {
                        const isAreaSelected =
                          selectedCategory === cat.name && selectedArea === area

                        return (
                          <button
                            key={area}
                            type="button"
                            onClick={() => handleAreaClick(cat.name, area)}
                            className={`w-full flex items-center justify-between text-left px-2.5 py-1.5 rounded-lg text-xs transition-all ${
                              isAreaSelected
                                ? 'bg-zinc-100 text-zinc-900 font-semibold shadow-sm'
                                : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 font-normal'
                            }`}
                          >
                            <div className="flex items-center gap-2 truncate">
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  isAreaSelected ? 'bg-zinc-900' : 'bg-zinc-600'
                                }`}
                              />
                              <span className="truncate">{area}</span>
                            </div>
                            {isAreaSelected && (
                              <span className="text-[10px] tracking-tight opacity-70">
                                선택됨
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* 사이드바 맨 하단: 관리자 메뉴 버튼 (작고 흐릿하게 '관리자'로만 표시) */}
        <div className="pt-2 flex items-center justify-end">
          <button
            type="button"
            onClick={() => setIsAdminModalOpen(true)}
            className="text-[11px] text-zinc-500 opacity-40 hover:opacity-90 hover:text-zinc-300 transition-all px-1.5 py-0.5 rounded cursor-pointer tracking-tight"
            title="관리자"
          >
            관리자
          </button>
        </div>
      </div>

      {/* 관리자 비밀번호 입력 모달 */}
      <AdminPasswordModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
      />
    </aside>
  )
}
