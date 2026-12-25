import type { ReactNode } from 'react'

/** Small pictures in full colour, one for each thing there is to do. All drawn for En Pissant, in a 64 by 64 box. */

const PAWN = 'M32 13 A9.5 9.5 0 0 1 38.6 29.4 H40 A2.8 2.8 0 0 1 40 35 H38 C38.6 41 43 44 44.6 49 H46 A3 3 0 0 1 49 52 V55 A3 3 0 0 1 46 58 H18 A3 3 0 0 1 15 55 V52 A3 3 0 0 1 18 49 H19.4 C21 44 25.4 41 26 35 H24 A2.8 2.8 0 0 1 24 29.4 H25.4 A9.5 9.5 0 0 1 32 13 Z'
const word = (text: string, x: number, y: number, size: number, fill: string) => (
  <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="800" fontFamily="var(--font-sans)" fill={fill}>
    {text}
  </text>
)
const watch = (n: string) => (
  <>
    <path d="M27 5 H37 A2 2 0 0 1 39 7 V10 A2 2 0 0 1 37 12 H34.5 V16 H29.5 V12 H27 A2 2 0 0 1 25 10 V7 A2 2 0 0 1 27 5 Z" fill="#c3ccd8" />
    <path d="M49 14 L54 19 L50 23 L45 18 Z" fill="#c3ccd8" />
    <circle cx="32" cy="37" r="23" fill="#2f7fd6" />
    <path d="M32 14 A23 23 0 0 1 32 60 A30 30 0 0 0 32 14 Z" fill="#2364b0" />
    <circle cx="32" cy="37" r="16.5" fill="#f4f8fd" />
    <path d="M32 20.5 A16.5 16.5 0 0 1 48.5 37 H32 Z" fill="#ffc83d" />
    {n ? <>{word(n, 32, 45, 22, '#1c3a5e')}</> : <path d="M32 27 V37 L39 41" fill="none" stroke="#1c3a5e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}
  </>
)

const PICTURES = {
  home: (
    <>
      <path d="M43 9 H50 V24 H43 Z" fill="#b8503a" />
      <path d="M12 29 H52 V53 A4 4 0 0 1 48 57 H16 A4 4 0 0 1 12 53 Z" fill="#ffe6bd" />
      <path d="M36 29 H52 V53 A4 4 0 0 1 48 57 H36 Z" fill="#f0c98c" />
      <path d="M29.2 7.8 A4.2 4.2 0 0 1 34.8 7.8 L59 29.5 A3.3 3.3 0 0 1 56.8 35.3 H7.2 A3.3 3.3 0 0 1 5 29.5 Z" fill="#f2694c" />
      <path d="M34.8 7.8 L59 29.5 A3.3 3.3 0 0 1 56.8 35.3 H42 C42 25 38 14 32 6.7 Q33.5 6.7 34.8 7.8 Z" fill="#cf4c33" />
      <path d="M26 57 V46 A6 6 0 0 1 38 46 V57 Z" fill="#8a4b2b" />
    </>
  ),
  play: (
    <>
      <rect x="5" y="5" width="54" height="54" rx="12" fill="#6fae3c" />
      <path d="M5 17 A12 12 0 0 1 17 5 H32 V32 H5 Z M32 32 H59 V47 A12 12 0 0 1 47 59 H32 Z" fill="#e9f2cf" />
      <path d={PAWN} fill="#3a2705" stroke="#3a2705" strokeWidth="5" strokeLinejoin="round" />
      <path d={PAWN} fill="#ffc93c" />
      <path d="M34 13.2 A9.5 9.5 0 0 1 38.6 29.4 H40 A2.8 2.8 0 0 1 40 35 H38 C38.6 41 43 44 44.6 49 H46 A3 3 0 0 1 49 52 V55 A3 3 0 0 1 46 58 H35 C40 48 36 40 35 32 C39 27 38 18 34 13.2 Z" fill="#e39c12" />
      <path d="M26.5 24 A6 6 0 0 1 30 17.5" fill="none" stroke="#fff3c9" strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  bots: (
    <>
      <path d="M30 6 H34 V16 H30 Z" fill="#93a4b8" />
      <circle cx="32" cy="7" r="4.5" fill="#ff6b57" />
      <path d="M4 29 H12 V43 H4 Z M52 29 H60 V43 H52 Z" fill="#6f8298" />
      <rect x="9" y="14" width="46" height="42" rx="12" fill="#c9d6e4" />
      <path d="M43 14 A12 12 0 0 1 55 26 V44 A12 12 0 0 1 43 56 H32 C46 52 49 28 43 14 Z" fill="#9db0c5" />
      <rect x="15" y="22" width="34" height="17" rx="8.5" fill="#22354c" />
      <circle cx="24.5" cy="30.5" r="4.2" fill="#5fe0ff" />
      <circle cx="39.5" cy="30.5" r="4.2" fill="#5fe0ff" />
      <path d="M25 46.5 H39" stroke="#22354c" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  puzzle: (
    <>
      <path d="M12 22 A4 4 0 0 1 16 18 H23.5 C20.5 10.5 24 5 29.5 5 C35 5 38.5 10.5 35.5 18 H43 A4 4 0 0 1 47 22 V29.5 C54.5 26.5 60 30 60 35.5 C60 41 54.5 44.5 47 41.5 V54 A4 4 0 0 1 43 58 H35 C38 50.5 34.5 46 29.5 46 C24.5 46 21 50.5 24 58 H16 A4 4 0 0 1 12 54 Z" fill="#ff8f3a" />
      <path d="M47 29.5 C54.5 26.5 60 30 60 35.5 C60 41 54.5 44.5 47 41.5 V54 A4 4 0 0 1 43 58 H35 C35.6 56.5 36 55 36.1 53.6 C42 48 43 30 40 18 H43 A4 4 0 0 1 47 22 Z" fill="#e06a17" />
      <path d="M17 34 V25 A2 2 0 0 1 19 23 H24" fill="none" stroke="#ffd0a3" strokeWidth="3.4" strokeLinecap="round" />
    </>
  ),
  learn: (
    <>
      <path d="M15 31 V46 C22 55 42 55 49 46 V31 Z" fill="#3d56c4" />
      <path d="M36 36 L49 31 V46 C46 50 41 52 36 52.6 Z" fill="#2d409b" />
      <path d="M29.8 10.7 A5 5 0 0 1 34.2 10.7 L59 22.3 A3 3 0 0 1 59 27.7 L34.2 39.3 A5 5 0 0 1 29.8 39.3 L5 27.7 A3 3 0 0 1 5 22.3 Z" fill="#6f8bff" />
      <path d="M5 27.7 L29.8 39.3 A5 5 0 0 0 34.2 39.3 L59 27.7 A3 3 0 0 0 60.5 24 L33.5 35 A4 4 0 0 1 30.5 35 L3.5 24 A3 3 0 0 0 5 27.7 Z" fill="#4f68dc" />
      <path d="M32 25 C42 26 53 27 55 31 V45" fill="none" stroke="#ffc83d" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M55 42 L59.5 54 H50.5 Z" fill="#ffc83d" stroke="#ffc83d" strokeWidth="2" strokeLinejoin="round" />
    </>
  ),
  games: (
    <>
      <rect x="6" y="6" width="52" height="52" rx="12" fill="#efe7fb" />
      <path d="M46 6 A12 12 0 0 1 58 18 V46 A12 12 0 0 1 46 58 H40 C52 50 52 20 46 6 Z" fill="#d3c2f0" />
      <rect x="14" y="34" width="9" height="16" rx="3" fill="#ff8f3a" />
      <rect x="27.5" y="25" width="9" height="25" rx="3" fill="#3f9be8" />
      <rect x="41" y="15" width="9" height="35" rx="3" fill="#63b53f" />
    </>
  ),
  you: (
    <>
      <path d="M7 58 C7 44 18 37 32 37 C46 37 57 44 57 58 Z" fill="#25a99b" stroke="#25a99b" strokeWidth="3" strokeLinejoin="round" />
      <path d="M38 37.5 C49 40 57 46 57 58 H42 C46 51 44 43 38 37.5 Z" fill="#178276" stroke="#178276" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="32" cy="20" r="14.5" fill="#ffd3a6" />
      <path d="M32 5.5 A14.5 14.5 0 0 1 32 34.5 C41 28 41 13 32 5.5 Z" fill="#eeb07c" />
      <path d="M17 19 C15 7 25 2 33 3 C43 3 49 10 47 20 C44 15 38 13 32 14 C26 15 20 14 17 19 Z" fill="#5b3a28" />
    </>
  ),
  style: (
    <>
      <path d="M32 6 C48 6 60 16 60 30 C60 40 52 43 45 42 C38 41 37 46 40 50 C43 55 38 59 32 59 C16 59 4 47 4 32 C4 17 16 6 32 6 Z" fill="#e5b178" />
      <path d="M45 42 C52 43 60 40 60 30 C60 22 56 15.5 50 11.5 C57 24 53 35 43 35.5 C32 36 31 45 34 50 C36 54 35 57.5 32 59 C38 59 43 55 40 50 C37 46 38 41 45 42 Z" fill="#c68a4e" />
      <circle cx="20" cy="21" r="5.5" fill="#f2553d" />
      <circle cx="35" cy="16.5" r="5.5" fill="#ffc83d" />
      <circle cx="48" cy="25" r="5" fill="#63b53f" />
      <circle cx="14.5" cy="35" r="5.5" fill="#3f9be8" />
      <circle cx="22" cy="47" r="5.5" fill="#a566e0" />
    </>
  ),
  settings: (
    <>
      <g fill="#9aa7b5">
        {[0, 45, 90, 135].map((a) => (
          <rect key={a} x="25.5" y="4" width="13" height="56" rx="4" transform={`rotate(${a} 32 32)`} />
        ))}
        <circle cx="32" cy="32" r="21" />
      </g>
      <path d="M32 11 A21 21 0 0 1 32 53 A29 29 0 0 0 32 11 Z" fill="#7b8998" />
      <circle cx="32" cy="32" r="10" fill="#36414d" />
      <circle cx="32" cy="32" r="5" fill="#ffc83d" />
    </>
  ),
  daily: (
    <>
      <rect x="7" y="10" width="50" height="48" rx="9" fill="#f5f0e6" />
      <path d="M48 10 A9 9 0 0 1 57 19 V49 A9 9 0 0 1 48 58 H40 C51 50 51 24 48 10 Z" fill="#d9cfbb" />
      <path d="M7 19 A9 9 0 0 1 16 10 H48 A9 9 0 0 1 57 19 V25 H7 Z" fill="#f0523d" />
      <path d="M17 5 H22 V16 H17 Z M42 5 H47 V16 H42 Z" fill="#8d2a1d" stroke="#8d2a1d" strokeWidth="2" strokeLinejoin="round" />
      <path d="M32 29 L35.7 36.9 L44.4 38 L38 44 L39.6 52.6 L32 48.4 L24.4 52.6 L26 44 L19.6 38 L28.3 36.9 Z" fill="#ffc02e" stroke="#ffc02e" strokeWidth="2.5" strokeLinejoin="round" />
    </>
  ),
  rush3: watch('3'),
  rush5: watch('5'),
  timer: watch(''),
  survival: (
    <>
      <path d="M32 56 C14 44 5 34 5 22.5 A14 14 0 0 1 32 17 A14 14 0 0 1 59 22.5 C59 34 50 44 32 56 Z" fill="#f0435f" />
      <path d="M59 22.5 C59 34 50 44 32 56 C45 41 52 26 47 9 A14 14 0 0 1 59 22.5 Z" fill="#c62a48" />
      <path d="M12 21 A7.5 7.5 0 0 1 18.5 14.5" fill="none" stroke="#ffb9c4" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M5.5 32 H20 L25 24 L32 42 L38 29 L41 32 H58.5" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  battle: (
    <>
      {[1, -1].map((s) => (
        <g key={s} transform={`translate(32 32) scale(${s} 1) rotate(45)`}>
          <path d="M-4.5 13 V-24 L0 -32 L4.5 -24 V13 Z" fill="#dfe7f0" />
          <path d="M0 -32 L4.5 -24 V13 H0 Z" fill="#aab9ca" />
          <rect x="-12" y="12" width="24" height="6" rx="3" fill={s > 0 ? '#ffc02e' : '#f0523d'} />
          <rect x="-3.5" y="17" width="7" height="12" rx="2" fill={s > 0 ? '#a8661a' : '#8d2a1d'} />
          <circle cy="30" r="4.5" fill={s > 0 ? '#ffc02e' : '#f0523d'} />
        </g>
      ))}
    </>
  ),
  again: (
    <g transform="translate(0 4)">
      <path d="M32 9 A23 23 0 1 1 9.8 38" fill="none" stroke="#9a5fe0" strokeWidth="10" strokeLinecap="round" />
      <path d="M53 41 A23 23 0 0 1 9.8 38" fill="none" stroke="#7a42bd" strokeWidth="10" strokeLinecap="round" />
      <path d="M32 -1 V19 L17 9 Z" fill="#9a5fe0" stroke="#9a5fe0" strokeWidth="4" strokeLinejoin="round" />
      <path d="M32 23 V33 L39 37" fill="none" stroke="#ffc83d" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  ),
  mistakes: (
    <>
      <circle cx="29" cy="35" r="24" fill="#f0523d" />
      <path d="M29 11 A24 24 0 0 1 29 59 A31 31 0 0 0 29 11 Z" fill="#c93a27" />
      <circle cx="29" cy="35" r="16" fill="#fff4e4" />
      <circle cx="29" cy="35" r="8.5" fill="#f0523d" />
      <path d="M29 35 L48 16" stroke="#3f4a57" strokeWidth="4" strokeLinecap="round" />
      <path d="M45 19 L46 10 L55 2 L56 8.5 L62 9.5 L54 18 Z" fill="#ffc83d" stroke="#ffc83d" strokeWidth="1.5" strokeLinejoin="round" />
    </>
  ),
  openings: (
    <>
      <path d="M4 14 A3 3 0 0 1 7 11 C17 10 26 12 32 17 C38 12 47 10 57 11 A3 3 0 0 1 60 14 V52 A3 3 0 0 1 57 55 C47 54 38 55 32 59 C26 55 17 54 7 55 A3 3 0 0 1 4 52 Z" fill="#a8472f" />
      <path d="M9 9 C19 7.5 27 10 32 15 V54 C26 49 18 48 9 49.5 Z" fill="#fff6e4" />
      <path d="M55 9 C45 7.5 37 10 32 15 V54 C38 49 46 48 55 49.5 Z" fill="#e9d8b8" />
      <path d="M14 18 C19 17.5 23 18.5 27 21 M14 26 C19 25.5 23 26.5 27 29 M14 34 C19 33.5 23 34.5 27 37" fill="none" stroke="#c9a877" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M43.5 18 A5.5 5.5 0 0 1 47 27.5 C47.5 32 51 33 51 38.5 H36 C36 33 39.5 32 40 27.5 A5.5 5.5 0 0 1 43.5 18 Z" fill="#63a63a" />
    </>
  ),
  explorer: (
    <>
      <circle cx="32" cy="32" r="27" fill="#25a99b" />
      <path d="M32 5 A27 27 0 0 1 32 59 A35 35 0 0 0 32 5 Z" fill="#178276" />
      <circle cx="32" cy="32" r="19.5" fill="#f2fbf8" />
      <path d="M46 18 L37 37 L27 27 Z" fill="#f0523d" />
      <path d="M18 46 L27 27 L37 37 Z" fill="#46566a" />
      <circle cx="32" cy="32" r="3" fill="#f2fbf8" />
    </>
  ),
  endgames: (
    <>
      <path d="M10 47 L5 19 A3 3 0 0 1 9.5 16 L20 25 L29 8.5 A3.4 3.4 0 0 1 35 8.5 L44 25 L54.5 16 A3 3 0 0 1 59 19 L54 47 Z" fill="#ffc83d" />
      <path d="M44 25 L54.5 16 A3 3 0 0 1 59 19 L54 47 H37 C44 40 45 22 35 8.5 Z" fill="#e39c12" />
      <path d="M11 45 H53 A2 2 0 0 1 55 47 V54 A3 3 0 0 1 52 57 H12 A3 3 0 0 1 9 54 V47 A2 2 0 0 1 11 45 Z" fill="#c97f0a" />
      <circle cx="32" cy="35" r="5" fill="#f0435f" />
      <circle cx="17.5" cy="37" r="3.2" fill="#3f9be8" />
      <circle cx="46.5" cy="37" r="3.2" fill="#3f9be8" />
    </>
  ),
  coordinates: (
    <>
      <rect x="6" y="6" width="52" height="52" rx="11" fill="#e9f2cf" />
      <path d="M32 6 H47 A11 11 0 0 1 58 17 V32 H32 Z M6 32 H32 V58 H17 A11 11 0 0 1 6 47 Z" fill="#6fae3c" />
      <path d="M32 6 C41 6 47 13 47 21 C47 31 38 36 32 46 C26 36 17 31 17 21 C17 13 23 6 32 6 Z" fill="#f0523d" stroke="#7d1f12" strokeWidth="2.5" />
      <circle cx="32" cy="21" r="6.5" fill="#fff" />
    </>
  ),
  report: (
    <>
      <rect x="9" y="8" width="46" height="51" rx="7" fill="#b8793f" />
      <rect x="14" y="14" width="36" height="40" rx="3" fill="#fdf8ee" />
      <path d="M24 5 H40 A3 3 0 0 1 43 8 V14 A3 3 0 0 1 40 17 H24 A3 3 0 0 1 21 14 V8 A3 3 0 0 1 24 5 Z" fill="#c3ccd8" />
      <path d="M19 45 L27 35 L34 40 L45 25" fill="none" stroke="#63b53f" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  analysis: (
    <>
      <path d="M41 41 L57 57" stroke="#9c6430" strokeWidth="10" strokeLinecap="round" />
      <circle cx="27" cy="27" r="22.5" fill="#c3ccd8" />
      <circle cx="27" cy="27" r="17" fill="#e9f2cf" />
      <path d="M27 10 A17 17 0 0 1 44 27 H27 Z M27 27 V44 A17 17 0 0 1 10 27 Z" fill="#6fae3c" />
      <path d="M15 22 A13 13 0 0 1 22 15" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  medals: (
    <>
      <path d="M14 4 H28 L38 27 L26 31 Z" fill="#3f7fe0" />
      <path d="M50 4 H36 L26 27 L38 31 Z" fill="#f0523d" />
      <circle cx="32" cy="42" r="18" fill="#ffc83d" />
      <path d="M32 24 A18 18 0 0 1 32 60 A24 24 0 0 0 32 24 Z" fill="#e39c12" />
      <path d="M32 32 L35 38.3 L42 39.2 L36.9 44 L38.2 51 L32 47.6 L25.8 51 L27.1 44 L22 39.2 L29 38.3 Z" fill="#fff6d8" stroke="#fff6d8" strokeWidth="1.5" strokeLinejoin="round" />
    </>
  ),
  flame: (
    <>
      <path d="M33 3 C36 14 53 21 53 39 C53 51 44 60 32 60 C20 60 11 51 11 39 C11 30 16 25 19 19 C21 23 23 25 26 26 C25 17 28 9 33 3 Z" fill="#ff7a2e" />
      <path d="M33 3 C36 14 53 21 53 39 C53 51 44 60 32 60 C47 48 47 26 33 3 Z" fill="#e0501a" />
      <path d="M33 29 C35 36 43 39 43 47 C43 54 38 58 32 58 C26 58 21 54 21 47.5 C21 42 25 40 26 36 C29 37 31 34 33 29 Z" fill="#ffd24a" />
    </>
  ),
} satisfies Record<string, ReactNode>

export type ArtName = keyof typeof PICTURES

export function Art({ name, className = '' }: { name: ArtName; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={`shrink-0 ${className}`} data-art={name}>
      {PICTURES[name]}
    </svg>
  )
}
export const ART_NAMES = Object.keys(PICTURES) as ArtName[]
