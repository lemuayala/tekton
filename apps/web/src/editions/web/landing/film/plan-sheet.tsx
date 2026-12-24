import { cn } from '@tekton/ui'
import type { CSSProperties, Ref } from 'react'
import styles from '../motion.module.css'
import {
  LOT,
  onSheet,
  PIXELS_PER_METER,
  POOL,
  ROOMS,
  SHEET_PIXELS,
  SIZES,
  strokesOf,
  TREES,
  WALLS,
} from './blueprint'

const STROKES = WALLS.flatMap(strokesOf)
const LINE = '#fdba74'
const PALE = '#9fc3ea'

const box = ({ from, to }: { from: readonly [number, number]; to: readonly [number, number] }) => {
  const [[right, bottom], [left, top]] = [onSheet(from), onSheet(to)]
  return { x: left, y: top, width: right - left, height: bottom - top }
}
const turn = (i: number, of: number) => ({ '--i': (i / of).toFixed(3) }) as CSSProperties

/** El plano de la casa de muestra: una hoja del tamaño del terreno que la portada acuesta sobre el 3D. */
export function PlanSheet({ ref }: { ref: Ref<SVGSVGElement> }) {
  return (
    <svg
      ref={ref}
      aria-hidden
      width={SHEET_PIXELS}
      height={SHEET_PIXELS}
      viewBox={`0 0 ${SHEET_PIXELS} ${SHEET_PIXELS}`}
      className="absolute left-0 top-0 max-w-none origin-top-left will-change-transform"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <pattern
          id="plano-metro"
          width={PIXELS_PER_METER}
          height={PIXELS_PER_METER}
          patternUnits="userSpaceOnUse"
        >
          <path d={`M${PIXELS_PER_METER} 0H0V${PIXELS_PER_METER}`} stroke={PALE} strokeOpacity="0.16" />
        </pattern>
      </defs>
      <rect width={SHEET_PIXELS} height={SHEET_PIXELS} fill="url(#plano-metro)" />

      <rect
        {...box(LOT)}
        className={styles.label}
        stroke={PALE}
        strokeWidth="2.5"
        strokeDasharray="22 10 4 10"
      />
      <rect
        {...box(POOL)}
        rx="3"
        pathLength={1}
        className={styles.ink}
        stroke={PALE}
        strokeWidth="2"
        fill="#3b82f633"
      />
      {TREES.map((tree) => {
        const [cx, cy] = onSheet(tree)
        return (
          <g key={tree.join()} className={styles.label} stroke={PALE} strokeWidth="1.5">
            <circle cx={cx} cy={cy} r="46" fill="#9fc3ea14" />
            <circle cx={cx} cy={cy} r="4" />
          </g>
        )
      })}

      {STROKES.map(({ kind, d }, i) => (
        <path
          key={d}
          d={d}
          pathLength={1}
          className={styles.ink}
          style={turn(i, STROKES.length)}
          stroke={LINE}
          strokeWidth={kind === 'muro' ? 2.5 : 1.75}
          fill={kind === 'muro' ? '#fb923c' : 'none'}
        />
      ))}

      <g className={cn(styles.label, 'font-mono')} fill="#fff" textAnchor="middle">
        {ROOMS.map(({ name, size, at }) => {
          const [x, y] = onSheet(at)
          return (
            <g key={name}>
              <text x={x} y={size ? y - 4 : y + 6} fontSize="19" fontWeight="600">
                {name}
              </text>
              {size ? (
                <text x={x} y={y + 18} fontSize="15" fill={PALE}>
                  {size}
                </text>
              ) : null}
            </g>
          )
        })}
      </g>
      <g className={cn(styles.label, 'font-mono')} stroke={PALE} strokeWidth="1.5">
        {SIZES.map(({ from, to, text }) => {
          const [[ax, ay], [bx, by]] = [onSheet(from), onSheet(to)]
          const upright = ax === bx
          const [mx, my] = [(ax + bx) / 2, (ay + by) / 2]
          const tick = (x: number, y: number) => `M${x - 6} ${y + 6}L${x + 6} ${y - 6}`
          return (
            <g key={text}>
              <path d={`M${ax} ${ay}L${bx} ${by}${tick(ax, ay)}${tick(bx, by)}`} />
              <text
                x={mx}
                y={my - 7}
                transform={upright ? `rotate(-90 ${mx} ${my})` : undefined}
                fontSize="16"
                textAnchor="middle"
                fill={PALE}
                stroke="none"
              >
                {text}
              </text>
            </g>
          )
        })}
      </g>
    </svg>
  )
}
