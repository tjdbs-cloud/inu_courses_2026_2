'use client'

import React, { useState } from 'react'
import { Search, ChevronDown, Sparkles } from 'lucide-react'
import { COURSE_CATEGORIES } from '@/constants/courseCategories'

export type SearchFieldType = 'name' | 'professor'

export interface SearchFilterParams {
  query: string
  searchField: SearchFieldType
  category: string
  area: string
}

interface SearchBarProps {
  onSearch?: (params: SearchFilterParams) => void
  initialParams?: Partial<SearchFilterParams>
}

export default function SearchBar({ onSearch, initialParams }: SearchBarProps) {
  const [query, setQuery] = useState(initialParams?.query || '')
  const [searchField, setSearchField] = useState<SearchFieldType>(
    initialParams?.searchField || 'name'
  )
  const [selectedCategory, setSelectedCategory] = useState(
    initialParams?.category || ''
  )
  const [selectedArea, setSelectedArea] = useState(initialParams?.area || '')

  // 현재 선택된 이수구분에 해당하는 이수영역 목록
  const currentCategoryObj = COURSE_CATEGORIES.find(
    (c) => c.name === selectedCategory
  )
  const availableAreas = currentCategoryObj ? currentCategoryObj.areas : []

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value
    setSelectedCategory(val)
    setSelectedArea('') // 이수구분 변경 시 하위영역 리셋
  }

  const triggerSearch = (
    nextQuery = query,
    nextField = searchField,
    nextCat = selectedCategory,
    nextArea = selectedArea
  ) => {
    onSearch?.({
      query: nextQuery,
      searchField: nextField,
      category: nextCat,
      area: nextArea,
    })
  }

  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setQuery(val)
    // 입력 중에도 실시간 검색 결과 필터링 연동
    triggerSearch(val, searchField, selectedCategory, selectedArea)
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    triggerSearch()
  }

  return (
    <form
      onSubmit={handleSearchSubmit}
      className="w-full bg-[#18181b] border border-zinc-800/80 rounded-2xl p-4 shadow-xl flex flex-col md:flex-row gap-2.5 items-stretch md:items-center"
    >
      {/* 1. 검색 대상 옵션 (교과목명 / 교수명 / 전체) */}
      <div className="relative min-w-[125px]">
        <select
          value={searchField}
          onChange={(e) => {
            const field = e.target.value as SearchFieldType
            setSearchField(field)
            triggerSearch(query, field, selectedCategory, selectedArea)
          }}
          className="w-full appearance-none bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs rounded-xl px-3 py-2.5 pr-8 focus:outline-none focus:border-zinc-500 transition-colors cursor-pointer"
        >
          <option value="name">교과목명</option>
          <option value="professor">담당교수</option>
        </select>
        <ChevronDown
          size={14}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
        />
      </div>

      {/* 2. 이수구분 선택 */}
      <div className="relative min-w-[130px]">
        <select
          value={selectedCategory}
          onChange={(e) => {
            const cat = e.target.value
            setSelectedCategory(cat)
            setSelectedArea('')
            triggerSearch(query, searchField, cat, '')
          }}
          className="w-full appearance-none bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs rounded-xl px-3 py-2.5 pr-8 focus:outline-none focus:border-zinc-500 transition-colors cursor-pointer"
        >
          <option value="">이수구분 전체</option>
          {COURSE_CATEGORIES.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
        <ChevronDown
          size={14}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
        />
      </div>

      {/* 3. 이수영역 선택 */}
      <div className="relative min-w-[145px]">
        <select
          value={selectedArea}
          onChange={(e) => {
            const area = e.target.value
            setSelectedArea(area)
            triggerSearch(query, searchField, selectedCategory, area)
          }}
          disabled={!selectedCategory}
          className="w-full appearance-none bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs rounded-xl px-3 py-2.5 pr-8 focus:outline-none focus:border-zinc-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <option value="">이수영역 전체</option>
          {availableAreas.map((area) => (
            <option key={area} value={area}>
              {area}
            </option>
          ))}
        </select>
        <ChevronDown
          size={14}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none"
        />
      </div>

      {/* 4. 텍스트 검색 입력 필드 */}
      <div className="relative flex-1">
        <Search
          size={16}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400"
        />
        <input
          type="text"
          value={query}
          onChange={handleQueryChange}
          placeholder={
            searchField === 'professor'
              ? '교수명을 입력하세요 (예: 윤영규)...'
              : '교과목명을 입력하세요 (일부 검색 가능)...'
          }
          className="w-full bg-zinc-900 border border-zinc-800 text-zinc-100 placeholder-zinc-500 text-xs rounded-xl pl-10 pr-4 py-2.5 focus:outline-none focus:border-zinc-500 transition-colors"
        />
      </div>

      {/* 5. 검색 실행 버튼 */}
      <button
        type="submit"
        className="px-5 py-2.5 bg-zinc-100 hover:bg-white text-zinc-900 rounded-xl text-xs font-semibold tracking-wide transition-all shadow hover:shadow-zinc-100/10 active:scale-[0.98] shrink-0"
      >
        검색
      </button>
    </form>
  )
}
