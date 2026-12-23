// La IA, la pantalla y las pruebas leen y escriben el lote por acá: una sola traducción entre Tekton y Pascal.

export type { NodeChanges } from './ground'
export { hasLawn, lawnChanges, refreshLawn } from './lawn'
export { LotChange, type LotState, lotPatch, readLot } from './lot'
export { findSite, type SceneNodeLike, type SceneNodes } from './nodes'
export { type BuiltScene, readBuilt } from './obstacles'
export { type FacadeSun, SUN_LIMITS, type SunReport, sunReport, type ZoneSun } from './sun-report'
export {
  type LotSide,
  Pool,
  poolChanges,
  Surroundings,
  surroundingsChanges,
} from './surroundings'
