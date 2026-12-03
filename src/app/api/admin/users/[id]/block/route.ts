import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifyAdminToken } from '@/lib/admin/auth'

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

    const { id: userId } = await params
    const body = await req.json().catch(() => ({}))
    const { is_blocked } = body

    if (typeof is_blocked !== 'boolean') {
      return NextResponse.json(
        { ok: false, code: 'INVALID_INPUT', message: 'is_blocked 필드가 필요합니다.' },
        { status: 400 }
      )
    }

    const supabase = createAdminClient()

    const { error } = await supabase
      .from('users')
      .update({ is_blocked, updated_at: new Date().toISOString() })
      .eq('id', userId)

    if (error) throw error

    // 관리자 로그 기록
    const { logAdminAction } = await import('@/lib/admin/logger')
    await logAdminAction({
      action: 'user_block',
      target_id: userId,
      detail: { is_blocked },
    })

    return NextResponse.json({
      ok: true,
      message: is_blocked ? '사용자가 계정 정지 처리되었습니다.' : '계정 정지가 해제되었습니다.',
      is_blocked,
    })
  } catch (error: any) {
    console.error('Admin block user API error:', error)
    return NextResponse.json(
      { ok: false, code: 'INTERNAL_ERROR', message: error.message || '처리 중 오류 발생' },
      { status: 500 }
    )
  }
}
