import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'

export interface LogAdminActionParams {
  action: 'order_cancel' | 'course_update' | 'user_block' | string
  target_id: string
  detail?: Record<string, any>
}

/**
 * 관리자 활동 로그 기록 (service role 전용)
 */
export async function logAdminAction({
  action,
  target_id,
  detail = {},
}: LogAdminActionParams): Promise<void> {
  try {
    const supabase = createAdminClient()
    const { error } = await supabase.from('admin_logs').insert({
      action,
      target_id,
      detail,
      created_at: new Date().toISOString(),
    })
    if (error) {
      console.error('Failed to insert admin log:', error)
    }
  } catch (err) {
    console.error('Error logging admin action:', err)
  }
}
