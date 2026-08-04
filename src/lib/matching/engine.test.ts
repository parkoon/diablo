import { describe, expect, it } from 'vitest'
import { buildRound } from './engine'
import { sortByPriority } from './priority'
import { encounterKey, type Candidate, type PairConstraint } from './types'

/** 테스트용 후보 생성. 기본값은 "첫 라운드, 실력 중간" */
function member(id: string, overrides: Partial<Candidate> = {}): Candidate {
  return {
    memberId: id,
    skill: 0.5,
    playRate: 0,
    idleRounds: 0,
    isGuest: false,
    ...overrides,
  }
}

/** n명 생성: m01, m02, ... */
function roster(n: number, overrides: (i: number) => Partial<Candidate> = () => ({})): Candidate[] {
  return Array.from({ length: n }, (_, i) =>
    member(`m${String(i + 1).padStart(2, '0')}`, overrides(i)),
  )
}

function allAssigned(result: ReturnType<typeof buildRound>): string[] {
  return result.assignments.flatMap((a) => [...a.teamA, ...a.teamB])
}

describe('buildRound — 인원별 코트 수', () => {
  it('명단 16명이면 3코트 배정하고 4명이 휴식한다', () => {
    const result = buildRound(roster(16))

    expect(result.assignments).toHaveLength(3)
    expect(allAssigned(result)).toHaveLength(12)
    expect(result.resting).toHaveLength(4)
  })

  it('명단 12명이면 전원 배정되고 휴식이 없다', () => {
    const result = buildRound(roster(12))

    expect(result.assignments).toHaveLength(3)
    expect(result.resting).toEqual([])
  })

  it('명단 11명이면 2코트만 배정한다', () => {
    const result = buildRound(roster(11))

    expect(result.assignments).toHaveLength(2)
    expect(allAssigned(result)).toHaveLength(8)
    expect(result.resting).toHaveLength(3)
  })

  it('명단 7명이면 1코트만 배정한다', () => {
    const result = buildRound(roster(7))

    expect(result.assignments).toHaveLength(1)
    expect(result.resting).toHaveLength(3)
  })

  it('명단 3명이면 배정하지 못하고 전원 휴식한다', () => {
    const result = buildRound(roster(3))

    expect(result.assignments).toEqual([])
    expect(result.resting).toHaveLength(3)
  })

  it('명단이 비어도 크래시하지 않는다', () => {
    const result = buildRound([])

    expect(result.assignments).toEqual([])
    expect(result.resting).toEqual([])
  })
})

describe('buildRound — 배정 무결성', () => {
  it('같은 사람이 두 코트에 중복 배정되지 않는다', () => {
    const assigned = allAssigned(buildRound(roster(16)))

    expect(new Set(assigned).size).toBe(assigned.length)
  })

  it('배정된 사람과 휴식자가 겹치지 않고 합이 명단과 같다', () => {
    const candidates = roster(18)
    const result = buildRound(candidates)

    const assigned = allAssigned(result)
    const overlap = assigned.filter((id) => result.resting.includes(id))

    expect(overlap).toEqual([])
    expect([...assigned, ...result.resting].sort()).toEqual(
      candidates.map((c) => c.memberId).sort(),
    )
  })

  it('코트 번호는 1부터 순서대로 부여된다', () => {
    const result = buildRound(roster(16))

    expect(result.assignments.map((a) => a.courtNo)).toEqual([1, 2, 3])
  })
})

describe('sortByPriority — 계층적 동점 처리 (기획서 §4.2)', () => {
  const ids = (list: Candidate[]) => sortByPriority(list).map((c) => c.memberId)

  it('출전율이 낮은 사람이 먼저 온다', () => {
    const list = [
      member('a', { playRate: 0.8 }),
      member('b', { playRate: 0.2 }),
      member('c', { playRate: 0.5 }),
    ]

    expect(ids(list)).toEqual(['b', 'c', 'a'])
  })

  it('출전율이 같을 때만 오래 쉰 사람이 먼저 온다', () => {
    const list = [
      member('a', { playRate: 0.5, idleRounds: 1 }),
      member('b', { playRate: 0.5, idleRounds: 4 }),
      member('c', { playRate: 0.5, idleRounds: 0 }),
    ]

    expect(ids(list)).toEqual(['b', 'a', 'c'])
  })

  it('오래 쉬었어도 출전율이 높으면 뒤로 간다 — 휴식이 출전율을 못 이긴다', () => {
    // 가중합으로 섞으면 b 가 앞서지만, 출전율이 1순위 기준이므로 a 가 먼저다
    const list = [
      member('a', { playRate: 0.4, idleRounds: 0 }),
      member('b', { playRate: 0.5, idleRounds: 3 }),
    ]

    expect(ids(list)).toEqual(['a', 'b'])
  })

  it('완전 동률이면 memberId 로 결정된다', () => {
    const list = [member('c'), member('a'), member('b')]

    expect(ids(list)).toEqual(['a', 'b', 'c'])
  })

  it('입력 배열을 변형하지 않는다', () => {
    const list = [member('c', { playRate: 0.9 }), member('a')]
    sortByPriority(list)

    expect(list.map((c) => c.memberId)).toEqual(['c', 'a'])
  })
})

