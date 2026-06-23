// Pure draw engine functions — no I/O, used by server actions

export function generateRandomDraw(): number[] {
  const pool = Array.from({ length: 45 }, (_, i) => i + 1)
  const result: number[] = []
  for (let i = 0; i < 5; i++) {
    const idx = Math.floor(Math.random() * pool.length)
    result.push(pool[idx]!)
    pool.splice(idx, 1)
  }
  return result.sort((a, b) => a - b)
}

export function generateAlgorithmicDraw(allScores: number[]): number[] {
  const freq = new Map<number, number>()
  for (let n = 1; n <= 45; n++) freq.set(n, 0)
  for (const s of allScores) {
    if (s >= 1 && s <= 45) freq.set(s, (freq.get(s) ?? 0) + 1)
  }
  const maxFreq = Math.max(...freq.values())
  const weights = new Map<number, number>()
  for (const [n, f] of freq) weights.set(n, maxFreq + 1 - f)

  const entries = Array.from(weights.entries()).map(([num, w]) => ({ num, w }))
  const picked: number[] = []
  for (let i = 0; i < 5 && entries.length > 0; i++) {
    const total = entries.reduce((s, e) => s + e.w, 0)
    let r = Math.random() * total
    let idx = entries.length - 1
    for (let j = 0; j < entries.length; j++) {
      r -= entries[j]!.w
      if (r <= 0) { idx = j; break }
    }
    picked.push(entries[idx]!.num)
    entries.splice(idx, 1)
  }
  return picked.sort((a, b) => a - b)
}

export function countMatches(userScores: number[], drawnNumbers: number[]): number {
  const drawn = new Set(drawnNumbers)
  const unique = new Set(userScores)
  let m = 0
  for (const s of unique) if (drawn.has(s)) m++
  return m
}

export function calculatePrizePool(subscribers: number, perSub: number) {
  const totalPool = subscribers * perSub
  return {
    totalPool,
    jackpotContribution: totalPool * 0.4,
    pool4Match: totalPool * 0.35,
    pool3Match: totalPool * 0.25,
  }
}

export function classifyWinners(entries: { user_id: string; match_count: number }[]) {
  const r = { fiveMatch: [] as string[], fourMatch: [] as string[], threeMatch: [] as string[] }
  for (const e of entries) {
    if (e.match_count === 5) r.fiveMatch.push(e.user_id)
    else if (e.match_count === 4) r.fourMatch.push(e.user_id)
    else if (e.match_count === 3) r.threeMatch.push(e.user_id)
  }
  return r
}

export function distributePrizes(
  winners: ReturnType<typeof classifyWinners>,
  pool: ReturnType<typeof calculatePrizePool>,
  existingJackpot: number
) {
  const candidate = existingJackpot + pool.jackpotContribution
  let perWinnerJackpot = 0
  let totalJackpotPaid = 0
  let jackpotRolledOver = false
  let newJackpotBalance = existingJackpot

  if (winners.fiveMatch.length > 0) {
    perWinnerJackpot = candidate / winners.fiveMatch.length
    totalJackpotPaid = candidate
    newJackpotBalance = 0
  } else {
    jackpotRolledOver = true
    newJackpotBalance = candidate
  }

  return {
    perWinnerJackpot,
    perWinner4Match: winners.fourMatch.length > 0 ? pool.pool4Match / winners.fourMatch.length : 0,
    perWinner3Match: winners.threeMatch.length > 0 ? pool.pool3Match / winners.threeMatch.length : 0,
    jackpotRolledOver,
    newJackpotBalance,
    totalJackpotPaid,
  }
}
