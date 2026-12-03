import { createClient } from '@/lib/supabase/client'

export interface OrderItem {
  id: string
  order_id: string
  course_id: number
  학수번호: string | null
  교과목명: string
  담당교수: string | null
  시간표: string | null
  이수구분: string | null
  이수영역: string | null
  학점: number | null
  수강가격: number | null
}

export interface Order {
  id: string
  order_number: string
  user_id: string
  total_count: number
  total_credits: number
  total_price: number
  status: 'pending' | 'completed' | 'cancelled' | 'failed'
  created_at: string
  cancelled_at: string | null
  payment_key?: string | null
  payment_method?: string | null
  paid_at?: string | null
  fail_reason?: string | null
  order_items?: OrderItem[]
}

export interface CreateOrderResult {
  id: string
  order_number: string
  total_price: number
  orderName: string
  status: 'pending'
}

export interface CancelOrderResult {
  order_id: string
  order_number: string
  status: 'cancelled'
  cancelled_at: string
}

/**
 * 현재 로그인한 사용자의 장바구니 항목으로 새 주문 생성 (RPC create_order)
 */
export async function createOrder(): Promise<{ success: boolean; data?: CreateOrderResult; message?: string }> {
  try {
    const supabase = createClient()
    const { data, error } = await supabase.rpc('create_order')

    if (error) {
      console.error('Error calling create_order:', error)
      return { success: false, message: error.message }
    }

    return { success: true, data: data as CreateOrderResult }
  } catch (err: any) {
    console.error('Unexpected error in createOrder:', err)
    return { success: false, message: err?.message || '주문 생성 중 오류가 발생했습니다.' }
  }
}

/**
 * 로그인한 사용자의 모든 주문 목록 조회 (최신순 정렬, 대표 과목 스냅샷 포함)
 * completed, cancelled 상태인 주문만 조회 (pending, failed 제외)
 */
export async function getOrders(): Promise<{ success: boolean; data?: Order[]; message?: string }> {
  try {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .in('status', ['completed', 'cancelled'])
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching orders:', error)
      return { success: false, message: error.message }
    }

    return { success: true, data: (data as unknown as Order[]) || [] }
  } catch (err: any) {
    console.error('Unexpected error in getOrders:', err)
    return { success: false, message: err?.message || '주문 내역을 불러오는 중 오류가 발생했습니다.' }
  }
}

/**
 * 특정 주문 상세 정보 및 소속 과목 스냅샷 항목(order_items) 조회
 */
export async function getOrderDetail(orderId: string): Promise<{ success: boolean; data?: Order; message?: string }> {
  try {
    const supabase = createClient()
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('id', orderId)
      .single()

    if (error) {
      console.error('Error fetching order detail:', error)
      return { success: false, message: error.message }
    }

    return { success: true, data: data as Order }
  } catch (err: any) {
    console.error('Unexpected error in getOrderDetail:', err)
    return { success: false, message: err?.message || '주문 상세 정보를 불러오는 중 오류가 발생했습니다.' }
  }
}

/**
 * 주문 / 결제 취소 처리 (/api/payments/cancel POST 호출)
 */
export async function cancelOrder(orderId: string): Promise<{ success: boolean; data?: CancelOrderResult; message?: string }> {
  try {
    const res = await fetch('/api/payments/cancel', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ orderId }),
    })

    const data = await res.json()

    if (!res.ok || !data.ok) {
      return { success: false, message: data?.message || '결제 취소 처리에 실패했습니다.' }
    }

    return {
      success: true,
      data: {
        order_id: data.orderId,
        order_number: data.orderNumber,
        status: 'cancelled',
        cancelled_at: data.cancelledAt,
      },
    }
  } catch (err: any) {
    console.error('Unexpected error in cancelOrder:', err)
    return { success: false, message: err?.message || '결제 취소 중 오류가 발생했습니다.' }
  }
}
