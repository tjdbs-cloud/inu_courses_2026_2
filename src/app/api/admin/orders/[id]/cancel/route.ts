import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifyAdminToken } from '@/lib/admin/auth'
import { cancelPayment } from '@/lib/toss/server'

export async function POST(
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

    const { id: orderId } = await params
    const body = await req.json().catch(() => ({}))
    const { reason } = body

    if (!reason || !reason.trim()) {
      return NextResponse.json(
        { ok: false, code: 'INVALID_INPUT', message: '취소 사유를 입력해 주세요.' },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()

    // 주문 조회
    const { data: order, error: orderErr } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single()

    if (orderErr || !order) {
      return NextResponse.json(
        { ok: false, code: 'ORDER_NOT_FOUND', message: '해당 주문을 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    if (order.status !== 'completed') {
      return NextResponse.json(
        { ok: false, code: 'INVALID_STATUS', message: '결제 완료(completed) 상태의 주문만 취소할 수 있습니다.' },
        { status: 400 }
      )
    }

    // 토스 결제 취소 호출 (payment_key가 있는 경우)
    if (order.payment_key) {
      try {
        await cancelPayment(order.payment_key, `[관리자 취소] ${reason.trim()}`)
      } catch (tossErr: any) {
        console.error('Toss payment cancel failed:', tossErr)
        return NextResponse.json(
          { ok: false, code: 'TOSS_CANCEL_FAILED', message: tossErr.message || '토스 결제 취소에 실패했습니다.' },
          { status: 500 }
        )
      }
    }

    // orders 테이블 상태 업데이트 (관리자에게는 7일 제한 없음)
    const { error: updateErr } = await supabase
      .from('orders')
      .update({
        status: 'cancelled',
        cancelled_at: new Date().toISOString(),
        cancelled_by: 'admin',
        cancel_reason: reason.trim(),
      })
      .eq('id', orderId)

    if (updateErr) throw updateErr

    // 관리자 로그 기록
    const { logAdminAction } = await import('@/lib/admin/logger')
    await logAdminAction({
      action: 'order_cancel',
      target_id: orderId,
      detail: {
        order_number: order.order_number,
        reason: reason.trim(),
        total_price: order.total_price,
      },
    })

    return NextResponse.json({
      ok: true,
      message: '관리자 결제 취소가 성공적으로 완료되었습니다.',
    })
  } catch (error: any) {
    console.error('Admin order cancel error:', error)
    return NextResponse.json(
      { ok: false, code: 'INTERNAL_ERROR', message: error.message || '취소 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
