/*
 * MIT License
 * Copyright (c) 2026 Oscar Crescente
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */

import { useEffect, useRef } from 'react'
import {
  AmbientLight, DirectionalLight, MathUtils, Mesh, MeshPhysicalMaterial, PerspectiveCamera,
  Scene, SRGBColorSpace, TextureLoader, WebGLRenderer,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
async function mountBox(stage: HTMLElement, signal: AbortSignal, frontArt: string, spineArt: string) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context || signal.aborted) return
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  canvas.setAttribute('aria-hidden', 'true')

  const textures: Awaited<ReturnType<TextureLoader['loadAsync']>>[] = []
  const loader = new TextureLoader()
  async function loadTexture(url: string) {
    const texture = await loader.loadAsync(url)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
    textures.push(texture)
    return texture
  }
  const [front, spine] = await Promise.allSettled([loadTexture(frontArt), loadTexture(spineArt)])
  if (front.status !== 'fulfilled' || signal.aborted) {
    textures.forEach(texture => texture.dispose())
    renderer.dispose()
    renderer.forceContextLoss()
    return
  }

  const depth = .55
  const geometry = new RoundedBoxGeometry(5.4, 3.6, depth, 3, .035)
  const varnish = { roughness: .56, clearcoat: .36, clearcoatRoughness: .25, specularIntensity: .48 }
  const paper = new MeshPhysicalMaterial({ ...varnish, color: '#202d57' })
  const cover = new MeshPhysicalMaterial({ ...varnish, map: front.value })
  const side = spine.status === 'fulfilled' ? new MeshPhysicalMaterial({ ...varnish, map: spine.value }) : paper
  const box = new Mesh(geometry, [side, paper, paper, paper, cover, paper])
  const scene = new Scene()
  const camera = new PerspectiveCamera(17, 1, .1, 40)
  const key = new DirectionalLight('#fff5ea', 2.2)
  key.position.set(-5, 1, 9)
  const fill = new DirectionalLight('#e4eeff', 2.1)
  fill.position.set(5, 4, -1)
  scene.add(box, new AmbientLight(0xffffff, 1.28), key, fill)

  const restX = .18
  const restY = -.43
  box.rotation.set(restX, restY, .015)
  let targetX = restX
  let targetY = restY
  let frame = 0
  let lastTime = 0
  const canTilt = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')

  function resize() {
    const { clientWidth: width, clientHeight: height } = stage
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.position.z = Math.max(4.12, 6.12 / camera.aspect) / (2 * Math.tan(MathUtils.degToRad(camera.fov / 2)))
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)

  }

  function tilt(now: number) {
    const delta = lastTime ? Math.min((now - lastTime) / 1000, .05) : 1 / 60
    lastTime = now
    box.rotation.x = MathUtils.damp(box.rotation.x, targetX, 15, delta)
    box.rotation.y = MathUtils.damp(box.rotation.y, targetY, 15, delta)
    renderer.render(scene, camera)
    if (Math.abs(box.rotation.x - targetX) + Math.abs(box.rotation.y - targetY) > .001) {
      frame = requestAnimationFrame(tilt)
    } else {
      frame = 0
      lastTime = 0
    }
  }

  function resetTilt() {
    targetX = restX
    targetY = restY
    if (!frame) frame = requestAnimationFrame(tilt)
  }

  stage.addEventListener('pointermove', event => {
    if (!canTilt.matches || event.pointerType === 'touch') return
    const bounds = stage.getBoundingClientRect()
    targetX = restX + ((event.clientY - bounds.top) / bounds.height - .5) * .19
    targetY = restY + ((event.clientX - bounds.left) / bounds.width - .5) * .27
    if (!frame) frame = requestAnimationFrame(tilt)
  }, { signal })
  stage.addEventListener('pointerleave', () => {
    if (canTilt.matches) resetTilt()
  }, { signal })
  canTilt.addEventListener('change', () => {
    if (canTilt.matches) return
    cancelAnimationFrame(frame)
    frame = 0
    lastTime = 0
    box.rotation.x = restX
    box.rotation.y = restY
    renderer.render(scene, camera)
  }, { signal })

  Object.assign(canvas.style, { position: 'absolute', inset: '0', width: '100%', height: '100%' })
  stage.append(canvas)
  resize()
  stage.querySelector('img')!.style.visibility = 'hidden'
  const observer = new ResizeObserver(resize)
  observer.observe(stage)
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault()
    canvas.hidden = true
    stage.querySelector('img')!.style.visibility = 'visible'
  }, { signal })
  canvas.addEventListener('webglcontextrestored', () => {
    canvas.hidden = false
    resize()
    stage.querySelector('img')!.style.visibility = 'hidden'
  }, { signal })

  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    canvas.remove()
    stage.querySelector('img')!.style.visibility = 'visible'
    geometry.dispose()
    new Set([paper, cover, side]).forEach(material => material.dispose())
    textures.forEach(texture => texture.dispose())
    renderer.dispose()
    renderer.forceContextLoss()
  }, { once: true })
}


export default function ProductBox({ cover, spine, alt }: { cover: string; spine: string; alt: string }) {
  const stage = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const controller = new AbortController()
    if (stage.current) void mountBox(stage.current, controller.signal, cover, spine).catch(() => {
      // Keep the printed cover visible when WebGL is unavailable.
    })
    return () => controller.abort()
  }, [cover, spine])

  return (
    <div role="img" aria-label={alt} ref={stage} style={{ position: 'relative', width: '100%', aspectRatio: '3 / 2', display: 'grid', placeItems: 'center' }}>
      <img src={cover} alt="" style={{ width: '80%', maxHeight: '90%', objectFit: 'contain' }} />
    </div>
  )
}
