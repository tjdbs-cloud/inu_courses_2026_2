import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const category = searchParams.get('category')
    const area = searchParams.get('area')
    const search = searchParams.get('search')

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    // 서버 환경변수 SUPABASE_SERVICE_ROLE_KEY를 사용하여 Supabase DB에서 과목 데이터 직접 조회
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

    const supabase = createClient(supabaseUrl, supabaseKey)

    let allCourses: any[] = []
    let from = 0
    const step = 1000

    while (true) {
      let query = supabase
        .from('inu_table')
        .select('*')
        .neq('is_visible', false)
        .range(from, from + step - 1)

      if (category) {
        query = query.eq('이수구분', category)
      }
      if (area) {
        query = query.eq('이수영역', area)
      }
      if (search) {
        query = query.ilike('교과목명', `%${search}%`)
      }

      const { data, error } = await query

      if (error) {
        console.error('API Error fetching courses:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      if (!data || data.length === 0) break
      allCourses.push(...data)
      if (data.length < step) break
      from += step
    }

    return NextResponse.json({ courses: allCourses })
  } catch (err: any) {
    if (err?.digest === 'NEXT_PRERENDER_INTERRUPTED') {
      throw err
    }
    console.error('API Error:', err)
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
