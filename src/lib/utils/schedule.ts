export interface TimeSlot {
  day: string // '월', '화', '수', '목', '금', '토', '일'
  startMinutes: number // 09:00 -> 9 * 60 = 540
  endMinutes: number // 10:50 -> 10 * 60 + 50 = 650
}

/**
 * 시간표 문자열에서 요일 및 시간대 목록을 파싱합니다.
 * 형식 예시:
 * - " [12-203:수(10:00~10:50)(11:00~11:50)(12:00~12:50)]"
 * - " [12-403:월(15:00~16:15)(16:30~17:45)]"
 * - 여러 요일/강의실 복합: " [12-101:월(09:00~10:15)] [12-102:수(09:00~10:15)]"
 */
export function parseSchedule(timetableString?: string | null): TimeSlot[] {
  if (!timetableString || typeof timetableString !== 'string') {
    return []
  }

  const clean = timetableString.trim()
  if (!clean || clean === '시간표 미정') {
    return []
  }

  const slots: TimeSlot[] = []

  // 대괄호 블록 단위로 분리: e.g. [12-203:수(10:00~10:50)(11:00~11:50)]
  const bracketMatches = clean.match(/\[([^\]]+)\]/g)
  const blocks = bracketMatches ? bracketMatches.map((b) => b.slice(1, -1)) : [clean]

  for (const block of blocks) {
    // 요일 뒤에 시간 괄호들이 오는 패턴 찾기: e.g. "수(10:00~10:50)(11:00~11:50)" 또는 "12-203:수(...)"
    const dayMatch = block.match(/([월화수목금토일])\s*\(/)
    if (!dayMatch) continue

    const day = dayMatch[1]
    const afterDay = block.slice(dayMatch.index!)

    // 시간 구간 정규식: (HH:MM~HH:MM)
    const timeRegex = /\((\d{1,2}):(\d{2})~(\d{1,2}):(\d{2})\)/g
    let match: RegExpExecArray | null

    while ((match = timeRegex.exec(afterDay)) !== null) {
      const startH = parseInt(match[1], 10)
      const startM = parseInt(match[2], 10)
      const endH = parseInt(match[3], 10)
      const endM = parseInt(match[4], 10)

      const startMinutes = startH * 60 + startM
      const endMinutes = endH * 60 + endM

      if (startMinutes < endMinutes) {
        slots.push({
          day,
          startMinutes,
          endMinutes,
        })
      }
    }
  }

  return slots
}

/**
 * 두 시간대 슬롯 목록 간에 시간이 겹치는지 검사합니다.
 */
export function hasTimeOverlap(slotsA: TimeSlot[], slotsB: TimeSlot[]): boolean {
  for (const a of slotsA) {
    for (const b of slotsB) {
      if (a.day === b.day) {
        // [a.start, a.end]와 [b.start, b.end]의 교집합 여부 (경계선 접촉은 겹침 아님)
        if (Math.max(a.startMinutes, b.startMinutes) < Math.min(a.endMinutes, b.endMinutes)) {
          return true
        }
      }
    }
  }
  return false
}

/**
 * 대상 과목의 시간표와 기존 과목 목록 간의 시간 겹침 여부를 검사하고 충돌 과목을 반환합니다.
 */
export function checkScheduleConflict<T extends { '시간표(시간)'?: string; '시간표(교시)'?: string; 교과목명?: string }>(
  targetCourse: T,
  existingCourses: T[]
): T | null {
  const targetTimetable = targetCourse['시간표(시간)'] || targetCourse['시간표(교시)']
  const targetSlots = parseSchedule(targetTimetable)

  // 대상 과목의 파싱된 시간표가 없거나 형식이 다르면 검사에서 제외
  if (targetSlots.length === 0) {
    return null
  }

  for (const course of existingCourses) {
    const courseTimetable = course['시간표(시간)'] || course['시간표(교시)']
    const courseSlots = parseSchedule(courseTimetable)
    if (courseSlots.length === 0) continue

    if (hasTimeOverlap(targetSlots, courseSlots)) {
      return course
    }
  }

  return null
}
