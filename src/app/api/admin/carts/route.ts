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

    // 1. 전체 장바구니 아이템 조회
    const { data: cartItems, error: cartErr } = await supabase
      .from('cart_items')
      .select('*')

    if (cartErr) throw cartErr

    // 2. 전체 완료(completed) 주문 및 주문 아이템 조회 (전환율 계산용)
    const { data: completedOrders } = await supabase
      .from('orders')
      .select('id, user_id, status')
      .eq('status', 'completed')

    const completedOrderIds = new Set((completedOrders || []).map((o: any) => o.id))

    const { data: orderItems } = await supabase
      .from('order_items')
      .select('course_id, order_id')

    // 과목별 결제 완료 수
    const coursePaidCountMap = new Map<number, number>()
    orderItems?.forEach((item: any) => {
      if (completedOrderIds.has(item.order_id)) {
        coursePaidCountMap.set(
          item.course_id,
          (coursePaidCountMap.get(item.course_id) || 0) + 1
        )
      }
    })

    // 과목별 현재 장바구니 담긴 수
    const courseCartCountMap = new Map<number, number>()
    cartItems?.forEach((ci: any) => {
      courseCartCountMap.set(
        ci.course_id,
        (courseCartCountMap.get(ci.course_id) || 0) + 1
      )
    })

    // 과목 정보 매핑
    const { data: courses } = await supabase.from('inu_table').select('*')
    const courseMap = new Map((courses || []).map((c: any) => [c.순번, c]))

    // 1) 교과목별 장바구니 담긴 수 및 전환율 계산
    // 전환율 = (결제 완료 건수 / (현재 장바구니 수 + 결제 완료 건수)) * 100
    const cartStatsList = Array.from(courseCartCountMap.entries()).map(
      ([courseId, cartCount]) => {
        const course = courseMap.get(courseId)
        const paidCount = coursePaidCountMap.get(courseId) || 0
        const totalInterest = cartCount + paidCount
        const conversionRate =
          totalInterest > 0 ? Math.round((paidCount / totalInterest) * 100) : 0

        return {
          course_id: courseId,
          학수번호: course?.학수번호 || '-',
          교과목명: course?.교과목명 || '교과목',
          담당교수: course?.담당교수 || '교수 미지정',
          이수구분: course?.이수구분 || '-',
          학점: course?.학점 || 0,
          수강가격: course?.수강가격 || 0,
          cart_count: cartCount,
          paid_count: paidCount,
          conversion_rate: conversionRate,
        }
      }
    )

    // 장바구니 담긴 수 많은 순으로 정렬
    cartStatsList.sort((a, b) => b.cart_count - a.cart_count)

    // 2) 장바구니에 과목이 있지만 7일 넘게 결제하지 않은 사용자 목록
    // 기준: created_at이 7일 이전인 장바구니 항목이 있고, 최근 7일간 completed 주문이 없는 사용자
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

    const staleCartUsersMap = new Map<
      string,
      { user_id: string; oldest_item_at: string; cart_count: number }
    >()

    cartItems?.forEach((ci: any) => {
      if (ci.created_at && ci.created_at < sevenDaysAgo) {
        const cur = staleCartUsersMap.get(ci.user_id) || {
          user_id: ci.user_id,
          oldest_item_at: ci.created_at,
          cart_count: 0,
        }
        if (ci.created_at < cur.oldest_item_at) {
          cur.oldest_item_at = ci.created_at
        }
        staleCartUsersMap.set(ci.user_id, cur)
      }
    })

    // 전체 장바구니 아이템 수 반영
    cartItems?.forEach((ci: any) => {
      if (staleCartUsersMap.has(ci.user_id)) {
        staleCartUsersMap.get(ci.user_id)!.cart_count += 1
      }
    })

    const staleUserIds = Array.from(staleCartUsersMap.keys())
    let staleUsersList: any[] = []

    if (staleUserIds.length > 0) {
      const { data: users } = await supabase
        .from('users')
        .select('*')
        .in('id', staleUserIds)

      const userMap = new Map((users || []).map((u: any) => [u.id, u]))

      staleUsersList = staleUserIds.map((uid) => {
        const u = userMap.get(uid)
        const itemInfo = staleCartUsersMap.get(uid)!
        return {
          id: uid,
          email: u?.email || '이메일 없음',
          full_name: u?.full_name || '이름 없음',
          avatar_url: u?.avatar_url || null,
          cart_count: itemInfo.cart_count,
          oldest_item_at: itemInfo.oldest_item_at,
          days_passed: Math.floor(
            (Date.now() - new Date(itemInfo.oldest_item_at).getTime()) /
              (24 * 60 * 60 * 1000)
          ),
        }
      })

      staleUsersList.sort((a, b) => b.days_passed - a.days_passed)
    }

    return NextResponse.json({
      ok: true,
      data: {
        cartStats: cartStatsList,
        staleUsers: staleUsersList,
      },
    })
  } catch (error: any) {
    console.error('Admin carts stats error:', error)
    return NextResponse.json(
      { ok: false, code: 'INTERNAL_ERROR', message: error.message || '장바구니 현황 조회 실패' },
      { status: 500 }
    )
  }
}
