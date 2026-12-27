import { execSync } from 'node:child_process'
import { expect, test } from '@playwright/test'

test('memoria', async ({ page, browserName }) => {
  test.setTimeout(600_000)
  await page.addInitScript(() => {
    const M = { tex: new Map<object, [number, string]>(), buf: new Map<object, number>(), rb: new Map<object, [number, string]>(), peak: 0, errors: [] as string[], backend: '' }
    ;(window as any).__M = M
    const total = () => { let t = 0; for (const [b] of M.tex.values()) t += b; for (const b of M.buf.values()) t += b; for (const [b] of M.rb.values()) t += b; M.peak = Math.max(M.peak, t); return t }
    const BPP: Record<number, number> = { 0x8058: 4, 0x8c43: 4, 0x881a: 8, 0x8814: 16, 0x8229: 1, 0x822b: 2, 0x822d: 2, 0x822f: 4, 0x81a5: 2, 0x81a6: 4, 0x8cac: 4, 0x88f0: 4, 0x8cad: 8, 0x8c3a: 4, 0x8059: 4, 0x8051: 3, 0x8c41: 3 }
    const P: any = WebGL2RenderingContext.prototype
    const wrap = (n: string, f: (gl: any, a: any[], r: any) => void) => { const o = P[n]; P[n] = function (...a: any[]) { const r = o.apply(this, a); try { f(this, a, r); } catch {} return r } }
    const TB: Record<number, number> = { 0xde1: 0x8069, 0x8513: 0x8514, 0x806f: 0x806a, 0x8c1a: 0x8c1d }
    const bound = new Map<number, object | null>()
    wrap('bindTexture', (_g, [t, x]) => bound.set(t, x))
    wrap('activeTexture', () => bound.clear())
    const cur = (gl: any, t: number) => { const k = t >= 0x8515 && t <= 0x851a ? 0x8513 : t; return bound.get(k) ?? gl.getParameter(TB[k]!) }
    const mip = (w: number, h: number, l: number) => { let t = 0; for (let i = 0; i < l; i++) t += Math.max(1, w >> i) * Math.max(1, h >> i); return t }
    wrap('texStorage2D', (gl, [t, l, f, w, h]) => { M.tex.set(cur(gl, t), [mip(w, h, l) * (BPP[f] ?? 4) * (t === 0x8513 ? 6 : 1), `${w}x${h} m${l} f${f.toString(16)}${t === 0x8513 ? ' cubo' : ''}`]); total() })
    wrap('texStorage3D', (gl, [t, l, f, w, h, d]) => { M.tex.set(cur(gl, t), [mip(w, h, l) * d * (BPP[f] ?? 4), `${w}x${h}x${d} m${l} f${f.toString(16)}`]); total() })
    wrap('texImage2D', (gl, a) => { const [t, l, f, w, h] = a; if (l === 0 && a.length >= 9 && w * h) { M.tex.set(cur(gl, t), [w * h * (BPP[f] ?? 4) * (t === 0xde1 ? 1 : 6), `img ${w}x${h} f${f.toString(16)}`]); total() } })
    wrap('deleteTexture', (_g, [x]) => M.tex.delete(x))
    wrap('bufferData', (gl, [t, d]) => { const b = gl.getParameter(({ 0x8892: 0x8894, 0x8893: 0x8895, 0x8a11: 0x8a28 } as any)[t]); M.buf.set(b, typeof d === 'number' ? d : (d?.byteLength ?? 0)); total() })
    wrap('deleteBuffer', (_g, [x]) => M.buf.delete(x))
    wrap('renderbufferStorageMultisample', (gl, [, s, f, w, h]) => { M.rb.set(gl.getParameter(0x8ca7), [w * h * (BPP[f] ?? 4) * s, `rb ${w}x${h} s${s} f${f.toString(16)}`]); total() })
    wrap('renderbufferStorage', (gl, [, f, w, h]) => { M.rb.set(gl.getParameter(0x8ca7), [w * h * (BPP[f] ?? 4), `rb ${w}x${h} f${f.toString(16)}`]); total() })
    wrap('deleteRenderbuffer', (_g, [x]) => M.rb.delete(x))
    const D: any = (window as any).GPUDevice?.prototype
    if (D) {
      const ct = D.createTexture
      D.createTexture = function (d: any) {
        M.backend = 'webgpu'
        const t = ct.call(this, d); const s = d.size; const w = s.width ?? s[0], h = s.height ?? s[1] ?? 1, n = s.depthOrArrayLayers ?? s[2] ?? 1
        const b = /32float$/.test(d.format) && d.format.startsWith('rgba') ? 16 : d.format.startsWith('rgba16') ? 8 : /^r8/.test(d.format) ? 1 : /^(rg8|r16|depth16)/.test(d.format) ? 2 : 4
        M.tex.set(t, [mip(w, h, d.mipLevelCount ?? 1) * n * b * (d.sampleCount ?? 1), `${w}x${h}x${n} m${d.mipLevelCount ?? 1} s${d.sampleCount ?? 1} ${d.format}`]); total(); return t }
      const td = (window as any).GPUTexture.prototype.destroy; (window as any).GPUTexture.prototype.destroy = function () { M.tex.delete(this); return td.call(this) }
      const cb = D.createBuffer; D.createBuffer = function (d: any) { const b = cb.call(this, d); M.buf.set(b, d.size); total(); return b }
      const bd = (window as any).GPUBuffer.prototype.destroy; (window as any).GPUBuffer.prototype.destroy = function () { M.buf.delete(this); return bd.call(this) }
    }
    if (navigator.userAgent.includes('iPhone')) { Reflect.deleteProperty(window, 'requestIdleCallback') }
    const read = P.getParameter
    P.getParameter = function (n: number) { return n === 7937 || n === 37446 ? 'Apple GPU' : read.call(this, n) }
  })
  const logs = new Map<string, number>()
  page.on('console', (m) => { const k = `${m.type()} ${m.text()}`.slice(0, 500); logs.set(k, (logs.get(k) ?? 0) + 1) })
  page.on('pageerror', (e) => logs.set(`PAGEERROR ${e.message}`, 1))
  const net: [number, string][] = []
  page.on('response', async (r) => { const n = Number(r.headers()['content-length'] ?? 0); if (n > 40_000) net.push([n, r.url().slice(-70)]) })
  const rss = () => execSync(`ps -eo rss,args | grep -iE 'webkit|chrom|headless' | grep -v grep | sort -rn | head -4 | awk '{print int($1/1024)"MB", $2, $3, $4}'`).toString().replace(/\S*\//g, '')
  const report = async (when: string) => {
    const r = await page.evaluate(() => {
      const M = (window as any).__M; const g = new Map<string, [number, number]>()
      for (const [b, k] of [...M.tex.values(), ...M.rb.values()]) { const e = g.get(k) ?? [0, 0]; g.set(k, [e[0] + 1, e[1] + b]) }
      const sum = (it: any) => [...it].reduce((a: number, b: any) => a + (Array.isArray(b) ? b[0] : b), 0) / 1048576
      return { b: M.backend, gpu: 'gpu' in navigator, tex: sum(M.tex.values()), rb: sum(M.rb.values()), buf: sum(M.buf.values()), peak: M.peak / 1048576, js: (performance as any).memory?.usedJSHeapSize / 1048576, dpr: devicePixelRatio, canvas: [...document.querySelectorAll('canvas')].map((c) => `${c.width}x${c.height}`), top: [...g].sort((a, b) => b[1][1] - a[1][1]).slice(0, 30).map(([k, [n, b]]) => `${(b / 1048576).toFixed(1)}MB  ${n} x ${k}`) }
    })
    console.log(`#### ${browserName} ${when}`, JSON.stringify({ ...r, top: undefined }), '\n' + r.top.join('\n'), '\n' + rss())
  }
  console.log(rss())
  const t0 = Date.now()
  await page.goto('/')
  await page.waitForFunction(() => ['live', 'failed'].includes(document.querySelector('#inicio')?.getAttribute('data-stage') ?? ''), null, { timeout: 400_000 }).catch(() => {})
  console.log('termina en', await page.locator('#inicio').getAttribute('data-stage'), Math.round((Date.now() - t0) / 1000), 's')
  await report('fin')
  for (const [k, n] of logs) console.log(`LOG x${n} ${k}`)
  console.log(net.sort((a, b) => b[0] - a[0]).slice(0, 40).map(([n, u]) => `${(n / 1024).toFixed(0)}KB ${u}`).join('\n'))
  const jpg = await page.screenshot({ type: 'jpeg', quality: 60, timeout: 100_000 }).catch(() => null)
  if (jpg) { const t = jpg.toString('base64'); for (let i = 0; i < t.length; i += 6000) console.log(`@@IMG mem-${test.info().project.name} ${t.slice(i, i + 6000)}`) }
  expect(true).toBe(true)
})
