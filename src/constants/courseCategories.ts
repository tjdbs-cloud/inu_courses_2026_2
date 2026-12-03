export interface CourseCategory {
  id: string
  name: string
  description?: string
  areas: string[]
}

/**
 * Supabase courses(inu_table) 테이블의 '이수구분' 및 '이수영역' 고정 데이터.
 * 매번 DB를 연산하지 않고 정적으로 관리합니다.
 */
export const COURSE_CATEGORIES: CourseCategory[] = [
  {
    id: 'core',
    name: '핵심교양',
    description: '대학 핵심 역량을 함양하는 균형 교양',
    areas: [
      '(핵심)INU세미나',
      '(핵심)과학기술',
      '(핵심)사회',
      '(핵심)예술체육',
      '(핵심)외국어',
      '(핵심)인문',
    ],
  },
  {
    id: 'depth',
    name: '심화교양',
    description: '전공 및 다학제 탐색을 위한 심화 교양',
    areas: [
      '과학기술',
      '사회',
      '예술체육',
      '외국어',
      '인문',
    ],
  },
  {
    id: 'basic',
    name: '기초교양',
    description: '기초 학문 수학 역량 강화를 위한 필수/선택 교양',
    areas: [
      '학문의기초',
    ],
  },
]
