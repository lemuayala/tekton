'use client'

import { useMemo } from 'react'
import { DesignWorkspace } from '@/components/design-workspace'
import type { StepId } from '@/lib/steps'
import { createHttpSource } from './http-source'

export function LocalWorkspace(props: { projectId: string; name: string; initialStep: StepId }) {
  const source = useMemo(() => createHttpSource(props.projectId, props.name), [props.projectId, props.name])
  return <DesignWorkspace {...props} source={source} assistant />
}
