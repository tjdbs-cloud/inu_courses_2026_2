import { NextRequest, NextResponse } from 'next/server'
import crypto from 'crypto'
import { createAdminToken } from '@/lib/admin/auth'

// IP별 로그인 실패 횟수 및 잠금 관리 (메모리 저장소)
interface AttemptRecord {
  count: number
  lockUntil: number
}

const loginAttempts = new Map<string, AttemptRecord>()

const MAX_ATTEMPTS = 5
const LOCK_TIME_MS = 5 * 60 * 1000 // 5분
const SESSION_DURATION_SECONDS = 2 * 60 * 60 // 2시간

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  const realIp = req.headers.get('x-real-ip')
  if (realIp) {
    return realIp.trim()
  }
  return '127.0.0.1'
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req)
    const now = Date.now()
    const attempt = loginAttempts.get(ip)

    // 5회 연속 실패 시 5분간 잠금 검사
    if (attempt && attempt.lockUntil > now) {
      const remainingSeconds = Math.ceil((attempt.lockUntil - now) / 1000)
      return NextResponse.json(
        {
          ok: false,
          code: 'RATE_LIMIT_EXCEEDED',
          message: `로그인 시도가 5회 초과되었습니다. ${Math.ceil(remainingSeconds / 60)}분 후 다시 시도해 주세요.`,
        },
        { status: 429 }
      )
    }

    const body = await req.json().catch(() => ({}))
    const { password } = body

    if (!password || typeof password !== 'string') {
      return NextResponse.json(
        { ok: false, code: 'INVALID_INPUT', message: '비밀번호를 입력해 주세요.' },
        { status: 400 }
      )
    }

    const adminPassword = process.env.ADMIN_PASSWORD
    if (!adminPassword) {
      console.error('ADMIN_PASSWORD 환경 변수가 설정되지 않았습니다.')
      return NextResponse.json(
        { ok: false, code: 'SERVER_CONFIG_ERROR', message: '서버 설정 오류입니다.' },
        { status: 500 }
      )
    }

    // crypto.timingSafeEqual 사용 (길이가 다른 경우 timing attack을 방지하기 위해 sha256 해시 후 비교)
    const inputHash = crypto.createHash('sha256').update(password).digest()
    const targetHash = crypto.createHash('sha256').update(adminPassword).digest()

    const isMatch = crypto.timingSafeEqual(inputHash, targetHash)

    if (!isMatch) {
      // 실패 횟수 증가
      const currentCount = (attempt?.count || 0) + 1
      if (currentCount >= MAX_ATTEMPTS) {
        loginAttempts.set(ip, {
          count: currentCount,
          lockUntil: now + LOCK_TIME_MS,
        })
        return NextResponse.json(
          {
            ok: false,
            code: 'RATE_LIMIT_EXCEEDED',
            message: '비밀번호를 5회 연속 잘못 입력했습니다. 5분 동안 로그인이 제한됩니다.',
          },
          { status: 429 }
        )
      } else {
        loginAttempts.set(ip, {
          count: currentCount,
          lockUntil: 0,
        })
        return NextResponse.json(
          {
            ok: false,
            code: 'INVALID_PASSWORD',
            message: '비밀번호가 올바르지 않습니다.',
            remainingAttempts: MAX_ATTEMPTS - currentCount,
          },
          { status: 401 }
        )
      }
    }

    // 로그인 성공 시 실패 기록 초기화
    loginAttempts.delete(ip)

    // 세션 토큰 생성
    const token = await createAdminToken()

    const response = NextResponse.json({
      ok: true,
      message: '관리자 인증 성공',
    })

    // httpOnly, secure, sameSite=strict 쿠키 설정 (2시간)
    response.cookies.set('admin_session', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: SESSION_DURATION_SECONDS,
      path: '/',
    })

    return response
  } catch (error: any) {
    console.error('Admin login error:', error)
    return NextResponse.json(
      { ok: false, code: 'INTERNAL_ERROR', message: '로그인 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
