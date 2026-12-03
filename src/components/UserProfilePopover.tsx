'use client'

import React, { useState, useRef, useEffect } from 'react'
import Image from 'next/image'
import { useAuth } from '@/context/AuthContext'
import { LogOut, User as UserIcon, ChevronDown, Sparkles } from 'lucide-react'

export default function UserProfilePopover() {
  const { user, profile, signOut } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email?.split('@')[0] ||
    '사용자'

  const avatarUrl =
    profile?.avatar_url ||
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture ||
    null

  const userEmail = profile?.email || user?.email || ''

  // 마우스 호버 시 팝오버 열림 + 클릭 시 토글 지원
  const handleMouseEnter = () => setIsOpen(true)
  const handleMouseLeave = () => setIsOpen(false)

  // 바깥 클릭 시 닫기
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  return (
    <div
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative shrink-0 select-none"
    >
      {/* 1. 프로필 아바타 버튼 */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2.5 p-1.5 pr-3 bg-[#18181b] hover:bg-zinc-800/90 border border-zinc-800/80 hover:border-zinc-700 rounded-2xl transition-all shadow-md cursor-pointer group"
      >
        <div className="relative w-8 h-8 rounded-xl overflow-hidden bg-zinc-800 border border-zinc-700/60 flex items-center justify-center shrink-0">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={displayName}
              width={32}
              height={32}
              className="object-cover w-full h-full"
              referrerPolicy="no-referrer"
              unoptimized
            />
          ) : (
            <UserIcon size={16} className="text-zinc-400" />
          )}
        </div>

        <div className="flex flex-col text-left">
          <span className="text-xs font-semibold text-zinc-200 group-hover:text-white truncate max-w-[100px] leading-tight">
            {displayName}
          </span>
          <span className="text-[10px] text-zinc-500 truncate max-w-[100px]">
            {userEmail}
          </span>
        </div>

        <ChevronDown
          size={13}
          className={`text-zinc-400 group-hover:text-zinc-200 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* 2. 팝오버 메뉴 (호버 및 클릭 시 노출) */}
      {isOpen && (
        <div className="absolute right-0 top-full pt-1.5 z-50 w-56 animate-in fade-in zoom-in-95 duration-150">
          <div className="bg-[#18181b] border border-zinc-800/90 rounded-2xl shadow-2xl p-2.5 flex flex-col gap-1.5 backdrop-blur-md">
            {/* 프로필 요약 카드 */}
            <div className="p-2.5 rounded-xl bg-zinc-900/80 border border-zinc-800/60 flex items-center gap-2.5">
              <div className="relative w-9 h-9 rounded-xl overflow-hidden bg-zinc-800 border border-zinc-700/60 shrink-0">
                {avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt={displayName}
                    width={36}
                    height={36}
                    className="object-cover w-full h-full"
                    referrerPolicy="no-referrer"
                    unoptimized
                  />
                ) : (
                  <UserIcon size={18} className="text-zinc-400" />
                )}
              </div>
              <div className="flex flex-col overflow-hidden">
                <span className="text-xs font-bold text-zinc-100 truncate">
                  {displayName}
                </span>
                <span className="text-[10px] text-zinc-400 truncate">
                  {userEmail}
                </span>
              </div>
            </div>

            {/* Signout 버튼 */}
            <button
              type="button"
              onClick={async () => {
                await signOut()
                setIsOpen(false)
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <LogOut size={14} />
                <span>Sign out (로그아웃)</span>
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
