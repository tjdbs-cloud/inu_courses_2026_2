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
    const statusFilter = searchParams.get('status') || 'all' // all | pending | completed | failed | cancelled
    const startDate = searchParams.get('startDate') || ''
    const endDate = searchParams.get('endDate') || ''
    const query = searchParams.get('query')?.trim() || ''
    const page = Math.max(parseInt(searchParams.get('page') || '1', 10), 1)
    const limit = 20

    const supabase = createAdminClient()

    // 1. users 목록 (이메일 매핑용)
    const { data: users } = await supabase.from('users').select('id, email, full_name')
    const userMap = new Map((users || []).map((u: any) => [u.id, u]))

    // 2. orders 목록 조회 (order_items 포함)
    let ordersQuery = supabase
      .from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false })

    if (statusFilter && statusFilter !== 'all') {
      ordersQuery = ordersQuery.eq('status', statusFilter)
    }

    if (startDate) {
      ordersQuery = ordersQuery.gte('created_at', `${startDate}T00:00:00.000Z`)
    }

    if (endDate) {
      ordersQuery = ordersQuery.lte('created_at', `${endDate}T23:59:59.999Z`)
    }

    const { data: orders, error: orderErr } = await ordersQuery

    if (orderErr) throw orderErr

    let orderList = (orders || []).map((o: any) => {
      const u = userMap.get(o.user_id)
      const items = o.order_items || []
      const repName = items[0]?.교과목명 || '수강 교과목'
      const title =
        items.length > 1 ? `${repName} 외 ${items.length - 1}건` : repName

      return {
        id: o.id,
        order_number: o.order_number,
        user_id: o.user_id,
        user_email: u?.email || '이메일 없음',
        user_name: u?.full_name || '이름 없음',
        rep_title: title,
        total_count: o.total_count || items.length,
        total_credits: o.total_credits || 0,
        total_price: o.total_price || 0,
        payment_method: o.payment_method || '-',
        payment_key: o.payment_key || null,
        status: o.status,
        fail_reason: o.fail_reason || null,
        cancel_reason: o.cancel_reason || null,
        cancelled_by: o.cancelled_by || null,
        paid_at: o.paid_at || null,
        cancelled_at: o.cancelled_at || null,
        created_at: o.created_at,
        order_items: items,
      }
    })

    // 검색 필터링 (주문번호, 이메일)
    if (query) {
      const q = query.toLowerCase()
      orderList = orderList.filter(
        (o) =>
          o.order_number.toLowerCase().includes(q) ||
          o.user_email.toLowerCase().includes(q)
      )
    }

    // 페이지네이션
    const totalCount = orderList.length
    const totalPages = Math.ceil(totalCount / limit) || 1
    const offset = (page - 1) * limit
    const paginatedOrders = orderList.slice(offset, offset + limit)

    return NextResponse.json({
      ok: true,
      data: {
        orders: paginatedOrders,
        allFilteredOrders: orderList, // CSV 다운로드용
        pagination: {
          page,
          limit,
          totalCount,
          totalPages,
        },
      },
    })
  } catch (error: any) {
    console.error('Admin orders API error:', error)
    return NextResponse.json(
      { ok: false, code: 'INTERNAL_ERROR', message: error.message || '주문 목록 조회 실패' },
      { status: 500 }
    )
  }
}
