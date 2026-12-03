import { NextResponse } from 'next/server'

export async function POST() {
  const response = NextResponse.json({
    ok: true,
    message: '관리자 로그아웃 완료',
  })

  // admin_session 쿠키 삭제
  response.cookies.set('admin_session', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 0,
    path: '/',
  })

  return response
}
