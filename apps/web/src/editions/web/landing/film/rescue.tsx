'use client'

import { Component, type ReactNode } from 'react'

interface RescueProps {
  onFail: () => void
  children: ReactNode
}

/** Si lo de adentro falla, desaparece solo eso. Sin esto, un error del 3D se lleva la página entera. */
export class Rescue extends Component<RescueProps, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override componentDidCatch(error: unknown) {
    console.error('[tekton] Falló la casa en 3D', error)
    this.props.onFail()
  }

  override render() {
    return this.state.failed ? null : this.props.children
  }
}