describe('buildRound — 앵커 보장 (공정성)', () => {
  it('출전율이 가장 낮은 사람은 반드시 배정된다', () => {
    // m16 만 한 번도 못 뛰었고 나머지는 많이 뛰었다
    const candidates = roster(16, (i) => ({
      playRate: i === 15 ? 0 : 0.9,
      idleRounds: i === 15 ? 5 : 0,
    }))

    const result = buildRound(candidates)

    expect(allAssigned(result)).toContain('m16')
  })

  it('출전율 하위 4명이 전부 배정된다', () => {
    const lowest = ['m13', 'm14', 'm15', 'm16']
    const candidates = roster(16, (i) => ({
      playRate: i >= 12 ? 0.1 : 0.9,
    }))

    const assigned = allAssigned(buildRound(candidates))

    for (const id of lowest) {
      expect(assigned).toContain(id)
    }
  })

  it('많이 뛴 사람이 휴식으로 밀린다', () => {
    const candidates = roster(16, (i) => ({ playRate: i < 4 ? 1 : 0 }))

    const result = buildRound(candidates)

    expect(result.resting.sort()).toEqual(['m01', 'm02', 'm03', 'm04'])
  })
})

describe('buildRound — 고정 페어', () => {
  function teamOf(result: ReturnType<typeof buildRound>, id: string): string[] | null {
    for (const a of result.assignments) {
      if (a.teamA.includes(id)) return [...a.teamA]
      if (a.teamB.includes(id)) return [...a.teamB]
    }
    return null
  }

  it('고정 페어는 항상 같은 팀에 배정된다', () => {
    const pairs: PairConstraint[] = [{ a: 'm01', b: 'm02' }]
    const result = buildRound(roster(16), { pairs })

    const team = teamOf(result, 'm01')
    expect(team).not.toBeNull()
    expect(team).toContain('m02')
  })

  it('페어 3쌍 + 명단 12명에서도 전원 배정된다', () => {
    const pairs: PairConstraint[] = [
      { a: 'm01', b: 'm02' },
      { a: 'm03', b: 'm04' },
      { a: 'm05', b: 'm06' },
    ]
    const result = buildRound(roster(12), { pairs })

    expect(result.assignments).toHaveLength(3)
    expect(result.resting).toEqual([])

    for (const pair of pairs) {
      const team = teamOf(result, pair.a)
      expect(team).toContain(pair.b)
    }
  })

  it('페어는 쪼개지지 않는다 — 한쪽만 출전하는 일이 없다', () => {
    const pairs: PairConstraint[] = [{ a: 'm15', b: 'm16' }]
    const assigned = allAssigned(buildRound(roster(16), { pairs }))

    expect(assigned.includes('m15')).toBe(assigned.includes('m16'))
  })

  it('명단에 한쪽만 있는 페어는 해제되고 남은 1명은 개인으로 참여한다', () => {
    // m99 는 명단에 없다 (귀가)
    const pairs: PairConstraint[] = [{ a: 'm01', b: 'm99' }]
    const result = buildRound(roster(12), { pairs })

    expect(result.assignments).toHaveLength(3)
    expect(allAssigned(result)).toContain('m01')
  })
})

describe('buildRound — 게스트', () => {
  /** 정확히 4명 = 1코트. 네 명이 반드시 한 코트에 모이므로 팀 분할만이 변수다 */
  it('게스트 2명이 한 팀에 몰리지 않는다 (1코트 강제)', () => {
    const candidates = [
      member('m01', { isGuest: true }),
      member('m02', { isGuest: true }),
      member('m03'),
      member('m04'),
    ]

    const result = buildRound(candidates)
    expect(result.assignments).toHaveLength(1)

    const [court] = result.assignments
    const guestsInA = court.teamA.filter((id) => id === 'm01' || id === 'm02').length

    // 게스트가 갈라져야 하므로 각 팀에 1명씩
    expect(guestsInA).toBe(1)
  })

  it('12명 규모에서도 게스트가 한 팀에 몰리지 않는다', () => {
    const candidates = roster(12, (i) => ({ isGuest: i < 2 }))
    const result = buildRound(candidates)

    for (const a of result.assignments) {
      const guestsInA = a.teamA.filter((id) => id === 'm01' || id === 'm02').length
      const guestsInB = a.teamB.filter((id) => id === 'm01' || id === 'm02').length
      expect(guestsInA).toBeLessThan(2)
      expect(guestsInB).toBeLessThan(2)
    }
  })

  it('게스트도 회원과 동등하게 배정 대상이 된다', () => {
    const candidates = roster(12, (i) => ({ isGuest: i === 0 }))
    const assigned = allAssigned(buildRound(candidates))

    expect(assigned).toContain('m01')
  })
})

