import { NextRequest, NextResponse } from 'next/server'
import { createClient as createServerSupabase } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { confirmPayment } from '@/lib/toss/server'

export async function POST(request: NextRequest) {
  try {
    // 1. 요청 값 파싱: paymentKey, orderId (order_number), amount
    const body = await request.json()
    const { paymentKey, orderId: orderNumber, amount } = body

    if (!paymentKey || !orderNumber || amount === undefined) {
      return NextResponse.json(
        { ok: false, code: 'INVALID_REQUEST', message: '필수 요청 파라미터가 누락되었습니다.' },
        { status: 400 }
      )
    }

    // 2. 서버 supabase로 현재 로그인 사용자 확인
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

    // 3. admin 클라이언트로 사용자 정지 여부 및 order_number에 해당하는 주문 조회 및 조건 검사
    const admin = createAdminClient()

    // 3-0) 정지된 사용자인지 검사
    const { data: userData } = await admin
      .from('users')
      .select('is_blocked')
      .eq('id', user.id)
      .single()

    if (userData?.is_blocked) {
      return NextResponse.json(
        { ok: false, code: 'USER_BLOCKED', message: '정지된 사용자 계정입니다. 결제를 진행할 수 없습니다.' },
        { status: 403 }
      )
    }

    const { data: order, error: orderError } = await admin
      .from('orders')
      .select('*')
      .eq('order_number', orderNumber)
      .single()

    if (orderError || !order) {
      return NextResponse.json(
        { ok: false, code: 'ORDER_NOT_FOUND', message: '해당 주문을 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 3-1) 주문의 user_id가 로그인 사용자와 같은지 검사
    if (order.user_id !== user.id) {
      return NextResponse.json(
        { ok: false, code: 'FORBIDDEN', message: '해당 주문에 대한 권한이 없습니다.' },
        { status: 403 }
      )
    }

    // 3-2) status가 'pending'인지 검사
    // 이미 completed면 승인 API를 중복 호출하지 않고 성공 응답 반환 (멱등성 보장)
    if (order.status === 'completed') {
      return NextResponse.json({ ok: true, orderId: order.id }, { status: 200 })
    }

    if (order.status !== 'pending') {
      return NextResponse.json(
        { ok: false, code: 'INVALID_ORDER_STATUS', message: `결제 가능한 상태가 아닙니다. (현재 상태: ${order.status})` },
        { status: 400 }
      )
    }

    // 3-3) amount가 orders.total_price와 같은지 검사
    const requestAmount = Number(amount)
    if (requestAmount !== Number(order.total_price)) {
      return NextResponse.json(
        {
          ok: false,
          code: 'AMOUNT_MISMATCH',
          message: `결제 금액이 일치하지 않습니다. (요청: ${requestAmount}원, 주문: ${order.total_price}원)`,
        },
        { status: 400 }
      )
    }

    // 4. confirmPayment 토스 API 호출
    let tossResponse
    try {
      tossResponse = await confirmPayment({
        paymentKey,
        orderId: orderNumber,
        amount: requestAmount,
      })
    } catch (tossError: any) {
      console.error('Toss confirmPayment error:', tossError)

      // 6. 결제 승인 실패 시: status를 'failed'로, fail_reason에 토스 에러 메시지 저장
      const failReason = tossError?.details?.message || tossError?.message || '결제 승인 실패'
      await admin
        .from('orders')
        .update({
          status: 'failed',
          payment_key: paymentKey,
          fail_reason: failReason,
        })
        .eq('id', order.id)

      return NextResponse.json(
        {
          ok: false,
          code: tossError?.code || 'PAYMENT_FAILED',
          message: failReason,
        },
        { status: 400 }
      )
    }

    // 5. 성공 시: status를 'completed'로, payment_key, payment_method, paid_at 저장
    // 결제 수단 판별 (easyPay, method, card 등)
    const paymentMethod =
      tossResponse.easyPay?.provider ||
      tossResponse.method ||
      (tossResponse.card ? '카드' : '기타')

    const paidAt = tossResponse.approvedAt || new Date().toISOString()

    const { error: updateError } = await admin
      .from('orders')
      .update({
        status: 'completed',
        payment_key: tossResponse.paymentKey || paymentKey,
        payment_method: paymentMethod,
        paid_at: paidAt,
      })
      .eq('id', order.id)

    if (updateError) {
      console.error('Failed to update order to completed:', updateError)
    }

    // 해당 사용자의 cart_items 비우기
    const { error: cartError } = await admin
      .from('cart_items')
      .delete()
      .eq('user_id', user.id)

    if (cartError) {
      console.error('Failed to clear cart_items after payment completion:', cartError)
    }

    return NextResponse.json({ ok: true, orderId: order.id }, { status: 200 })
  } catch (error: any) {
    console.error('Unhandled error in payment confirm route:', error)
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
