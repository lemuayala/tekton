import * as lucide from 'lucide-static'

/**
 * Íconos propios para el editor de Pascal.
 *
 * El código de Pascal es MIT, pero sus íconos no tienen licencia para redistribuir (ver ASSETS.md en su repo).
 * El editor los pide por nombre en /icons/<nombre>.webp: respondemos con un SVG equivalente de Lucide (ISC).
 */
const ICONS: Readonly<Record<string, string>> = {
  appliance: lucide.Refrigerator,
  bathroom: lucide.Bath,
  beam: lucide.RectangleHorizontal,
  blueprint: lucide.DraftingCompass,
  build: lucide.Hammer,
  building: lucide.House,
  ceiling: lucide.PanelTop,
  chimney: lucide.Flame,
  column: lucide.Columns2,
  couch: lucide.Sofa,
  cube: lucide.Box,
  'divide-room': lucide.SquareSplitHorizontal,
  door: lucide.DoorOpen,
  downspout: lucide.Droplets,
  duct: lucide.Wind,
  elevator: lucide.ArrowUpDown,
  fence: lucide.Fence,
  floor: lucide.Grid2x2,
  floorplan: lucide.Ruler,
  gutter: lucide.Droplets,
  HVAC: lucide.AirVent,
  item: lucide.Armchair,
  kitchen: lucide.CookingPot,
  level: lucide.Layers,
  measure: lucide.Ruler,
  mesh: lucide.Box,
  mezzanine: lucide.Layers2,
  paint: lucide.PaintRoller,
  pan: lucide.Hand,
  plugins: lucide.Puzzle,
  'polygon-room': lucide.Pentagon,
  resize: lucide.Scaling,
  roof: lucide.HousePlus,
  room: lucide.Square,
  rotate: lucide.RotateCw,
  scene: lucide.Layers,
  select: lucide.MousePointer2,
  settings: lucide.Settings,
  shelf: lucide.LibraryBig,
  'site-flag': lucide.LandPlot,
  skylight: lucide.SunMedium,
  'solar-panel': lucide.SolarPanel,
  'spawn-point': lucide.PersonStanding,
  stairs: lucide.ChartNoAxesColumnIncreasing,
  'structural-grid': lucide.Grid3x3,
  'terrain-flatten': lucide.Minus,
  'terrain-lower': lucide.TrendingDown,
  'terrain-raise': lucide.Mountain,
  'terrain-smooth': lucide.Waves,
  topview: lucide.Map,
  tree: lucide.TreeDeciduous,
  wall: lucide.BrickWall,
  window: lucide.Grid2x2,
  zone: lucide.SquareDashed,
}

export const ICON_NAMES = Object.keys(ICONS)

const STROKE = '#FDBA74'

/** SVG para un pedido como "wall.webp". Un nombre desconocido recibe un cubo, nunca una imagen rota. */
export function pascalIconSvg(fileName: string): string {
  const name = fileName.replace(/\.(webp|svg|png)$/, '')
  const svg = Object.hasOwn(ICONS, name) ? ICONS[name] : undefined
  return (svg ?? lucide.Box).replaceAll('currentColor', STROKE)
}
