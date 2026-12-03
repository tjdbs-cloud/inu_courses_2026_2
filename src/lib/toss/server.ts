import 'server-only'

export interface ConfirmPaymentParams {
  paymentKey: string
  orderId: string
  amount: number
}

export interface TossPaymentResponse {
  mId?: string
  version?: string
  paymentKey: string
  status: string
  lastTransactionKey?: string
  orderId: string
  orderName: string
  requestedAt?: string
  approvedAt?: string
  useEscrow?: boolean
  cultureExpense?: boolean
  card?: any
  virtualAccount?: any
  transfer?: any
  mobilePhone?: any
  giftCertificate?: any
  cashReceipt?: any
  cashReceipts?: any
  discount?: any
  cancels?: any[]
  secret?: string
  type?: string
  easyPay?: {
    provider: string
    amount: number
    discountAmount: number
  }
  country?: string
  failure?: {
    code: string
    message: string
  }
  isPartialCancelable?: boolean
  receipt?: {
    url: string
  }
  checkout?: {
    url: string
  }
  currency?: string
  totalAmount: number
  balanceAmount?: number
  suppliedAmount?: number
  vat?: number
  taxFreeAmount?: number
  method?: string
}

function getAuthHeader(): string {
  const secretKey = process.env.TOSS_SECRET_KEY
  if (!secretKey) {
    throw new Error('TOSS_SECRET_KEY 환경 변수가 설정되지 않았습니다.')
  }

  // 시크릿 키는 `${TOSS_SECRET_KEY}:`를 base64로 인코딩한 Basic 인증 헤더로 전송
  const basicToken = Buffer.from(`${secretKey}:`).toString('base64')
  return `Basic ${basicToken}`
}

/**
 * 토스 결제 승인 API 호출
 * POST https://api.tosspayments.com/v1/payments/confirm
 */
export async function confirmPayment({
  paymentKey,
  orderId,
  amount,
}: ConfirmPaymentParams): Promise<TossPaymentResponse> {
  const authHeader = getAuthHeader()

  const response = await fetch('https://api.tosspayments.com/v1/payments/confirm', {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      paymentKey,
      orderId,
      amount,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    const errorMsg = data?.message || '결제 승인 처리 중 오류가 발생했습니다.'
    const errorCode = data?.code || 'UNKNOWN_ERROR'
    const error = new Error(`[${errorCode}] ${errorMsg}`)
    ;(error as any).code = errorCode
    ;(error as any).details = data
    throw error
  }

  return data as TossPaymentResponse
}

/**
 * 토스 결제 취소 API 호출
 * POST https://api.tosspayments.com/v1/payments/{paymentKey}/cancel
 */
export async function cancelPayment(
  paymentKey: string,
  cancelReason: string
): Promise<TossPaymentResponse> {
  const authHeader = getAuthHeader()

  const response = await fetch(`https://api.tosspayments.com/v1/payments/${encodeURIComponent(paymentKey)}/cancel`, {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      cancelReason,
    }),
  })

  const data = await response.json()

  if (!response.ok) {
    const errorMsg = data?.message || '결제 취소 처리 중 오류가 발생했습니다.'
    const errorCode = data?.code || 'UNKNOWN_ERROR'
    const error = new Error(`[${errorCode}] ${errorMsg}`)
    ;(error as any).code = errorCode
    ;(error as any).details = data
    throw error
  }

  return data as TossPaymentResponse
}
