import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useKingdom } from '../data/KingdomData'
import { CHAPTER_ICON, chapterStatus, type ChapterStatus } from '../data/chapters'
import { useLang } from '../i18n'
import { Guides } from '../components/Guides'
import { formatDate } from '../lib/format'

// Node positions on a 360-wide winding path (percent x, px y).
const POS = [
  { x: 50, y: 70 }, // gift chest
  { x: 26, y: 210 },
  { x: 74, y: 340 },
  { x: 26, y: 470 },
  { x: 74, y: 600 },
  { x: 26, y: 730 },
  { x: 60, y: 870 },
]
const HEIGHT = 960

export function MapPage() {
  const { t, lang } = useLang()
  const nav = useNavigate()
  const { chapters, progress, now, launched, previewAll } = useKingdom()

  const pathD = POS.map((p, i) => {
    const x = (p.x / 100) * 360
    if (i === 0) return `M ${x} ${p.y}`
    const prev = POS[i - 1]
    const px = (prev.x / 100) * 360
    const midY = (prev.y + p.y) / 2
    return `C ${px} ${midY}, ${x} ${midY}, ${x} ${p.y}`
  }).join(' ')

  const statusLabel = (st: ChapterStatus, n: number, opensAt: number) =>
    st === 'done'
      ? `✓ ${t('done')}`
      : st === 'locked-date'
        ? `🔒 ${t('opensOn', { date: formatDate(opensAt, lang) })}`
        : st === 'locked-prev'
          ? `🔒 ${t('finishPrev', { n: n - 1 })}`
          : `▶ ${t('play')}`

  return (
    <main className="page map-page">
      <header className="page-head">
        <Link to="/" className="back" aria-label={t('back')}>
          {lang === 'he' ? '→' : '←'}
        </Link>
        <h1 className="title small">{t('mapTitle')}</h1>
      </header>

      <Guides text={t('mapGuide')} size={80} />

      <div className="map" style={{ height: HEIGHT }} dir="ltr">
        <svg className="map-path" viewBox={`0 0 360 ${HEIGHT}`} preserveAspectRatio="none" aria-hidden>
          <path d={pathD} fill="none" stroke="rgba(255,209,102,0.55)" strokeWidth="5" strokeDasharray="2 12" strokeLinecap="round" />
        </svg>

        {/* scenery */}
        {[
          ['🌲', 6, 130], ['🌳', 88, 150], ['🍄', 90, 260], ['🌷', 8, 330], ['⛲', 88, 470], ['🦋', 10, 560],
          ['🌲', 90, 680], ['🌈', 6, 820], ['🌟', 88, 780], ['🌳', 12, 930],
        ].map(([e, x, y], i) => (
          <span key={i} className="scenery" style={{ left: `${x}%`, top: Number(y) }} aria-hidden>
            {e}
          </span>
        ))}

        {/* the secret entrance: long-press the moon */}
        <SecretMoon onOpen={() => nav('/after-dark')} />

        {/* gift chest */}
        <motion.button
          className="map-node chest open"
          style={{ left: `${POS[0].x}%`, top: POS[0].y }}
          whileTap={{ scale: 0.92 }}
          onClick={() => nav('/coupons')}
        >
          <span className="node-medal">🎁</span>
          <span className="node-title">{t('giftChest')}</span>
        </motion.button>

        {chapters.map((c, i) => {
          const st = chapterStatus(c, progress.completedChapters, now, launched, previewAll)
          const p = POS[i + 1]
          const clickable = st === 'open' || st === 'done'
          return (
            <motion.button
              key={c.n}
              className={`map-node ${st}`}
              style={{ left: `${p.x}%`, top: p.y }}
              whileTap={clickable ? { scale: 0.92 } : undefined}
              onClick={() => clickable && nav(`/chapter/${c.n}`)}
              disabled={!clickable}
              dir={lang === 'he' ? 'rtl' : 'ltr'}
            >
              <span className="node-medal">
                {CHAPTER_ICON[c.n]}
                {st === 'done' && <span className="node-check">✓</span>}
              </span>
              <span className="node-kicker">{t('chapterN', { n: c.n })}</span>
              <span className="node-title">{lang === 'he' ? c.title_he : c.title_en}</span>
              <span className="node-status">{statusLabel(st, c.n, c.opensAt)}</span>
            </motion.button>
          )
        })}
      </div>
    </main>
  )
}

// The secret entrance to After Dark: a pulsing crescent moon with a blinking
// eye and a teasing speech bubble. A tap opens After Dark (the PIN still guards it).
function SecretMoon({ onOpen }: { onOpen: () => void }) {
  const { t } = useLang()
  const [opening, setOpening] = useState(false)
  const open = () => {
    if (opening) return
    setOpening(true)
    navigator.vibrate?.(30)
    setTimeout(onOpen, 350)
  }
  return (
    <div className={`secret-moon-wrap ${opening ? 'opening' : ''}`}>
      <span className="moon-bubble" dir="auto">
        {t('moonHint')}
      </span>
      <button type="button" className="secret-moon" aria-label={t('moonHint')} onClick={open}>
        <span className="moon-ring" aria-hidden />
        <span className="moon-spark s1" aria-hidden>✦</span>
        <span className="moon-spark s2" aria-hidden>✨</span>
        <span className="moon-spark s3" aria-hidden>✦</span>
        <span className="moon-spark s4" aria-hidden>💋</span>
        <svg className="moon-face" viewBox="0 0 64 64" aria-hidden>
          <defs>
            <radialGradient id="moonGlow" cx="40%" cy="35%" r="70%">
              <stop offset="0%" stopColor="#fff6c9" />
              <stop offset="60%" stopColor="#ffd166" />
              <stop offset="100%" stopColor="#f2a93b" />
            </radialGradient>
            <mask id="crescent">
              <rect width="64" height="64" fill="#fff" />
              <circle cx="44" cy="24" r="22" fill="#000" />
            </mask>
          </defs>
          <circle cx="30" cy="34" r="26" fill="url(#moonGlow)" mask="url(#crescent)" />
          {/* blinking eye */}
          <g className="moon-eye">
            <ellipse cx="17" cy="35" rx="4.2" ry="5" fill="#3b1430" />
            <circle cx="18.4" cy="33.2" r="1.5" fill="#fff" />
          </g>
          {/* lashes */}
          <path d="M12 29.5 l-2.6 -2.2 M14.6 28.2 l-1.4 -2.8 M17.8 27.8 l-0.2 -3" stroke="#3b1430" strokeWidth="1.4" strokeLinecap="round" />
          {/* blush + smile */}
          <ellipse cx="20" cy="45" rx="3.6" ry="2" fill="#ff6b8b" opacity="0.6" />
          <path d="M11 47 q5 4 10 1" fill="none" stroke="#3b1430" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  )
}
