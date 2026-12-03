import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifyAdminToken } from '@/lib/admin/auth'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const token = req.cookies.get('admin_session')?.value
    const isAuth = await verifyAdminToken(token)
    if (!isAuth) {
      return NextResponse.json(
        { ok: false, code: 'UNAUTHORIZED', message: '관리자 권한이 없습니다.' },
        { status: 401 }
      )
    }

    const { id: userId } = await params
    const supabase = createAdminClient()

    // 1. 사용자 기본 정보
    const { data: user, error: userErr } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single()

    if (userErr || !user) {
      return NextResponse.json(
        { ok: false, code: 'NOT_FOUND', message: '사용자를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 2. 주문 내역 목록 (order_items 포함)
    const { data: orders, error: orderErr } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (orderErr) throw orderErr

    // 3. 현재 장바구니 과목 목록
    const { data: cartItems, error: cartErr } = await supabase
      .from('cart_items')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (cartErr) throw cartErr

    // 장바구니 교과목 세부 정보 매핑
    let fullCartItems: any[] = []
    if (cartItems && cartItems.length > 0) {
      const courseIds = cartItems.map((ci) => ci.course_id)
      const { data: courses } = await supabase
        .from('courses')
        .select('*')
        .in('id', courseIds)

      const courseMap = new Map((courses || []).map((c: any) => [c.id, c]))
      fullCartItems = cartItems.map((ci) => ({
        ...ci,
        course: courseMap.get(ci.course_id) || null,
      }))
    }

    return NextResponse.json({
      ok: true,
      data: {
        user,
        orders: orders || [],
        cartItems: fullCartItems,
      },
    })
  } catch (error: any) {
    console.error('Admin user detail API error:', error)
    return NextResponse.json(
      { ok: false, code: 'INTERNAL_ERROR', message: error.message || '상세 조회 실패' },
      { status: 500 }
    )
  }
}
