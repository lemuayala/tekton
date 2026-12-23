'use client'

import {
  BuildPanelRoomsSection,
  BuildPanelSection,
  BuildToolGrid,
  BuildToolTile,
  selectWallDrawVariant,
  TerrainSculptPanel,
  ToolOptionsPanel,
  useEditor,
  useWallDrawVariant,
} from '@pascal-app/editor'
import { activateBuildTool, BUILD_TOOL_GROUPS } from './build-tools'

/** Panel "Construir": ambientes primero, después aberturas, estructura, exterior y terreno. */
export function BuildPanel() {
  const mode = useEditor((s) => s.mode)
  const tool = useEditor((s) => s.tool)
  const wallVariant = useWallDrawVariant()
  const armedKind = mode === 'build' ? tool : null
  const sculpting = mode === 'terrain-sculpt'

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-3">
      <BuildPanelRoomsSection
        activeVariant={armedKind === 'wall' ? wallVariant : null}
        onSelect={(variant) => {
          activateBuildTool('wall')
          selectWallDrawVariant(variant)
        }}
      />
      {BUILD_TOOL_GROUPS.map((group) => (
        <BuildPanelSection key={group.id} id={group.id} title={group.title}>
          <BuildToolGrid columns={3}>
            {group.tools.map((t) => (
              <BuildToolTile
                key={t.kind}
                active={armedKind === t.kind}
                data-build-tool={t.kind}
                iconSrc={t.iconSrc}
                label={t.label}
                onClick={() => activateBuildTool(t.kind)}
              />
            ))}
          </BuildToolGrid>
        </BuildPanelSection>
      ))}
      <BuildPanelSection id="terreno" title="Terreno">
        <BuildToolGrid columns={3}>
          <BuildToolTile
            active={sculpting}
            data-build-tool="terrain-sculpt"
            iconSrc="/icons/terrain-raise.webp"
            label="Esculpir"
            onClick={() => useEditor.getState().setMode(sculpting ? 'select' : 'terrain-sculpt')}
          />
        </BuildToolGrid>
        {sculpting ? <TerrainSculptPanel /> : null}
      </BuildPanelSection>
      <ToolOptionsPanel kind={armedKind} />
    </div>
  )
}
