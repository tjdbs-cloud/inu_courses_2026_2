import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/'

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error && data.user) {
      // 서버 측에서도 DB users 테이블에 upsert 동기화
      try {
        const u = data.user
        const fullName =
          u.user_metadata?.full_name || u.user_metadata?.name || ''
        const avatarUrl =
          u.user_metadata?.avatar_url || u.user_metadata?.picture || ''

        await supabase.from('users').upsert(
          {
            id: u.id,
            email: u.email,
            full_name: fullName,
            avatar_url: avatarUrl,
            provider: 'google',
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        )
      } catch (e) {
        console.error('Server callback sync error:', e)
      }

      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // 오류 시 메인 페이지로 복귀
  return NextResponse.redirect(`${origin}/`)
}
