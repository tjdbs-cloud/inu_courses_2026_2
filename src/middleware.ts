import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminToken } from '@/lib/admin/auth'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // /admin 및 하위 경로 보호
  if (pathname.startsWith('/admin')) {
    const adminSessionToken = request.cookies.get('admin_session')?.value

    const isValid = await verifyAdminToken(adminSessionToken)
    if (!isValid) {
      // 세션이 유효하지 않으면 메인 페이지로 redirect
      const url = request.nextUrl.clone()
      url.pathname = '/'
      url.search = ''
      return NextResponse.redirect(url)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*'],
}
