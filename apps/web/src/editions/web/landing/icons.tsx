import type { ReactNode } from 'react'

const Line = ({ children, size = 18 }: { children: ReactNode; size?: number }) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="shrink-0"
  >
    {children}
  </svg>
)

/** El mismo dibujo de la pestaña del navegador (`app/icon.svg`). */
export const Logo = () => (
  <svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32">
    <rect width="32" height="32" rx="8" fill="#1c1917" />
    <path
      d="M5 25h22M8 25V14l8-7 8 7v11"
      fill="none"
      stroke="#f5f5f4"
      strokeWidth="2.2"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
    <circle cx="24" cy="8" r="3" fill="#f97316" />
  </svg>
)

export const Check = () => (
  <span className="text-[#fb923c]">
    <Line size={16}>
      <path d="m5 12 5 5 9-10" />
    </Line>
  </span>
)

export const Cube = () => (
  <Line>
    <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12 4 7.5" />
  </Line>
)

export const Sun = () => (
  <Line>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M19 5l-1.4 1.4M6.4 17.6 5 19" />
  </Line>
)

export const TurnLeft = () => (
  <Line>
    <path d="M4 5v5h5M4.6 10A8 8 0 1 1 4 14" />
  </Line>
)

export const TurnRight = () => (
  <Line>
    <path d="M20 5v5h-5M19.4 10a8 8 0 1 0 .6 4" />
  </Line>
)

export const Plus = () => (
  <Line>
    <path d="M12 5v14M5 12h14" />
  </Line>
)

export const Minus = () => (
  <Line>
    <path d="M5 12h14" />
  </Line>
)

export const Menu = () => (
  <Line>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Line>
)

export const ChevronDown = ({ className }: { className?: string | undefined }) => (
  <span className={className}>
    <Line>
      <path d="m6 9 6 6 6-6" />
    </Line>
  </span>
)

export const Reset = () => (
  <Line size={16}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </Line>
)
