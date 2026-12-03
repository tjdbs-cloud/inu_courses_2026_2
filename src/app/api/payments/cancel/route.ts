import { NextRequest, NextResponse } from 'next/server'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { cancelPayment } from '@/lib/toss/server'
import { CART_LIMITS } from '@/constants/cart'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { orderId } = body

    if (!orderId) {
      return NextResponse.json(
        { ok: false, code: 'INVALID_REQUEST', message: '주문 ID(orderId)가 필요합니다.' },
        { status: 400 }
      )
    }

    // 1. 서버 Supabase로 로그인 사용자 확인
    const supabase = await createServerSupabase()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { ok: false, code: 'UNAUTHORIZED', message: '로그인이 필요합니다.' },
        { status: 401 }
      )
    }

    // 2. Admin 클라이언트로 주문 조회
    const admin = createAdminClient()
    const { data: order, error: orderError } = await admin
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single()

    if (orderError || !order) {
      return NextResponse.json(
        { ok: false, code: 'ORDER_NOT_FOUND', message: '해당 주문을 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 3. 조건 검사:
    // 3-1) 로그인 사용자와 주문 소유자가 같은지
    if (order.user_id !== user.id) {
      return NextResponse.json(
        { ok: false, code: 'FORBIDDEN', message: '본인의 주문만 취소할 수 있습니다.' },
        { status: 403 }
      )
    }

    // 3-2) status가 'completed'인지
    if (order.status === 'cancelled') {
      return NextResponse.json(
        { ok: false, code: 'ALREADY_CANCELLED', message: '이미 취소된 주문입니다.' },
        { status: 400 }
      )
    }

    if (order.status !== 'completed') {
      return NextResponse.json(
        { ok: false, code: 'INVALID_ORDER_STATUS', message: '결제 완료된 주문만 취소할 수 있습니다.' },
        { status: 400 }
      )
    }

    // 3-3) 취소 가능 기간 (상수 7일) 안인지 서버에서 다시 검사
    const createdTime = new Date(order.created_at).getTime()
    const cancelLimitTime = createdTime + CART_LIMITS.ORDER_CANCEL_AVAILABLE_DAYS * 24 * 60 * 60 * 1000
    if (Date.now() > cancelLimitTime) {
      return NextResponse.json(
        {
          ok: false,
          code: 'PERIOD_EXPIRED',
          message: `주문 후 ${CART_LIMITS.ORDER_CANCEL_AVAILABLE_DAYS}일이 지나 취소할 수 없습니다.`,
        },
        { status: 400 }
      )
    }

    // 4. payment_key가 있으면 토스 결제 취소 API 호출
    if (order.payment_key) {
      try {
        await cancelPayment(order.payment_key, '사용자 주문 취소')
      } catch (tossError: any) {
        console.error('Toss cancelPayment error:', tossError)
        return NextResponse.json(
          {
            ok: false,
            code: tossError?.code || 'CANCEL_PAYMENT_FAILED',
            message: tossError?.message || '결제 취소 처리 중 오류가 발생했습니다.',
          },
          { status: 400 }
        )
      }
    }

    // 5. 성공했을 때 (또는 payment_key가 없는 기존 주문) status를 'cancelled'로, cancelled_at을 now()로 업데이트
    const cancelledAt = new Date().toISOString()
    const { error: updateError } = await admin
      .from('orders')
      .update({
        status: 'cancelled',
        cancelled_at: cancelledAt,
      })
      .eq('id', order.id)

    if (updateError) {
      console.error('Failed to update order status to cancelled:', updateError)
      return NextResponse.json(
        { ok: false, code: 'UPDATE_FAILED', message: '주문 상태 변경에 실패했습니다.' },
        { status: 500 }
      )
    }

    return NextResponse.json(
      {
        ok: true,
        orderId: order.id,
        orderNumber: order.order_number,
        cancelledAt,
      },
      { status: 200 }
    )
  } catch (error: any) {
    console.error('Unhandled error in payment cancel route:', error)
    return NextResponse.json(
      {
        ok: false,
        code: 'INTERNAL_SERVER_ERROR',
        message: error?.message || '서버 오류가 발생했습니다.',
      },
      { status: 500 }
    )
  }
}
