/**
 * 수강 신청 및 장바구니 관련 전역 정책 상수
 */
export const CART_LIMITS = {
  /** 최대 담을 수 있는 총 학점 제한 */
  MAX_CREDITS: 18,
  /** 주문 취소 가능 기간 (일 단위) */
  ORDER_CANCEL_AVAILABLE_DAYS: 7,
} as const
