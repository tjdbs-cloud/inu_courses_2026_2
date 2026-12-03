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

    const supabase = createAdminClient()

    // 1. 전체 가입자 수 & 오늘 가입자 수
    const { data: users, error: userErr } = await supabase
      .from('users')
      .select('id, created_at')

    if (userErr) throw userErr

    const totalUsers = users?.length || 0

    // 오늘(KST 기준 자정) 날짜 계산
    const now = new Date()
    // KST는 UTC+9
    const kstOffsetMs = 9 * 60 * 60 * 1000
    const kstNow = new Date(now.getTime() + kstOffsetMs)
    const kstTodayMidnight = new Date(
      Date.UTC(kstNow.getUTCFullYear(), kstNow.getUTCMonth(), kstNow.getUTCDate(), -9, 0, 0, 0)
    )

    const todayUsers =
      users?.filter((u) => new Date(u.created_at) >= kstTodayMidnight).length || 0

    // 2. 주문 정보 (전체 조회)
    const { data: orders, error: orderErr } = await supabase
      .from('orders')
      .select('id, order_number, user_id, status, total_price, total_credits, total_count, created_at, paid_at, cancelled_at')
      .order('created_at', { ascending: false })

    if (orderErr) throw orderErr

    const allOrders = orders || []

    // 결제 완료 주문 수 & 총 결제금액 (취소 금액 제외: status === 'completed')
    const completedOrders = allOrders.filter((o) => o.status === 'completed')
    const completedOrdersCount = completedOrders.length
    const totalRevenue = completedOrders.reduce((sum, o) => sum + (o.total_price || 0), 0)

    // 3. 최근 7일 일별 주문 건수 & 결제금액 (completed 주문 기준)
    // 과거 6일 전부터 오늘까지 총 7일
    const dailyStatsMap = new Map<string, { date: string; label: string; count: number; amount: number }>()

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() + kstOffsetMs - i * 24 * 60 * 60 * 1000)
      const dateKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
      const label = `${String(d.getUTCMonth() + 1).padStart(2, '0')}.${String(d.getUTCDate()).padStart(2, '0')}`
      dailyStatsMap.set(dateKey, { date: dateKey, label, count: 0, amount: 0 })
    }

    completedOrders.forEach((o) => {
      const targetTime = o.paid_at || o.created_at
      if (!targetTime) return
      const d = new Date(new Date(targetTime).getTime() + kstOffsetMs)
      const dateKey = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
      if (dailyStatsMap.has(dateKey)) {
        const item = dailyStatsMap.get(dateKey)!
        item.count += 1
        item.amount += o.total_price || 0
      }
    })

    const last7DaysStats = Array.from(dailyStatsMap.values())

    // 4. 인기 교과목 TOP 10 (completed 주문들의 order_items 기준)
    // order_items에서 교과목별 주문 수 집계
    const { data: orderItems, error: itemsErr } = await supabase
      .from('order_items')
      .select('*')

    if (itemsErr) throw itemsErr

    const completedOrderIds = new Set(completedOrders.map((o) => o.id))
    const courseOrderMap = new Map<
      number,
      { course_id: number; 교과목명: string; 담당교수: string; orderCount: number }
    >()

    orderItems?.forEach((item: any) => {
      if (!completedOrderIds.has(item.order_id)) return
      if (!courseOrderMap.has(item.course_id)) {
        courseOrderMap.set(item.course_id, {
          course_id: item.course_id,
          교과목명: item.교과목명 || '교과목',
          담당교수: item.담당교수 || '교수 미지정',
          orderCount: 0,
        })
      }
      courseOrderMap.get(item.course_id)!.orderCount += 1
    })

    // 과목 기본 정보(정원 등) 조회를 위해 courses 테이블 조회
    const { data: coursesData } = await supabase
      .from('courses')
      .select('*')

    const courseCapMap = new Map<number, number>()
    coursesData?.forEach((c: any) => {
      courseCapMap.set(c.id, c.수강정원 || 40)
    })

    const popularCoursesTop10 = Array.from(courseOrderMap.values())
      .sort((a, b) => b.orderCount - a.orderCount)
      .slice(0, 10)
      .map((c) => {
        const capacity = courseCapMap.get(c.course_id) || 40
        const rate = capacity > 0 ? Math.round((c.orderCount / capacity) * 100) : 0
        return {
          course_id: c.course_id,
          교과목명: c.교과목명,
          담당교수: c.담당교수,
          orderCount: c.orderCount,
          capacity,
          rate,
        }
      })

    // 5. 장바구니에 많이 담긴 교과목 TOP 10
    const { data: cartItemsData, error: cartErr } = await supabase
      .from('cart_items')
      .select('*')

    if (cartErr) throw cartErr

    const cartCountMap = new Map<number, number>()
    cartItemsData?.forEach((item: any) => {
      cartCountMap.set(item.course_id, (cartCountMap.get(item.course_id) || 0) + 1)
    })

    const courseDetailMap = new Map<number, { 교과목명: string; 담당교수: string; capacity: number }>()
    coursesData?.forEach((c: any) => {
      courseDetailMap.set(c.id, {
        교과목명: c.교과목명,
        담당교수: c.담당교수 || '교수 미지정',
        capacity: c.수강정원 || 40,
      })
    })

    const topCartCoursesTop10 = Array.from(cartCountMap.entries())
      .map(([course_id, cartCount]) => {
        const detail = courseDetailMap.get(course_id) || {
          교과목명: '교과목',
          담당교수: '교수 미지정',
          capacity: 40,
        }
        return {
          course_id,
          교과목명: detail.교과목명,
          담당교수: detail.담당교수,
          cartCount,
        }
      })
      .sort((a, b) => b.cartCount - a.cartCount)
      .slice(0, 10)

    // 6. 최근 주문 5건 (사용자 이메일 포함)
    const userEmailMap = new Map<string, string>()
    users?.forEach((u) => {
      // Supabase users table might have email
      userEmailMap.set(u.id, (u as any).email || '사용자')
    })

    const recentOrders = allOrders.slice(0, 5).map((o) => ({
      id: o.id,
      order_number: o.order_number,
      user_id: o.user_id,
      user_email: userEmailMap.get(o.user_id) || '사용자',
      total_price: o.total_price,
      status: o.status,
      created_at: o.created_at,
    }))

    // 7. 최근 관리자 활동 10건 (admin_logs)
    const { data: logsData } = await supabase
      .from('admin_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10)

    const recentLogs = logsData || []

    return NextResponse.json({
      ok: true,
      data: {
        summary: {
          totalUsers,
          todayUsers,
          completedOrdersCount,
          totalRevenue,
        },
        last7DaysStats,
        popularCoursesTop10,
        topCartCoursesTop10,
        recentOrders,
        recentLogs,
      },
    })
  } catch (error: any) {
    console.error('Admin stats error:', error)
    return NextResponse.json(
      { ok: false, code: 'INTERNAL_ERROR', message: error.message || '통계 조회 오류' },
      { status: 500 }
    )
  }
}
