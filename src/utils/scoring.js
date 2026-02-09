// Pure scoring helper based on settings from dataStore
import { getScoringSettings } from './dataStore'

// Returns { points, streakAfter }
export function computePoints({ correct, timeTakenMs, currentStreak }) {
  const s = getScoringSettings()
  const timeLimitMs = Math.max(1, Number(s.timeLimitSeconds) * 1000)
  const clampedTime = Math.max(0, Math.min(timeTakenMs || 0, timeLimitMs))

  if (!correct) {
    // Streak resets only on wrong answer
    const points = Math.max(0, (0 - Number(s.wrongPenalty)))
    return { points, streakAfter: 0 }
  }

  // Base points
  let points = Number(s.basePoints)

  // Time bonus: proportional to remaining time
  const remaining = timeLimitMs - clampedTime
  const timeBonus = (remaining / 1000) * Number(s.timeBonusFactor)
  points += Math.max(0, timeBonus)

  // Streak bonus: only after reaching streakStart
  const prevStreak = Number(currentStreak) || 0
  const nextStreak = prevStreak + 1
  if (nextStreak >= Number(s.streakStart)) {
    const streakOver = nextStreak - Number(s.streakStart) + 1
    const bonus = Math.min(Number(s.streakMaxBonus), streakOver * Number(s.streakPerCorrect))
    points += Math.max(0, bonus)
  }

  // Cap per question
  points = Math.min(Number(s.perQuestionMax), Math.max(0, Math.round(points)))

  return { points, streakAfter: nextStreak }
}
