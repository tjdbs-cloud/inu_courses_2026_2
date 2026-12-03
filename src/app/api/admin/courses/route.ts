import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifyAdminToken } from '@/lib/admin/auth'

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get('admin_session')?.value
    const isAuth = await verifyAdminToken(token)
    if (!isAuth) {
      return NextResponse.json(
        { ok: false, code: 'UNAUTHORIZED', message: '관리자 권한이 없습니다.' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(req.url)
    const category = searchParams.get('category') || ''
    const area = searchParams.get('area') || ''
    const query = searchParams.get('query')?.trim() || ''
    const page = Math.max(parseInt(searchParams.get('page') || '1', 10), 1)
    const limit = 20

    const supabase = createAdminClient()

    // 1. completed 주문 기준 과목별 신청 인원 집계
    const { data: completedOrders } = await supabase
      .from('orders')
      .select('id')
      .eq('status', 'completed')

    const completedOrderIds = new Set((completedOrders || []).map((o: any) => o.id))

    const { data: orderItems } = await supabase
      .from('order_items')
      .select('course_id, order_id')

    const enrollmentMap = new Map<number, number>()
    orderItems?.forEach((item: any) => {
      if (completedOrderIds.has(item.order_id)) {
        enrollmentMap.set(item.course_id, (enrollmentMap.get(item.course_id) || 0) + 1)
      }
    })

    // 2. inu_table 교과목 목록 조회
    let coursesQuery = supabase
      .from('inu_table')
      .select('*')
      .order('순번', { ascending: true })

    if (category) {
      coursesQuery = coursesQuery.eq('이수구분', category)
    }
    if (area) {
      coursesQuery = coursesQuery.eq('이수영역', area)
    }

    const { data: courses, error } = await coursesQuery
    if (error) throw error

    let list = (courses || []).map((c: any) => {
      const enrolled = enrollmentMap.get(c.순번) || 0
      const isVisible = c.is_visible !== false
      return {
        ...c,
        enrolled_count: enrolled,
        is_visible: isVisible,
        is_closed: c.정원 > 0 && enrolled >= c.정원,
      }
    })

    // 검색 필터링 (교과목명, 담당교수, 학수번호)
    if (query) {
      const q = query.toLowerCase()
      list = list.filter(
        (c) =>
          (c.교과목명 && c.교과목명.toLowerCase().includes(q)) ||
          (c.담당교수 && c.담당교수.toLowerCase().includes(q)) ||
          (c.학수번호 && c.학수번호.toLowerCase().includes(q))
      )
    }

    const totalCount = list.length
    const totalPages = Math.ceil(totalCount / limit) || 1
    const offset = (page - 1) * limit
    const paginatedCourses = list.slice(offset, offset + limit)

    return NextResponse.json({
      ok: true,
      data: {
        courses: paginatedCourses,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages,
        },
      },
    })
  } catch (error: any) {
    console.error('Admin courses GET error:', error)
    return NextResponse.json(
      { ok: false, code: 'INTERNAL_ERROR', message: error.message || '과목 목록 조회 실패' },
      { status: 500 }
    )
  }
}
