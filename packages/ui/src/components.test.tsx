import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Button, GlassPanel, LearnCard, StepNav } from './index'

const steps = [
  { id: 'lote', label: 'Mi lote', href: '/lote' },
  { id: 'sol', label: 'Sol y terreno', href: '/sol' },
] as const

describe('StepNav', () => {
  it('marca el paso actual para lectores de pantalla', () => {
    render(<StepNav steps={steps} current="sol" />)
    expect(screen.getByRole('link', { name: 'Sol y terreno' }).getAttribute('aria-current')).toBe('page')
    expect(screen.getByRole('link', { name: 'Mi lote' }).getAttribute('aria-current')).toBeNull()
  })
})

describe('GlassPanel', () => {
  it('usa el tema oscuro de Glass UI y acepta otra etiqueta', () => {
    render(
      <GlassPanel as="section" aria-label="panel">
        hola
      </GlassPanel>,
    )
    const panel = screen.getByRole('region', { name: 'panel' })
    expect(panel.className).toContain('bg-black/60')
    expect(panel.className).toContain('tk-glass')
  })
})

describe('Button', () => {
  it('es type=button por defecto para no enviar formularios sin querer', () => {
    render(<Button>Aplicar</Button>)
    expect(screen.getByRole('button', { name: 'Aplicar' }).getAttribute('type')).toBe('button')
  })
})

describe('LearnCard', () => {
  it('muestra el rótulo y el concepto', () => {
    render(<LearnCard title="¿Qué es la orientación?">El norte da sol todo el año.</LearnCard>)
    expect(screen.getByText('Para aprender')).toBeTruthy()
    expect(screen.getByText('¿Qué es la orientación?')).toBeTruthy()
  })
})
