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
    const query = searchParams.get('query')?.trim() || ''
    const sortBy = searchParams.get('sortBy') || 'created_at' // 'created_at' | 'total_spent'
    const page = Math.max(parseInt(searchParams.get('page') || '1', 10), 1)
    const limit = 20

    const supabase = createAdminClient()

    // 1. users 전체 목록 조회
    const { data: users, error: userErr } = await supabase
      .from('users')
      .select('id, email, full_name, avatar_url, provider, created_at, updated_at, is_blocked')

    if (userErr) throw userErr

    // 2. orders 전체 조회 (completed 주문 계산용)
    const { data: orders, error: orderErr } = await supabase
      .from('orders')
      .select('user_id, status, total_price')

    if (orderErr) throw orderErr

    // 3. cart_items 전체 조회 (장바구니 담긴 수 계산용)
    const { data: cartItems, error: cartErr } = await supabase
      .from('cart_items')
      .select('user_id')

    if (cartErr) throw cartErr

    // 사용자별 통계 집계
    const userOrderStats = new Map<string, { completedCount: number; totalSpent: number }>()
    orders?.forEach((o) => {
      if (o.status === 'completed') {
        const cur = userOrderStats.get(o.user_id) || { completedCount: 0, totalSpent: 0 }
        cur.completedCount += 1
        cur.totalSpent += o.total_price || 0
        userOrderStats.set(o.user_id, cur)
      }
    })

    const userCartStats = new Map<string, number>()
    cartItems?.forEach((ci) => {
      userCartStats.set(ci.user_id, (userCartStats.get(ci.user_id) || 0) + 1)
    })

    // 사용자 정보 가공
    let userList = (users || []).map((u) => {
      const stats = userOrderStats.get(u.id) || { completedCount: 0, totalSpent: 0 }
      const cartCount = userCartStats.get(u.id) || 0

      return {
        id: u.id,
        email: u.email || '이메일 없음',
        full_name: u.full_name || '이름 없음',
        avatar_url: u.avatar_url || null,
        provider: u.provider || 'google',
        created_at: u.created_at,
        last_sign_in_at: u.updated_at || u.created_at,
        is_blocked: !!u.is_blocked,
        completed_orders_count: stats.completedCount,
        total_spent: stats.totalSpent,
        cart_count: cartCount,
      }
    })

    // 검색 필터링 (이름, 이메일)
    if (query) {
      const q = query.toLowerCase()
      userList = userList.filter(
        (u) =>
          u.full_name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)
      )
    }

    // 정렬 (가입일순 또는 결제금액순)
    if (sortBy === 'total_spent') {
      userList.sort((a, b) => b.total_spent - a.total_spent)
    } else {
      // created_at 최신순
      userList.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    }

    // 페이지네이션 (한 페이지 20명)
    const totalCount = userList.length
    const totalPages = Math.ceil(totalCount / limit) || 1
    const offset = (page - 1) * limit
    const paginatedUsers = userList.slice(offset, offset + limit)

    return NextResponse.json({
      ok: true,
      data: {
        users: paginatedUsers,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages,
        },
      },
    })
  } catch (error: any) {
    console.error('Admin users API error:', error)
    return NextResponse.json(
      { ok: false, code: 'INTERNAL_ERROR', message: error.message || '사용자 목록 조회 실패' },
      { status: 500 }
    )
  }
}