describe('buildRound — 다양성', () => {
  /** 4명 = 1코트. m01·m02 는 반드시 같은 코트이므로 파트너가 되는지만 남는다 */
  it('자주 만난 둘을 파트너로 붙이지 않는다 (1코트 강제)', () => {
    const encounters = new Map([[encounterKey('m01', 'm02'), 10]])
    const candidates = [member('m01'), member('m02'), member('m03'), member('m04')]

    const result = buildRound(candidates, { encounters })
    const [court] = result.assignments

    const together =
      (court.teamA.includes('m01') && court.teamA.includes('m02')) ||
      (court.teamB.includes('m01') && court.teamB.includes('m02'))

    expect(together).toBe(false)
  })

  it('만남 기록이 있으면 없을 때와 다른 조합이 나온다', () => {
    const candidates = [member('m01'), member('m02'), member('m03'), member('m04')]
    const encounters = new Map([[encounterKey('m01', 'm02'), 10]])

    const without = buildRound(candidates)
    const withHistory = buildRound(candidates, { encounters })

    // 기록이 없으면 m01·m02 가 파트너가 되고, 기록이 쌓이면 갈라진다
    expect(without.assignments[0].teamA).toEqual(['m01', 'm02'])
    expect(withHistory.assignments[0].teamA).not.toEqual(['m01', 'm02'])
  })

  it('12명 규모에서도 자주 만난 조합을 피한다', () => {
    const encounters = new Map([[encounterKey('m01', 'm02'), 10]])
    const result = buildRound(roster(12), { encounters })

    const pairedTogether = result.assignments.some(
      (a) =>
        (a.teamA.includes('m01') && a.teamA.includes('m02')) ||
        (a.teamB.includes('m01') && a.teamB.includes('m02')),
    )

    expect(pairedTogether).toBe(false)
  })

  it('만남 기록이 비어 있으면 다양성 항은 영향을 주지 않는다', () => {
    const a = buildRound(roster(12))
    const b = buildRound(roster(12), { encounters: new Map() })

    expect(b.assignments).toEqual(a.assignments)
  })
})

describe('buildRound — 팀 밸런스', () => {
  it('실력이 갈리는 인원을 두 팀에 나눠 배치한다', () => {
    // 상위 6명 / 하위 6명. 강팀 vs 약팀이 아니라 섞이도록
    const candidates = roster(12, (i) => ({ skill: i < 6 ? 0.9 : 0.1 }))
    const result = buildRound(candidates)

    const skillOf = (id: string) => (Number(id.slice(1)) <= 6 ? 0.9 : 0.1)

    for (const a of result.assignments) {
      const sumA = a.teamA.reduce((acc, id) => acc + skillOf(id), 0)
      const sumB = a.teamB.reduce((acc, id) => acc + skillOf(id), 0)
      expect(Math.abs(sumA - sumB)).toBeLessThanOrEqual(0.8)
    }
  })
})

describe('buildRound — 결정성', () => {
  it('첫 라운드처럼 전원이 동률이어도 크래시하지 않는다', () => {
    const result = buildRound(roster(16))

    expect(result.assignments).toHaveLength(3)
    expect(result.totalScore).toBeGreaterThan(0)
  })

  it('같은 입력에는 항상 같은 결과가 나온다', () => {
    const first = buildRound(roster(16))
    const second = buildRound(roster(16))

    expect(second).toEqual(first)
  })

  it('입력 순서가 달라도 결과가 같다', () => {
    const forward = roster(16)
    const reversed = [...forward].reverse()

    expect(buildRound(reversed).assignments).toEqual(buildRound(forward).assignments)
  })

  it('입력 배열을 변형하지 않는다', () => {
    const candidates = roster(16)
    const snapshot = candidates.map((c) => c.memberId)

    buildRound(candidates)

    expect(candidates.map((c) => c.memberId)).toEqual(snapshot)
  })
})

describe('buildRound — 코트 수 지정', () => {
  it('코트 수를 줄여서 배정할 수 있다 (우천·보수)', () => {
    const result = buildRound(roster(16), { courts: 2 })

    expect(result.assignments).toHaveLength(2)
    expect(result.resting).toHaveLength(8)
  })

  it('요청한 코트 수보다 인원이 부족하면 자동으로 줄어든다', () => {
    const result = buildRound(roster(9), { courts: 3 })

    expect(result.assignments).toHaveLength(2)
  })
})
