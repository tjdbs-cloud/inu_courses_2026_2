'use client'

import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react'
import { Course } from '@/types/course'
import { useAuth } from '@/context/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { CART_LIMITS } from '@/constants/cart'
import { checkScheduleConflict } from '@/lib/utils/schedule'

export interface CartItem {
  id: string
  course_id: number
  created_at: string
  course: Course
}

interface CartContextType {
  cartItems: CartItem[]
  loading: boolean
  addToCart: (course: Course) => Promise<{ success: boolean; message?: string; conflictCourse?: Course }>
  removeFromCart: (courseId: number) => Promise<{ success: boolean; message?: string }>
  clearCart: () => Promise<{ success: boolean; message?: string }>
  isInCart: (courseId: number) => boolean
  conflictingCourseIds: Set<number>
  cartCount: number
  totalCredits: number
  totalPrice: number
  refreshCart: () => Promise<void>
}

const CartContext = createContext<CartContextType>({
  cartItems: [],
  loading: false,
  addToCart: async () => ({ success: false, message: '초기화되지 않았습니다.' }),
  removeFromCart: async () => ({ success: false, message: '초기화되지 않았습니다.' }),
  clearCart: async () => ({ success: false, message: '초기화되지 않았습니다.' }),
  isInCart: () => false,
  conflictingCourseIds: new Set(),
  cartCount: 0,
  totalCredits: 0,
  totalPrice: 0,
  refreshCart: async () => {},
})

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(false)

  const supabase = createClient()

  // 장바구니 목록 조회 함수 (courses/inu_table 정보 join)
  const fetchCartItems = useCallback(async () => {
    if (!user) {
      setCartItems([])
      return
    }

    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('cart_items')
        .select(`
          id,
          course_id,
          created_at,
          course:inu_table(*)
        `)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error fetching cart items:', error.message)
        return
      }

      if (data) {
        const items: CartItem[] = data
          .map((item: any) => {
            const courseObj = Array.isArray(item.course) ? item.course[0] : item.course
            if (!courseObj) return null
            return {
              id: item.id,
              course_id: item.course_id,
              created_at: item.created_at,
              course: courseObj as Course,
            }
          })
          .filter((item): item is CartItem => item !== null)

        setCartItems(items)
      }
    } catch (err) {
      console.error('Failed to load cart:', err)
    } finally {
      setLoading(false)
    }
  }, [user])

  // 로그인 상태 변화에 따른 장바구니 동기화
  useEffect(() => {
    if (user) {
      fetchCartItems()
    } else {
      setCartItems([])
    }
  }, [user, fetchCartItems])

  // 집계 데이터 계산: 총 개수, 총 학점, 총 수강가격
  const cartCount = cartItems.length

  const totalCredits = useMemo(() => {
    return cartItems.reduce((acc, item) => acc + (Number(item.course.학점) || 0), 0)
  }, [cartItems])

  const totalPrice = useMemo(() => {
    return cartItems.reduce((acc, item) => acc + (Number(item.course.수강가격) || 0), 0)
  }, [cartItems])

  // 장바구니에 담긴 과목들 중 상호 간에 시간이 겹치는 과목의 순번(ID) 집합
  const conflictingCourseIds = useMemo(() => {
    const conflictSet = new Set<number>()
    const courses = cartItems.map((item) => item.course)

    for (let i = 0; i < courses.length; i++) {
      for (let j = i + 1; j < courses.length; j++) {
        const conflict = checkScheduleConflict(courses[i], [courses[j]])
        if (conflict) {
          conflictSet.add(Number(courses[i].순번))
          conflictSet.add(Number(courses[j].순번))
        }
      }
    }

    return conflictSet
  }, [cartItems])

  // 특정 과목이 장바구니에 담겨 있는지 확인
  const isInCart = useCallback(
    (courseId: number) => {
      return cartItems.some((item) => Number(item.course_id) === Number(courseId))
    },
    [cartItems]
  )

  // 장바구니에 과목 추가 (규칙 검사: 최대 학점 및 시간표 중복)
  const addToCart = useCallback(
    async (
      course: Course
    ): Promise<{ success: boolean; message?: string; conflictCourse?: Course }> => {
      if (!user) {
        return { success: false, message: '로그인이 필요한 서비스입니다.' }
      }

      const courseId = Number(course.순번)

      if (isInCart(courseId)) {
        return { success: false, message: '이미 장바구니에 담긴 교과목입니다.' }
      }

      // 1. 최대 학점 검사
      const courseCredit = Number(course.학점) || 0
      const nextTotalCredits = totalCredits + courseCredit
      if (nextTotalCredits > CART_LIMITS.MAX_CREDITS) {
        return {
          success: false,
          message: `최대 신청 가능 학점(${CART_LIMITS.MAX_CREDITS}학점)을 초과할 수 없습니다. (현재: ${totalCredits}학점 + 신청: ${courseCredit}학점 = ${nextTotalCredits}학점)`,
        }
      }

      // 2. 시간표 중복 검사
      const existingCourses = cartItems.map((item) => item.course)
      const conflict = checkScheduleConflict(course, existingCourses)
      if (conflict) {
        return {
          success: false,
          conflictCourse: conflict,
          message: `시간표가 중복됩니다.\n[${conflict.교과목명}] 과목과 수업 시간이 겹쳐 담을 수 없습니다.`,
        }
      }

      try {
        const { error } = await supabase.from('cart_items').insert({
          user_id: user.id,
          course_id: courseId,
        })

        if (error) {
          console.error('Error adding to cart:', error.message)
          return { success: false, message: error.message }
        }

        // 로컬 상태 즉시 반영 (낙관적 UI 업데이트)
        setCartItems((prev) => [
          {
            id: `temp-${Date.now()}`,
            course_id: courseId,
            created_at: new Date().toISOString(),
            course,
          },
          ...prev,
        ])

        // 백그라운드에서 최신 상태 fetch
        fetchCartItems()
        return { success: true }
      } catch (err: any) {
        console.error('Exception adding to cart:', err)
        return { success: false, message: err.message }
      }
    },
    [user, isInCart, totalCredits, cartItems, fetchCartItems]
  )

  // 장바구니에서 특정 과목 제거
  const removeFromCart = useCallback(
    async (courseId: number): Promise<{ success: boolean; message?: string }> => {
      if (!user) {
        return { success: false, message: '로그인이 필요합니다.' }
      }

      try {
        const { error } = await supabase
          .from('cart_items')
          .delete()
          .eq('user_id', user.id)
          .eq('course_id', courseId)

        if (error) {
          console.error('Error removing from cart:', error.message)
          return { success: false, message: error.message }
        }

        // 로컬 상태 즉시 갱신
        setCartItems((prev) => prev.filter((item) => Number(item.course_id) !== Number(courseId)))
        return { success: true }
      } catch (err: any) {
        console.error('Exception removing from cart:', err)
        return { success: false, message: err.message }
      }
    },
    [user]
  )

  // 장바구니 비우기
  const clearCart = useCallback(async (): Promise<{ success: boolean; message?: string }> => {
    if (!user) {
      setCartItems([])
      return { success: true }
    }

    try {
      const { error } = await supabase
        .from('cart_items')
        .delete()
        .eq('user_id', user.id)

      if (error) {
        console.error('Error clearing cart:', error.message)
        return { success: false, message: error.message }
      }

      setCartItems([])
      return { success: true }
    } catch (err: any) {
      console.error('Exception clearing cart:', err)
      return { success: false, message: err.message }
    }
  }, [user])

  return (
    <CartContext.Provider
      value={{
        cartItems,
        loading,
        addToCart,
        removeFromCart,
        clearCart,
        isInCart,
        conflictingCourseIds,
        cartCount,
        totalCredits,
        totalPrice,
        refreshCart: fetchCartItems,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}
