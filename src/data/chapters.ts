import type { ChapterContent, GameType } from '../types'
import { LAUNCH_AT } from '../config'

const L = LAUNCH_AT.getTime()
const at = (iso: string) => new Date(iso).getTime()

export const CHAPTER_GAME: Record<number, GameType> = {
  1: 'memory',
  2: 'quiz',
  3: 'scratch',
  4: 'jigsaw',
  5: 'slide',
  6: 'final',
}

export const CHAPTER_ICON: Record<number, string> = { 1: '🌸', 2: '💞', 3: '🏡', 4: '💍', 5: '🌙', 6: '🏰' }

const ph = (en: string, he: string) => ({ en, he })
const PLACEHOLDER_STORY = ph(
  'Once upon a time… (Dvir will write the real story of this chapter here.)',
  'היה היה פעם... (כאן דביר יכתוב את הסיפור האמיתי של הפרק.)',
)
const PLACEHOLDER_NOTE = ph('A love note from your prince will appear here. 💌', 'כאן יופיע מכתב אהבה מהנסיך שלך. 💌')

const titles: Record<number, [string, string]> = {
  1: ['How It All Began', 'איך הכול התחיל'],
  2: ['Falling in Love', 'מתאהבים'],
  3: ['A Family with Michelle', 'משפחה עם מישל'],
  4: ['The Ring & the "Yes"', 'הטבעת וה"כן"'],
  5: ['Romy Arrives', 'רומי מגיעה לעולם'],
  6: ['Today & Forever', 'היום ולתמיד'],
}

const opens: Record<number, number> = {
  1: L,
  2: L,
  3: L,
  4: at('2026-12-02T00:00:00+02:00'),
  5: at('2026-12-09T00:00:00+02:00'),
  6: at('2026-12-16T00:00:00+02:00'),
}

export const DEFAULT_CHAPTERS: ChapterContent[] = [1, 2, 3, 4, 5, 6].map((n) => ({
  n,
  title_en: titles[n][0],
  title_he: titles[n][1],
  story_en: PLACEHOLDER_STORY.en,
  story_he: PLACEHOLDER_STORY.he,
  note_en: PLACEHOLDER_NOTE.en,
  note_he: PLACEHOLDER_NOTE.he,
  opensAt: opens[n],
}))

const PLACEHOLDERS = new Set([PLACEHOLDER_STORY.en, PLACEHOLDER_STORY.he, PLACEHOLDER_NOTE.en, PLACEHOLDER_NOTE.he])

/** A stored value counts as "written" only if it's non-empty and not one of the placeholder texts. */
export function isWritten(v: unknown): v is string {
  return typeof v === 'string' && v.trim() !== '' && !PLACEHOLDERS.has(v.trim())
}

const PAIRS = [
  ['title_he', 'title_en'],
  ['story_he', 'story_en'],
  ['note_he', 'note_en'],
] as const

/**
 * Merge stored texts on top of the defaults. If Dvir wrote a text in only one
 * language, that text is shown in both languages instead of the placeholder.
 */
export function mergeChapters(stored: Partial<ChapterContent>[]): ChapterContent[] {
  return DEFAULT_CHAPTERS.map((d) => {
    const s = stored.find((x) => Number(x.n) === d.n) ?? {}
    const out = { ...d }
    if (typeof s.opensAt === 'number' && s.opensAt > 0) out.opensAt = s.opensAt
    for (const [he, en] of PAIRS) {
      const vHe = s[he]
      const vEn = s[en]
      if (isWritten(vHe)) out[he] = vHe
      if (isWritten(vEn)) out[en] = vEn
      if (isWritten(vHe) && !isWritten(vEn)) out[en] = vHe
      if (isWritten(vEn) && !isWritten(vHe)) out[he] = vEn
    }
    return out
  })
}

export type ChapterStatus = 'locked-date' | 'locked-prev' | 'open' | 'done'

export function chapterStatus(
  c: ChapterContent,
  completed: number[],
  now: number,
  launched: boolean,
  previewAll: boolean,
): ChapterStatus {
  if (completed.includes(c.n)) return 'done'
  if (previewAll) return 'open'
  if (!launched || now < c.opensAt) return 'locked-date'
  // chapters are played in order
  if (c.n > 1 && !completed.includes(c.n - 1)) return 'locked-prev'
  return 'open'
}
