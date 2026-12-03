'use client'

import React, { useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

export default function AuthPage() {
  const { user, signInWithGoogle, loading } = useAuth()
  const router = useRouter()

  // 이미 로그인된 상태라면 메인 페이지로 자동 이동
  useEffect(() => {
    if (!loading && user) {
      router.push('/')
    }
  }, [user, loading, router])

  const handleGoogleLogin = async () => {
    try {
      await signInWithGoogle()
    } catch (e) {
      console.error(e)
    }
  }

  return (
    <div className="min-h-screen bg-[#0e0e11] text-zinc-100 flex flex-col justify-center items-center p-4">
      {/* 상단 홈 돌아가기 버튼 */}
      <div className="w-full max-w-sm mb-4 flex items-center justify-start">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-100 transition-colors py-1.5 px-3 rounded-xl hover:bg-zinc-800/60"
        >
          <ArrowLeft size={14} />
          <span>메인으로 돌아가기</span>
        </Link>
      </div>

      {/* 메인 로그인 카드 */}
      <div className="w-full max-w-sm bg-[#18181b] border border-zinc-800/90 rounded-3xl shadow-2xl p-7 flex flex-col items-center text-center">
        {/* 상단 Mascot 이미지 배치 */}
        <div className="relative w-32 h-32 my-2 rounded-2xl overflow-hidden bg-white/5 border border-zinc-700/50 flex items-center justify-center shadow-inner">
          <Image
            src="/Mascot.jpg"
            alt="INU 마스코트"
            width={128}
            height={128}
            className="object-cover w-full h-full"
            priority
          />
        </div>

        {/* 타이틀 및 서브텍스트 */}
        <div className="mt-4 space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>인천대학교 교과목 조회</span>
          </div>
          <h2 className="text-2xl font-bold text-zinc-100 tracking-tight pt-1">
            환영합니다!
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed max-w-[250px]">
            Google 계정 하나로 간편하게 로그인하고 원하는 교과목을 관리해보세요.
          </p>
        </div>

        {/* Google 로그인 단일 버튼 */}
        <div className="w-full mt-7 space-y-3">
          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full py-3.5 px-4 bg-white hover:bg-zinc-100 text-zinc-900 font-semibold text-xs rounded-2xl transition-all shadow-md active:scale-[0.98] flex items-center justify-center gap-3 cursor-pointer"
          >
            {/* 공식 Google 'G' 로고 SVG */}
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
              />
            </svg>
            <span className="tracking-wide">Google 계정으로 계속하기</span>
          </button>
        </div>

        {/* 하단 보안 및 간편 안내 */}
        <div className="mt-6 pt-4 border-t border-zinc-800/80 w-full flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
          <ShieldCheck size={13} className="text-zinc-500" />
          <span>별도의 회원가입 없이 바로 이용 가능합니다</span>
        </div>
      </div>
    </div>
  )
}
