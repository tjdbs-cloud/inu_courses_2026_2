import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { verifyAdminToken } from '@/lib/admin/auth'
import { logAdminAction } from '@/lib/admin/logger'

export async function PATCH(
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

    const { id } = await params
    const courseId = parseInt(id, 10)
    if (isNaN(courseId)) {
      return NextResponse.json(
        { ok: false, code: 'INVALID_ID', message: '올바르지 않은 과목 ID입니다.' },
        { status: 400 }
      )
    }

    const body = await req.json().catch(() => ({}))
    const {
      담당교수,
      '시간표(교시)': timetablePeriod,
      '시간표(시간)': timetableTime,
      정원,
      단가,
      수강가격,
      is_visible,
    } = body

    const updateData: Record<string, any> = {}

    if (담당교수 !== undefined) updateData['담당교수'] = 담당교수
    if (timetablePeriod !== undefined) updateData['시간표(교시)'] = timetablePeriod
    if (timetableTime !== undefined) updateData['시간표(시간)'] = timetableTime
    if (정원 !== undefined) updateData['정원'] = Number(정원)
    if (단가 !== undefined) updateData['단가'] = Number(단가)
    if (수강가격 !== undefined) updateData['수강가격'] = Number(수강가격)
    if (is_visible !== undefined) updateData['is_visible'] = Boolean(is_visible)

    const supabase = createAdminClient()

    // 기존 데이터 조회
    const { data: prevCourse, error: prevErr } = await supabase
      .from('inu_table')
      .select('*')
      .eq('순번', courseId)
      .single()

    if (prevErr || !prevCourse) {
      return NextResponse.json(
        { ok: false, code: 'COURSE_NOT_FOUND', message: '교과목을 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    const { data: updatedCourse, error: updateErr } = await supabase
      .from('inu_table')
      .update(updateData)
      .eq('순번', courseId)
      .select()
      .single()

    if (updateErr) throw updateErr

    // 관리자 로그 기록
    await logAdminAction({
      action: 'course_update',
      target_id: String(courseId),
      detail: {
        교과목명: prevCourse.교과목명,
        changes: updateData,
      },
    })

    return NextResponse.json({
      ok: true,
      message: '교과목 정보가 성공적으로 수정되었습니다.',
      data: updatedCourse,
    })
  } catch (error: any) {
    console.error('Admin course update error:', error)
    return NextResponse.json(
      { ok: false, code: 'INTERNAL_ERROR', message: error.message || '수정 중 오류 발생' },
      { status: 500 }
    )
  }
}
