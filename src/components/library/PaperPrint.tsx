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

import { useEffect, useState } from 'react'

let paper: HTMLCanvasElement | undefined

function pigmentTile() {
  if (paper) return paper
  const tile = document.createElement('canvas')
  tile.width = tile.height = 256
  const ink = tile.getContext('2d')!
  const pixels = ink.createImageData(tile.width, tile.height)
  let seed = 198808
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let y = 0; y < tile.height; y += 2) {
    for (let x = 0; x < tile.width; x += 2) {
      // A little pigment gathers in the same tooth of the paper across adjacent dots.
      const tooth = (random() - .5) * .48
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          const dot = tooth + random() - .5
          const i = ((y + dy) * tile.width + x + dx) * 4
          const pigment = 105 + dot * 46
          pixels.data[i] = pigment
          pixels.data[i + 1] = pigment + 1
          pixels.data[i + 2] = pigment + 5
          pixels.data[i + 3] = 255
        }
      }
    }
  }
  ink.putImageData(pixels, 0, 0)
  paper = tile
  return tile
}

export default function PaperPrint({ src, alt, intensity = 0.83 }: {
  src: string
  alt: string
  intensity?: number
}) {
  const [tile, setTile] = useState('')
  useEffect(() => { setTile(pigmentTile().toDataURL()) }, [])
  return (
    <div style={{ position: 'relative', isolation: 'isolate' }}>
      <img src={src} alt={alt} style={{ display: 'block', width: '100%', height: 'auto' }} />
      <span aria-hidden="true" style={{
        position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'overlay',
        backgroundImage: tile ? `url(${tile})` : undefined, opacity: Math.max(0, Math.min(1, intensity)),
      }} />
    </div>
  )
}
