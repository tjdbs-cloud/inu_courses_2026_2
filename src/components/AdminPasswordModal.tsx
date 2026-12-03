'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Lock, X, KeyRound, Loader2 } from 'lucide-react'

interface AdminPasswordModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

export default function AdminPasswordModal({
  isOpen,
  onClose,
  onSuccess,
}: AdminPasswordModalProps) {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!password.trim()) {
      setError('비밀번호를 입력해 주세요.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })

      const data = await res.json()

      if (res.ok && data.ok) {
        setPassword('')
        onClose()
        if (onSuccess) {
          onSuccess()
        } else {
          router.push('/admin')
        }
      } else {
        if (res.status === 429) {
          setError(data.message || '로그인 시도가 5회 초과되었습니다. 5분 후 다시 시도해 주세요.')
        } else {
          setError('비밀번호가 올바르지 않습니다.')
        }
      }
    } catch {
      setError('로그인 처리 중 오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    if (loading) return
    setPassword('')
    setError('')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* 백드롭 */}
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={handleClose}
      />

      {/* 모달 본문 */}
      <div className="relative w-full max-w-xs bg-[#18181b] border border-zinc-800 rounded-2xl p-5 shadow-2xl z-10 space-y-4 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-zinc-800/80 text-zinc-400 border border-zinc-700/60">
              <Lock size={15} />
            </div>
            <h3 className="text-sm font-bold text-zinc-100">관리자 인증</h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="text-zinc-500 hover:text-zinc-300 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1.5">
            <label className="text-[11px] text-zinc-400 font-medium flex items-center gap-1">
              <KeyRound size={12} className="text-zinc-500" />
              <span>관리자 비밀번호</span>
            </label>
            <input
              type="password"
              autoFocus
              value={password}
              disabled={loading}
              onChange={(e) => {
                setPassword(e.target.value)
                if (error) setError('')
              }}
              placeholder="비밀번호를 입력하세요"
              className="w-full px-3 py-2.5 rounded-xl bg-zinc-900 border border-zinc-800 focus:border-zinc-600 focus:outline-none text-zinc-100 placeholder-zinc-600 text-xs transition-colors disabled:opacity-50"
            />
            {error && <p className="text-[11px] text-rose-400">{error}</p>}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="flex-1 py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2 px-3 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-bold transition-colors cursor-pointer shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 size={13} className="animate-spin text-zinc-900" />
                  <span>확인 중...</span>
                </>
              ) : (
                <span>확인</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
