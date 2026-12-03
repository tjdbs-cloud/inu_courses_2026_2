import 'server-only'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

const SESSION_COOKIE_NAME = 'admin_session'
const SESSION_DURATION_MS = 2 * 60 * 60 * 1000 // 2 hours

function getSecretKey(): string {
  const secret = process.env.ADMIN_SESSION_SECRET
  if (!secret) {
    throw new Error('ADMIN_SESSION_SECRET 환경 변수가 설정되지 않았습니다.')
  }
  return secret
}

async function getCryptoKey(secret: string): Promise<CryptoKey> {
  const enc = new TextEncoder()
  return await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  )
}

function bufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function hexToBuffer(hex: string): ArrayBuffer {
  const buffer = new ArrayBuffer(hex.length / 2)
  const view = new Uint8Array(buffer)
  for (let i = 0; i < hex.length; i += 2) {
    view[i / 2] = parseInt(hex.substring(i, i + 2), 16)
  }
  return buffer
}

function base64UrlEncode(str: string): string {
  const base64 = Buffer.from(str, 'utf8').toString('base64')
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/')
  while (base64.length % 4) {
    base64 += '='
  }
  return Buffer.from(base64, 'base64').toString('utf8')
}

/**
 * 관리자 세션 토큰 생성 (HMAC-SHA256 서명)
 * format: payloadBase64Url.signatureHex
 */
export async function createAdminToken(): Promise<string> {
  const secret = getSecretKey()
  const payload = {
    role: 'admin',
    exp: Date.now() + SESSION_DURATION_MS,
    iat: Date.now(),
  }

  const payloadB64 = base64UrlEncode(JSON.stringify(payload))
  const key = await getCryptoKey(secret)
  const enc = new TextEncoder()
  const signatureBuffer = await crypto.subtle.sign('HMAC', key, enc.encode(payloadB64))
  const signatureHex = bufferToHex(signatureBuffer)

  return `${payloadB64}.${signatureHex}`
}

/**
 * 관리자 세션 토큰 검증
 */
export async function verifyAdminToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false

  const parts = token.split('.')
  if (parts.length !== 2) return false

  const [payloadB64, signatureHex] = parts
  const secret = getSecretKey()

  try {
    const key = await getCryptoKey(secret)
    const enc = new TextEncoder()
    const signatureBuffer = hexToBuffer(signatureHex)

    const isValid = await crypto.subtle.verify(
      'HMAC',
      key,
      signatureBuffer,
      enc.encode(payloadB64)
    )

    if (!isValid) return false

    // 만료 시간 및 페이로드 검증
    const payloadStr = base64UrlDecode(payloadB64)
    const payload = JSON.parse(payloadStr)

    if (payload.role !== 'admin') return false
    if (!payload.exp || Date.now() > payload.exp) return false

    return true
  } catch {
    return false
  }
}

/**
 * 현재 요청 쿠키에서 관리자 세션 확인
 */
export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value
  return await verifyAdminToken(token)
}

/**
 * 관리자 인증 검증 함수
 * 이후 모든 /api/admin/* 라우트와 /admin 페이지에서 이 함수를 사용
 * 세션이 없을 시 메인 페이지('/')로 redirect
 */
export async function requireAdmin(): Promise<void> {
  const isAuth = await isAdminAuthenticated()
  if (!isAuth) {
    redirect('/')
  }
}
