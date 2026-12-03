import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { id, email, full_name, avatar_url, provider } = body

    if (!id) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 })
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

    // SUPABASE_SERVICE_ROLE_KEY를 사용하여 RLS 및 권한 제약 없이 users 테이블에 upsert
    const supabase = createClient(supabaseUrl, serviceRoleKey)

    const { data, error } = await supabase
      .from('users')
      .upsert(
        {
          id,
          email,
          full_name,
          avatar_url,
          provider: provider || 'google',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      )
      .select()
      .single()

    if (error) {
      console.error('API /api/users/sync error:', error)
      return NextResponse.json({ error: error.message, code: error.code }, { status: 500 })
    }

    return NextResponse.json({ success: true, user: data })
  } catch (err: any) {
    console.error('API /api/users/sync exception:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
