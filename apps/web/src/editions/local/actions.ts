'use server'

import { redirect } from 'next/navigation'
import { CreateSceneInput, createSceneService } from '@/server/scene-service'
import { sceneStore } from '@/server/scene-store'

export async function createProject(formData: FormData): Promise<void> {
  const parsed = CreateSceneInput.safeParse({ name: formData.get('name') || 'Mi casa' })
  if (!parsed.success) throw new Error('Nombre inválido')
  const meta = await createSceneService(sceneStore()).create(parsed.data)
  redirect(`/proyecto/${meta.id}?paso=lote`)
}
