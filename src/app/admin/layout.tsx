'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Users,
  CreditCard,
  BookOpen,
  ShoppingCart,
  ArrowLeft,
  LogOut,
  ShieldCheck,
  Loader2,
} from 'lucide-react'

const navItems = [
  { name: '대시보드', href: '/admin', icon: LayoutDashboard },
  { name: '사용자 관리', href: '/admin/users', icon: Users },
  { name: '주문·결제 관리', href: '/admin/orders', icon: CreditCard },
  { name: '교과목 관리', href: '/admin/courses', icon: BookOpen },
  { name: '장바구니 현황', href: '/admin/carts', icon: ShoppingCart },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [loggingOut, setLoggingOut] = useState(false)

  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await fetch('/api/admin/logout', { method: 'POST' })
      router.push('/')
      router.refresh()
    } catch (err) {
      console.error('Logout error:', err)
      router.push('/')
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#0e0e11] text-zinc-100 flex p-4 gap-4">
      {/* 관리자 좌측 사이드바 */}
      <aside className="w-64 shrink-0 flex flex-col justify-between bg-[#141417] border border-zinc-800 rounded-2xl p-4 shadow-xl h-[calc(100vh-2rem)] sticky top-4">
        <div className="space-y-6">
          {/* 상단 관리자 타이틀 */}
          <div className="flex items-center gap-2.5 px-2 py-1">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h1 className="text-sm font-bold text-zinc-100 tracking-tight">수강 관리자</h1>
              <p className="text-[11px] text-zinc-500">Admin Control Center</p>
            </div>
          </div>

          {/* 관리자 메뉴 목록 */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-zinc-800 text-zinc-100 border border-zinc-700 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40 border border-transparent'
                  }`}
                >
                  <Icon
                    size={16}
                    className={isActive ? 'text-amber-400' : 'text-zinc-500'}
                  />
                  <span>{item.name}</span>
                </Link>
              )
            })}
          </nav>
        </div>

        {/* 하단 버튼 영역: '서비스로 돌아가기', '관리자 로그아웃' */}
        <div className="space-y-2 pt-4 border-t border-zinc-800/80">
          <Link
            href="/"
            className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/40 transition-colors"
          >
            <ArrowLeft size={14} className="text-zinc-500" />
            <span>서비스로 돌아가기</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-50"
          >
            {loggingOut ? (
              <Loader2 size={14} className="animate-spin text-rose-400" />
            ) : (
              <LogOut size={14} className="text-rose-400" />
            )}
            <span>관리자 로그아웃</span>
          </button>
        </div>
      </aside>

      {/* 우측 메인 콘텐츠 영역 */}
      <main className="flex-1 min-w-0">{children}</main>
    </div>
  )
}
