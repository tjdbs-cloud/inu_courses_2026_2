'use client'

import React, { useEffect } from 'react'
import Image from 'next/image'
import { X, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

interface LoginModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function LoginModal({ isOpen, onClose }: LoginModalProps) {
  const { signInWithGoogle } = useAuth()

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden'
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'auto'
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleGoogleClick = async () => {
    try {
      await signInWithGoogle()
    } catch (e) {
      console.error(e)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* 백드롭 오버레이 (블러 처리) */}
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />

      {/* 모달 컨테이너 (다크 테마 & 부드러운 라운드) */}
      <div className="relative w-full max-w-sm bg-[#18181b] border border-zinc-800/90 rounded-3xl shadow-2xl p-6 z-10 flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-150">
        {/* 닫기 버튼 */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-xl text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 transition-colors cursor-pointer"
          title="닫기"
        >
          <X size={18} />
        </button>

        {/* 상단 Mascot 이미지 배치 */}
        <div className="relative w-28 h-28 my-2 rounded-2xl overflow-hidden bg-white/5 border border-zinc-700/50 flex items-center justify-center shadow-inner">
          <Image
            src="/Mascot.jpg"
            alt="INU 마스코트"
            width={112}
            height={112}
            className="object-cover w-full h-full"
            priority
          />
        </div>

        {/* 타이틀 및 서브텍스트 */}
        <div className="mt-3 space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-[11px] text-zinc-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>인천대학교 교과목 조회</span>
          </div>
          <h2 className="text-xl font-bold text-zinc-100 tracking-tight pt-1">
            환영합니다!
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed max-w-[240px]">
            Google 계정 하나로 간편하게 로그인하고 원하는 교과목을 관리해보세요.
          </p>
        </div>

        {/* Google 로그인 단일 버튼 */}
        <div className="w-full mt-6 space-y-3">
          <button
            type="button"
            onClick={handleGoogleClick}
            className="w-full py-3 px-4 bg-white hover:bg-zinc-100 text-zinc-900 font-semibold text-xs rounded-2xl transition-all shadow-md active:scale-[0.98] flex items-center justify-center gap-3 cursor-pointer group"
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
        <div className="mt-5 pt-4 border-t border-zinc-800/80 w-full flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
          <ShieldCheck size={13} className="text-zinc-500" />
          <span>별도의 회원가입 없이 바로 이용 가능합니다</span>
        </div>
      </div>
    </div>
  )
}
