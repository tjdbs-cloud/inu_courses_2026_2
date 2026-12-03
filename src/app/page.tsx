'use client'

import React, { useEffect, useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import SidebarNav from '@/components/SidebarNav'
import SearchBar, { SearchFilterParams, SearchFieldType } from '@/components/SearchBar'
import CourseCard from '@/components/CourseCard'
import CourseDetailModal from '@/components/CourseDetailModal'
import LoginModal from '@/components/LoginModal'
import CartDrawer from '@/components/CartDrawer'
import UserProfilePopover from '@/components/UserProfilePopover'
import { useAuth } from '@/context/AuthContext'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'
import { Course } from '@/types/course'
import {
  BookOpen,
  GraduationCap,
  Compass,
  Loader2,
  Filter,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  LogIn,
  ShoppingCart,
  Receipt,
} from 'lucide-react'

// 4개씩 6줄 = 한 페이지당 24개
const ITEMS_PER_PAGE = 24

// 배열을 무작위로 섞고 지정 개수만큼 추출하는 헬퍼 함수
function pickRandomCourses(list: Course[], count: number): Course[] {
  const shuffled = [...list].sort(() => 0.5 - Math.random())
  return shuffled.slice(0, count)
}

export default function Home() {
  const router = useRouter()
  const { user, loading: authLoading } = useAuth()
  const { cartItems, addToCart, isInCart, cartCount } = useCart()
  const { showToast } = useToast()
  const [loading, setLoading] = useState(true)
  const [allCourses, setAllCourses] = useState<Course[]>([])

  // 초기 메인 화면용 3개 섹션 추천 교과목 (각 4개씩 2줄 = 8개)
  const [randomBasic, setRandomBasic] = useState<Course[]>([])
  const [randomCore, setRandomCore] = useState<Course[]>([])
  const [randomDepth, setRandomDepth] = useState<Course[]>([])

  // 검색 및 필터 상태
  const [searchParams, setSearchParams] = useState<SearchFilterParams>({
    query: '',
    searchField: 'name',
    category: '',
    area: '',
  })

  // 페이지네이션 현재 페이지 (1부터 시작)
  const [currentPage, setCurrentPage] = useState<number>(1)

  // 상세 모달 상태
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  // 로그인 모달 상태
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false)

  // 장바구니 Drawer 서랍 상태
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false)

  // 서버 API로부터 전체 강좌 데이터 불러오기
  useEffect(() => {
    async function fetchAllCourses() {
      try {
        setLoading(true)
        const res = await fetch('/api/courses')
        const json = await res.json()

        if (json.courses) {
          const courses: Course[] = json.courses
          setAllCourses(courses)

          // 이수구분별 필터링
          const basic = courses.filter((c) => c.이수구분 === '기초교양')
          const core = courses.filter((c) => c.이수구분 === '핵심교양')
          const depth = courses.filter((c) => c.이수구분 === '심화교양')

          // 각 영역별 8개(4개씩 2줄) 랜덤 추천 추출
          setRandomBasic(pickRandomCourses(basic, 8))
          setRandomCore(pickRandomCourses(core, 8))
          setRandomDepth(pickRandomCourses(depth, 8))
        }
      } catch (err) {
        console.error('교과목 데이터를 불러오는 중 오류 발생:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchAllCourses()
  }, [])

  // 검색어 및 옵션에 따른 필터링 결과 계산
  const filteredCourses = useMemo(() => {
    const { query, searchField, category, area } = searchParams
    const cleanQuery = query.trim().toLowerCase()

    // 검색어나 카테고리/영역 선택이 전혀 없을 경우 빈 배열 (기본 추천 화면 표시)
    if (!cleanQuery && !category && !area) {
      return []
    }

    return allCourses.filter((course) => {
      // 1. 이수구분 필터
      if (category && course.이수구분 !== category) {
        return false
      }

      // 2. 이수영역 필터
      if (area && (course.이수영역 || '').trim() !== area.trim()) {
        return false
      }

      // 3. 텍스트 검색어 필터 (교과목명 / 담당교수 / 전체)
      if (cleanQuery) {
        const courseName = (course.교과목명 || '').toLowerCase()
        const courseNameEn = (course['교과목명(영문)'] || '').toLowerCase()
        const professor = (course.담당교수 || '').toLowerCase()

        if (searchField === 'professor') {
          return professor.includes(cleanQuery)
        } else {
          // 기본값: 'name' (교과목명)
          return courseName.includes(cleanQuery) || courseNameEn.includes(cleanQuery)
        }
      }

      return true
    })
  }, [allCourses, searchParams])

  // 현재 필터링/검색 활성 상태 여부
  const isFilteringActive = useMemo(() => {
    const { query, category, area } = searchParams
    return Boolean(query.trim() || category || area)
  }, [searchParams])

  // 총 페이지 수 계산
  const totalPages = Math.ceil(filteredCourses.length / ITEMS_PER_PAGE) || 1

  // 현재 페이지에 해당하는 교과목 슬라이스 (4개씩 6줄 = 최대 24개)
  const paginatedCourses = useMemo(() => {
    const startIdx = (currentPage - 1) * ITEMS_PER_PAGE
    return filteredCourses.slice(startIdx, startIdx + ITEMS_PER_PAGE)
  }, [filteredCourses, currentPage])

  // 상단 검색바 이벤트 처리
  const handleSearch = (newParams: SearchFilterParams) => {
    setSearchParams(newParams)
    setCurrentPage(1)
  }

  // 사이드바 또는 메인 '+' 버튼 클릭 처리
  const handleSelectCategory = (category: string, area?: string) => {
    setSearchParams((prev) => ({
      ...prev,
      category,
      area: area || '',
    }))
    setCurrentPage(1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // 전체 추천 화면으로 초기화
  const handleResetSelection = () => {
    setSearchParams({
      query: '',
      searchField: 'name',
      category: '',
      area: '',
    })
    setCurrentPage(1)
  }

  const handleOpenDetail = (course: Course) => {
    setSelectedCourse(course)
    setIsModalOpen(true)
  }

  const handleCloseDetail = () => {
    setIsModalOpen(false)
    setSelectedCourse(null)
  }

  const handleAddToCart = async (course: Course) => {
    // 1. 비로그인 상태: 로그인 팝업 띄우기
    if (!user) {
      showToast('로그인이 필요한 서비스입니다.', 'info')
      setIsLoginModalOpen(true)
      return
    }

    // 2. 이미 담겨있는 경우
    if (isInCart(course.순번)) {
      showToast(`'${course.교과목명}' 교과목은 이미 장바구니에 담겨 있습니다.`, 'info')
      return
    }

    // 3. CartContext를 통해 학점 및 시간표 중복 검사 후 DB에 저장
    const result = await addToCart(course)
    if (result.success) {
      showToast(`'${course.교과목명}' 교과목이 장바구니에 담겼습니다.`, 'success')
    } else {
      // 시간표 중복 시 명확한 경고 팝업(alert) 띄우기
      if (result.conflictCourse) {
        alert(
          `⚠️ [시간표 중복 경고]\n\n신청하려는 '${course.교과목명}' 과목의 수업 시간이\n이미 장바구니에 담긴 '${result.conflictCourse.교과목명}' 과목과 겹칩니다.\n\n시간표를 확인해 주세요.`
        )
      }
      showToast(result.message || '장바구니 담기에 실패했습니다.', 'error')
    }
  }

  return (
    <div className="min-h-screen bg-[#0e0e11] text-zinc-100 flex p-4 gap-4">
      {/* 1. 좌측 사이드바 네비게이션 */}
      <SidebarNav
        selectedCategory={searchParams.category}
        selectedArea={searchParams.area}
        onSelectCategory={handleSelectCategory}
        onResetSelection={handleResetSelection}
      />

      {/* 2. 우측 메인 컨텐츠 영역 */}
      <main className="flex-1 flex flex-col gap-6 min-w-0">
        {/* 상단 네비게이션 헤더: 검색바 & 로그인 링크 */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="flex-1">
            <SearchBar
              initialParams={searchParams}
              onSearch={handleSearch}
            />
          </div>

          {/* 오른쪽 상단 액션 그룹: 주문내역 링크 + 장바구니 링크 + (프로필 팝오버 or 로그인 링크) */}
          <div className="flex items-center gap-2 shrink-0">
            {/* 주문내역 링크 */}
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  showToast('로그인이 필요한 서비스입니다.', 'info')
                  setIsLoginModalOpen(true)
                  return
                }
                router.push('/orders')
              }}
              className="flex items-center justify-center gap-2 px-3.5 py-3 bg-[#18181b] hover:bg-zinc-800 border border-zinc-800/80 hover:border-zinc-700 text-zinc-300 hover:text-white rounded-2xl text-xs font-semibold tracking-wide transition-all shadow-lg shrink-0 cursor-pointer active:scale-95 group"
              title="주문내역"
            >
              <Receipt size={15} className="text-zinc-400 group-hover:text-zinc-200 transition-colors" />
              <span>주문내역</span>
            </button>

            {/* 장바구니 링크 (클릭 시 우측 Drawer 슬라이드 패널 노출) */}
            <button
              type="button"
              onClick={() => {
                if (!user) {
                  showToast('로그인이 필요한 서비스입니다.', 'info')
                  setIsLoginModalOpen(true)
                  return
                }
                setIsCartDrawerOpen(true)
              }}
              className="flex items-center justify-center gap-2 px-3.5 py-3 bg-[#18181b] hover:bg-zinc-800 border border-zinc-800/80 hover:border-zinc-700 text-zinc-300 hover:text-white rounded-2xl text-xs font-semibold tracking-wide transition-all shadow-lg shrink-0 cursor-pointer active:scale-95 group relative"
              title="장바구니 열기"
            >
              <ShoppingCart size={15} className="text-zinc-400 group-hover:text-zinc-200 transition-colors" />
              <span>장바구니</span>

              {/* 로그인 상태이고 담긴 과목 수가 1개 이상일 때만 우측 상단에 원형 배지 표시 */}
              {user && cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-amber-500 text-zinc-950 text-[10px] font-extrabold flex items-center justify-center shadow-lg border-2 border-[#0e0e11] animate-in zoom-in-75 duration-150">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </button>

            {/* 로그인 상태에 따라 사용자 프로필 팝오버 또는 로그인 링크 표시 */}
            {user ? (
              <UserProfilePopover />
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault()
                  setIsLoginModalOpen(true)
                }}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-[#18181b] hover:bg-zinc-800 border border-zinc-800/80 hover:border-zinc-700 text-zinc-300 hover:text-white rounded-2xl text-xs font-semibold tracking-wide transition-all shadow-lg shrink-0 cursor-pointer active:scale-95"
                title="로그인"
              >
                <LogIn size={15} className="text-zinc-400" />
                <span>로그인</span>
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center p-20 text-zinc-500">
            <Loader2 className="w-8 h-8 animate-spin text-zinc-400 mb-3" />
            <p className="text-sm">교과목 정보를 불러오는 중입니다...</p>
          </div>
        ) : isFilteringActive ? (
          /* ========================================================
             A. 검색어 입력 또는 이수구분/영역 선택 시:
             검색된 모든 교과목을 4개씩 6줄(총 24개)로 배치하고,
             하단에 페이지네이션을 통해 순서에 맞는 교과목 나열
             ======================================================== */
          <div className="space-y-5 pb-12">
            {/* 검색 결과 헤더 */}
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-zinc-800 text-zinc-200 border border-zinc-700/60">
                  {searchParams.query ? <Search size={16} /> : <Filter size={16} />}
                </div>
                <div>
                  <h2 className="text-base font-bold text-zinc-100 flex items-center gap-2">
                    <span>
                      {searchParams.query
                        ? `'${searchParams.query}' 검색 결과`
                        : `${searchParams.category} ${
                            searchParams.area ? `› ${searchParams.area}` : '(전체)'
                          }`}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700/50 font-normal">
                      총 {filteredCourses.length}개
                    </span>
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {searchParams.searchField === 'professor'
                      ? '담당교수 기준 검색'
                      : '교과목명 기준 검색'}
                    {searchParams.category && ` · ${searchParams.category}`}
                    {searchParams.area && ` (${searchParams.area})`}
                    {` · 한 페이지에 24개(4x6) 배치 (현재 ${currentPage} / ${totalPages} 페이지)`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleResetSelection}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-300 hover:text-zinc-100 transition-colors"
              >
                <RotateCcw size={12} />
                <span>추천 목록으로 돌아가기</span>
              </button>
            </div>

            {/* 교과목 카드 그리드 (4개씩 6줄 = 24개) */}
            {filteredCourses.length === 0 ? (
              <div className="p-16 text-center text-zinc-500 border border-zinc-800/60 rounded-2xl bg-zinc-900/30">
                검색 조건에 일치하는 교과목이 없습니다.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {paginatedCourses.map((course) => (
                  <CourseCard
                    key={`${course.학수번호}-${course.순번}`}
                    course={course}
                    isInCart={isInCart(course.순번)}
                    onDetailClick={handleOpenDetail}
                    onAddToCart={handleAddToCart}
                  />
                ))}
              </div>
            )}

            {/* 하단 페이지네이션 컨트롤 */}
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
        ) : (
          /* ========================================================
             B. 기본 메인 화면 (추천 목록):
             학문의 기초 4x2 -> 핵심교양 4x2 -> 심화교양 4x2
             ======================================================== */
          <div className="space-y-8 pb-12">
            {/* 섹션 1: 학문의 기초 (기초교양) 4개씩 2줄 = 8개 */}
            <section className="space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-violet-500/10 text-violet-400 border border-violet-500/20">
                    <Compass size={16} />
                  </div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold tracking-tight text-zinc-100">
                      학문의 기초 (기초교양)
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleSelectCategory('기초교양')}
                      className="p-1 rounded-md bg-zinc-800/80 hover:bg-violet-500/20 text-zinc-400 hover:text-violet-300 border border-zinc-700/60 transition-colors"
                      title="기초교양 교과목 전체 모두 보기"
                    >
                      <Plus size={13} className="stroke-[2.5]" />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectCategory('기초교양')}
                  className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors font-mono flex items-center gap-1"
                >
                  <span>전체보기</span>
                  <Plus size={11} />
                </button>
              </div>

              {/* 4열 그리드 (4개씩 2줄) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {randomBasic.map((course) => (
                  <CourseCard
                    key={`${course.학수번호}-${course.순번}`}
                    course={course}
                    isInCart={isInCart(course.순번)}
                    onDetailClick={handleOpenDetail}
                    onAddToCart={handleAddToCart}
                  />
                ))}
              </div>
            </section>

            {/* 섹션 2: 핵심교양 4개씩 2줄 = 8개 */}
            <section className="space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    <GraduationCap size={16} />
                  </div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold tracking-tight text-zinc-100">
                      핵심교양
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleSelectCategory('핵심교양')}
                      className="p-1 rounded-md bg-zinc-800/80 hover:bg-amber-500/20 text-zinc-400 hover:text-amber-300 border border-zinc-700/60 transition-colors"
                      title="핵심교양 교과목 전체 모두 보기"
                    >
                      <Plus size={13} className="stroke-[2.5]" />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectCategory('핵심교양')}
                  className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors font-mono flex items-center gap-1"
                >
                  <span>전체보기</span>
                  <Plus size={11} />
                </button>
              </div>

              {/* 4열 그리드 (4개씩 2줄) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {randomCore.map((course) => (
                  <CourseCard
                    key={`${course.학수번호}-${course.순번}`}
                    course={course}
                    isInCart={isInCart(course.순번)}
                    onDetailClick={handleOpenDetail}
                    onAddToCart={handleAddToCart}
                  />
                ))}
              </div>
            </section>

            {/* 섹션 3: 심화교양 4개씩 2줄 = 8개 */}
            <section className="space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
                    <BookOpen size={16} />
                  </div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold tracking-tight text-zinc-100">
                      심화교양
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleSelectCategory('심화교양')}
                      className="p-1 rounded-md bg-zinc-800/80 hover:bg-cyan-500/20 text-zinc-400 hover:text-cyan-300 border border-zinc-700/60 transition-colors"
                      title="심화교양 교과목 전체 모두 보기"
                    >
                      <Plus size={13} className="stroke-[2.5]" />
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectCategory('심화교양')}
                  className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors font-mono flex items-center gap-1"
                >
                  <span>전체보기</span>
                  <Plus size={11} />
                </button>
              </div>

              {/* 4열 그리드 (4개씩 2줄) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {randomDepth.map((course) => (
                  <CourseCard
                    key={`${course.학수번호}-${course.순번}`}
                    course={course}
                    isInCart={isInCart(course.순번)}
                    onDetailClick={handleOpenDetail}
                    onAddToCart={handleAddToCart}
                  />
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* 3. 교과목 상세 팝업 모달 */}
      <CourseDetailModal
        course={selectedCourse}
        isOpen={isModalOpen}
        isInCart={selectedCourse ? isInCart(selectedCourse.순번) : false}
        onClose={handleCloseDetail}
        onAddToCart={handleAddToCart}
      />

      {/* 4. 로그인 팝업 모달 (페이지 이동 없이 오버레이로 뜸) */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
      />

      {/* 5. 우측 슬라이드 장바구니 드로어 (Drawer) */}
      <CartDrawer
        isOpen={isCartDrawerOpen}
        onClose={() => setIsCartDrawerOpen(false)}
      />
    </div>
  )
}
