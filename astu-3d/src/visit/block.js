// Parametric ASTU gallery block, modelled on photos/buildings/001 + 002.
//
// Two styles seen on site:
//  - 'bracket' (School of Electrical Eng. pair B 508 & B 509): galleries cantilevered on
//    tapered brackets with a coffered edge fascia, thick solid parapet bands, stone end walls
//    with D-shaped round balconies on every floor, and a projecting perpendicular (+Z) stair
//    tower with two flights flanking a central yellow spine wall into stacked semicircular drums.
//  - 'column' (Block 510 / LAB 5 U-block): square posts at the gallery edge, stepped alternating
//    balcony bays, east corner projecting boxes with horizontal louver bars, notched gable crowns,
//    rainwater downpipes, and taller security-barred classroom windows.
//
// Local frame: x along the block 0..len, body z in [-D, 0], gallery z in [0, G] (faces +z), y up.
// Ends: 'round' | 'plain' | 'open' | 'stair' | 'stairSquare' (start = x 0, end = x len).
import * as THREE from 'three'
import { box, prism, prismX, wallPath, hexa, quad, arcPts } from './builder.js'

const isStair = (e) => e === 'stair' || e === 'stairSquare'
const STAIR_R = 1.55 // half-width & drum radius of front projecting stair tower
const STAIR_FILLET = 0.65 // quarter-round fillet radius connecting corridor parapet to stair
const STAIR_PAR_T = 0.18 // parapet wall thickness

// Shared helper to add a sloped fluorescent ceiling light fixture flush under an angled soffit
function slopedFixture(B, xc, z0, y0, z1, y1) {
  const za = z0 + (z1 - z0) * 0.28, zb = z0 + (z1 - z0) * 0.72
  const ya = y0 + (y1 - y0) * 0.28, yb = y0 + (y1 - y0) * 0.72
  B.add('fixture', hexa(
    [[xc - 0.08, ya - 0.05, za], [xc + 0.08, ya - 0.05, za], [xc + 0.08, yb - 0.05, zb], [xc - 0.08, yb - 0.05, zb]],
    [[xc - 0.08, ya, za], [xc + 0.08, ya, za], [xc + 0.08, yb, zb], [xc - 0.08, yb, zb]]
  ))
  B.add('fixtureSlot', hexa(
    [[xc - 0.032, ya - 0.055, za + (zb - za) * 0.08], [xc + 0.032, ya - 0.055, za + (zb - za) * 0.08],
     [xc + 0.032, yb - 0.055, zb - (zb - za) * 0.08], [xc - 0.032, yb - 0.055, zb - (zb - za) * 0.08]],
    [[xc - 0.032, ya - 0.048, za + (zb - za) * 0.08], [xc + 0.032, ya - 0.048, za + (zb - za) * 0.08],
     [xc + 0.032, yb - 0.048, zb - (zb - za) * 0.08], [xc - 0.032, yb - 0.048, zb - (zb - za) * 0.08]]
  ))
}

// Helper to add a 3D classroom door with timber frame, chevron double leaves, transom, handle, and plate
function addDoorBay(B, put, dx, y, { dw = 1.28, dh = 2.85, plate = true, bucket = false } = {}) {
  B.add('concrete', box(dx - 0.04, y, 0.01, dx, y + dh, 0.065))
  B.add('concrete', box(dx + dw, y, 0.01, dx + dw + 0.04, y + dh, 0.065))
  B.add('concrete', box(dx - 0.04, y + dh - 0.05, 0.01, dx + dw + 0.04, y + dh, 0.065))
  B.add('concrete', box(dx, y + 2.08 - 0.03, 0.01, dx + dw, y + 2.08 + 0.03, 0.055))
  put('door', quad(dw, 2.08), dx + dw / 2, y + 1.04, 0.04)
  B.add('doorHandle', box(dx + dw - 0.18, y + 0.96, 0.041, dx + dw - 0.14, y + 1.10, 0.046))
  B.add('doorHandle', box(dx + dw - 0.28, y + 1.02, 0.046, dx + dw - 0.16, y + 1.05, 0.07))
  put('window', quad(dw, dh - 2.13), dx + dw / 2, y + 2.10 + (dh - 2.10) / 2, 0.04)
  if (plate) put('plate', quad(0.28, 0.18), dx + dw + 0.22, y + 1.78, 0.052)
  if (bucket) {
    const bx = bucket === 'right' ? dx + dw + 0.18 : dx - 0.22
    B.add('bucketRed', new THREE.CylinderGeometry(0.11, 0.08, 0.25, 8).translate(bx, y + 0.125, 0.22))
  }
}

// Helper for ground-level concrete access steps spanning [xA, xB] at the corridor edge z = G
function addGroundSteps(B, xA, xB, P, G, depth = 0.85, steps = 2) {
  for (let s = 0; s < steps; s++) {
    const z0 = G + (depth / steps) * s, z1 = G + (depth / steps) * (s + 1)
    const yTop = P * ((steps - s) / steps)
    B.add('stairs', box(xA, 0, z0, xB, yTop, z1))
  }
  B.collider(hexa(
    [[xA, 0, G + depth + 0.15], [xB, 0, G + depth + 0.15], [xB, 0, G - 0.15], [xA, 0, G - 0.15]],
    [[xA, 0.02, G + depth + 0.15], [xB, 0.02, G + depth + 0.15], [xB, P, G - 0.15], [xA, P, G - 0.15]]
  ))
}

export function galleryBlock(B, o) {
  const {
    len = 44, D = 8.5, G = 2.6, F = 4, FH = 3.4, P = 0.45, bay = 3.7,
    start = 'round', end = 'stair', stone = [], style = 'bracket',
    gaps = [0.3, 0.7], posters = true, gable = [true, true], roof = true, trim = [0, 0],
    front = [], // front-standing stair towers: [{ x, sign, signFloor, signSide, sinks, hasRack }]
    cornerSign = null, // e.g. { x, key } for B 508 west corner label
    steppedBays = [], // bay indices (Block 510) whose corridor balconies project forward
    wingEnd = null, // 'start' | 'end' (Block 510 east wing projecting box + horizontal louvers)
    downpipes = false,
    notchedGable = false,
    tallWindows = false,
  } = o
  const lvl = (k) => P + k * FH
  const yT = lvl(F)
  const RUN = 3.3
  const nb = Math.max(2, Math.round(len / bay)), bw = len / nb
  const sz0 = isStair(start) ? RUN : 0, sz1 = isStair(end) ? len - RUN : len // gallery floor extent
  const col = style === 'column'
  const parH = col ? 1.0 : 1.05
  const stairOpenHalf = STAIR_R - STAIR_PAR_T / 2 + STAIR_FILLET // 2.11 m around f.x

  // ---------------------------------------------------------------- body + roof
  B.add('render', box(0, 0, -D, len, yT, 0), { collide: true })
  B.add('concrete', box(-0.12, 0, -D - 0.12, len + 0.12, 0.3, 0))
  B.add('wall', box(0, P, 0, len, yT - 0.1, 0.02)) // gallery wall: strong yellow paint
  B.add('dado', box(0, P, 0.02, len, P + 1.05, 0.045)) // dark grey band along the ground floor
  B.add('dado', box(0, 0.3, -D - 0.03, len, 1.3, -D))

  const rise = 1.0, zr = (G - D) / 2, zA = -D - 0.4, zB = G + 0.4, roofY = yT + 0.45
  ;[[-0.25, 0.3], [len - 0.3, len + 0.25]].forEach(([xa, xb], i) => {
    if (!gable[i]) return
    B.add('render', prismX([[zA, yT], [zB, yT], [zB, roofY], [zr, roofY + rise], [zA, roofY]], xa, xb), { collide: true })
    B.add('parapet', prismX([[zA - 0.15, yT + 0.3], [zB + 0.15, yT + 0.3], [zB + 0.15, yT + 0.62],
      [zr, yT + 0.62 + rise], [zA - 0.15, yT + 0.62]], xa - 0.12, xb + 0.12))
    if (notchedGable) {
      // Twin raised concrete ridge blocks seen on Block 510 gable ends (photos 113618, 113709)
      for (const [za, zb] of [[zr - 1.35, zr - 0.35], [zr + 0.35, zr + 1.35]]) {
        B.add('parapet', box(xa - 0.12, yT + 0.62 + rise * 0.72, za, xb + 0.12, yT + 0.62 + rise + 0.52, zb))
      }
    }
  })
  if (roof) {
    const sl = (z0, y0, z1, y1) => B.add('roof', hexa(
      [[0.3, y0, z0], [len - 0.3, y0, z0], [len - 0.3, y1, z1], [0.3, y1, z1]],
      [[0.3, y0 + 0.06, z0], [len - 0.3, y0 + 0.06, z0], [len - 0.3, y1 + 0.06, z1], [0.3, y1 + 0.06, z1]]))
    sl(zA, roofY, zr, roofY + rise); sl(zr, roofY + rise, zB, roofY)
  }
  B.add('render', box(0, yT, zA, len, roofY + 0.05, zA + 0.25))
  B.add('render', box(0, yT - 0.1, -D - 0.2, len, roofY, 0))
  for (const e of stone) {
    const x = e === 'start' ? -0.14 : len
    B.add('stone', box(x, 0, -D - 0.14, x + 0.14, yT + 0.1, 0.02))
    // concrete entrance apron / steps running along the stone end wall (photo 145649)
    const ax0 = e === 'start' ? -0.95 : len, ax1 = e === 'start' ? 0 : len + 0.95
    B.add('concrete', box(ax0, 0, -D - 0.15, ax1, 0.18, G), { collide: true })
  }

  // ---------------------------------------------------------------- façades
  const put = (key, geo, cx, cy, z, back) => B.frame(cx, cy, z, back ? Math.PI : 0, () => B.add(key, geo))
  const hash = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7 + len * 17.3) * 43758.5453; return n - Math.floor(n) }
  const win = (ww, h, cx, cy, z, back, a, b, grille = false) => {
    const n = Math.max(1, Math.round(ww / 1.7))
    put(grille ? 'windowGrille' : 'window', quad(ww, h, n / 4, 1, Math.floor(hash(a, b) * 4) / 4), cx, cy, z, back)
  }
  const winH = tallWindows ? 1.42 : 0.85
  const winCyOff = tallWindows ? 2.08 : 2.42
  const sillY = winCyOff - winH / 2 - 0.03

  const frontDoorSpecs = front.flatMap((f) => {
    if (f.sinks) return [
      { dx: f.x - stairOpenHalf - 0.98, dw: 0.88, plate: true },
      { dx: f.x + stairOpenHalf + 0.10, dw: 1.04, plate: true },
    ]
    if (f.hasRack) return [
      { dx: f.x + stairOpenHalf - 0.15, dw: 1.28, plate: true, bucket: 'right' },
      { dx: f.x + stairOpenHalf + 4.80, dw: 1.28, plate: true },
      { dx: f.x - stairOpenHalf - 1.35, dw: 1.04, plate: true },
    ]
    return [{ dx: f.x - stairOpenHalf - 1.55, dw: 1.28, plate: true }]
  })

  for (let k = 0; k < F; k++) {
    const y = lvl(k)
    for (let i = 0; i < nb; i++) {
      const x0 = i * bw, xc = x0 + bw / 2
      const inWingCorner = (wingEnd === 'start' && i === 0) || (wingEnd === 'end' && i === nb - 1)
      if (inWingCorner && k === 0) {
        // Painted white/cream door & board tucked in the wing end alcove (photo 145629)
        put('trim', quad(1.15, 2.0), xc, y + 1.15, 0.045)
        const ww = bw - 0.5
        win(ww, winH, xc, y + winCyOff, 0.05, false, i, k, tallWindows)
        continue
      }
      const inStairOpening = front.some((f) => Math.abs(xc - f.x) < 2.2)
      const inCustomGroundBay = k === 0 && front.some((f) => xc >= f.x - (f.sinks ? 6.2 : 3.2) && xc <= f.x + (f.hasRack ? 6.8 : 5.6))
      const door = i >= 2 && i <= nb - 2 && !inStairOpening && !inCustomGroundBay && (i % 3 === 1 || (k === 0 && i % 4 === 3))
      if (door) {
        addDoorBay(B, put, x0 + 0.85, y)
        const wx0 = x0 + 2.25, ww = Math.max(0.6, x0 + bw - 0.25 - wx0)
        win(ww, winH, wx0 + ww / 2, y + winCyOff, 0.05, false, i, k, tallWindows)
        B.add('curb', box(wx0, y + sillY, 0.01, wx0 + ww, y + sillY + 0.06, 0.065))
        if (k === 0 && posters && i % 2 === 1 && ww > 1.3 && !front.some((f) => xc >= f.x - 9.0 && xc <= f.x + 8.5)) {
          put('poster', quad(Math.min(1.85, ww - 0.1), 1.33), wx0 + ww / 2, y + 1.22, 0.06)
        }
      } else {
        let segs = [[x0 + 0.25, x0 + bw - 0.25]]
        if (k === 0) {
          for (const d of frontDoorSpecs) {
            const d0 = d.dx - 0.08, d1 = d.dx + d.dw + 0.08
            segs = segs.flatMap(([a, b]) => (d1 <= a || d0 >= b ? [[a, b]] : [[a, d0], [d1, b]].filter(([u, v]) => v - u > 0.35)))
          }
        }
        for (const [a, b] of segs) {
          const ww = b - a, wxc = (a + b) / 2
          win(ww, winH, wxc, y + winCyOff, 0.05, false, i, k, tallWindows)
          B.add('curb', box(a, y + sillY, 0.01, b, y + sillY + 0.06, 0.065))
          if (col && tallWindows) {
            for (let bx = a + 0.14; bx < b - 0.06; bx += 0.22) {
              B.add('post', box(bx - 0.014, y + sillY + 0.04, 0.045, bx + 0.014, y + winCyOff + winH / 2, 0.07))
            }
          }
          // upper-floor terracotta board panel under window (photos 113643, fix.jpg, 145543)
          if (!col && k === 1 && hash(i + 9, k) < 0.22 && !front.some((f) => Math.abs(wxc - f.x) < 1.8)) {
            put('panel', quad(ww * 0.58, 0.44), wxc - ww * 0.1, y + 1.74, 0.05)
          }
        }
      }
      // back side: classroom windows
      const wb = bw - 0.8
      win(wb, 1.3, xc, y + 1.85, -D - 0.03, true, i + 40, k)
      B.add('curb', box(xc - wb / 2, y + 1.15, -D - 0.08, xc + wb / 2, y + 1.22, -D))
    }
  }
  // wall pilasters (both styles), edge posts & downpipes (column style)
  for (let i = 0; i <= nb; i++) {
    const x = Math.min(len - 0.2, Math.max(0.2, i * bw))
    B.add('wall', box(x - 0.2, P, 0, x + 0.2, yT - 0.1, 0.22))
    B.add('dado', box(x - 0.21, P, 0, x + 0.21, P + 1.05, 0.235))
    if (col && x > sz0 + 0.3 && x < sz1 - 0.3) {
      B.add('render', box(x - 0.2, 0, G - 0.4, x + 0.2, yT, G), { collide: true })
      if (downpipes && (i % 2 === 0 || i === 1 || i === nb - 1)) {
        const px = Math.min(len - 0.25, Math.max(0.25, x + 0.18))
        B.add('curb', box(px - 0.12, 0, G - 0.05, px + 0.12, 0.24, G + 0.18))
        B.add('fixture', new THREE.CylinderGeometry(0.055, 0.055, yT - 0.1, 8).translate(px, yT / 2 + 0.05, G + 0.06))
      }
    }
  }
  if (col) for (const x of [sz0 + 0.2, sz1 - 0.2]) B.add('render', box(x - 0.2, 0, G - 0.4, x + 0.2, yT, G), { collide: true })

  // small white corner block code sticker (e.g. 'B 508' in photos 113720, 145647)
  if (cornerSign) {
    const csx = cornerSign.x !== undefined ? cornerSign.x : len - 0.22
    put(cornerSign.key, quad(0.42, 0.26), csx, P + 1.22, 0.24)
  }

  // ---------------------------------------------------------------- galleries
  const stepSet = new Set(steppedBays)
  for (let k = 1; k <= F; k++) {
    const y = lvl(k), top = k === F ? y + 0.3 : y + parH
    const xa = k === F ? 0 : sz0, xb = k === F ? len : sz1
    B.add('concrete', box(xa, y - 0.25, 0, xb, y, G), { collide: true })
    B.add('corridorTile', box(xa, y - 0.02, 0.02, xb, y, G - 0.18))
    const pa = Math.max(xa, trim[0]), pb = Math.min(xb, len - trim[1])

    // parapet segments, opened where a front stair landing joins the corridor (all upper levels incl. roof)
    let segs = [[pa, pb]]
    for (const f of front) {
      const o0 = f.x - stairOpenHalf, o1 = f.x + stairOpenHalf
      segs = segs.flatMap(([a, b]) => (o1 <= a || o0 >= b ? [[a, b]] : [[a, o0], [o1, b]].filter(([u, v]) => v - u > 0.05)))
    }
    if (col && k < F && stepSet.size) {
      // Split out stepped projecting balcony bays for Block 510 (photos 145622, 145624)
      for (const bi of stepSet) {
        const ba = Math.max(pa, bi * bw + 0.18), bb = Math.min(pb, (bi + 1) * bw - 0.18)
        if (bb - ba < 0.8) continue
        segs = segs.flatMap(([a, b]) => (bb <= a || ba >= b ? [[a, b]] : [[a, ba], [bb, b]].filter(([u, v]) => v - u > 0.05)))
        const zOut = G + 0.36
        B.add('concrete', box(ba, y - 0.25, G - 0.18, bb, y, zOut), { collide: true })
        B.add('corridorTile', box(ba + 0.16, y - 0.02, G - 0.18, bb - 0.16, y, zOut - 0.18))
        B.add('parapet', box(ba, y - 0.3, zOut - 0.18, bb, top, zOut), { collide: true })
        B.add('parapet', box(ba - 0.03, top - 0.07, zOut - 0.22, bb + 0.03, top, zOut + 0.04))
        B.add('parapet', box(ba, y - 0.3, G - 0.18, ba + 0.18, top, zOut - 0.18), { collide: true })
        B.add('parapet', box(bb - 0.18, y - 0.3, G - 0.18, bb, top, zOut - 0.18), { collide: true })
      }
    }
    for (const [a, b] of segs) {
      B.add('parapet', box(a, y - (col ? 0.3 : 0.45), G - 0.18, b, top, G), { collide: true })
      B.add('parapet', box(a, top - 0.08, G - 0.24, b, top, G + 0.05))
    }
    B.add('trim', box(xa, y - 0.27, 0, xb, y - 0.25, G - 0.18)) // white-painted soffit
    for (let i = 0; i < nb; i++) {
      const xc = (i + 0.5) * bw
      if (xc < xa + 0.8 || xc > xb - 0.8) continue
      B.add('fixture', box(xc - 0.6, y - 0.32, G * 0.45 - 0.09, xc + 0.6, y - 0.27, G * 0.45 + 0.09))
      B.add('fixtureSlot', box(xc - 0.52, y - 0.325, G * 0.45 - 0.035, xc + 0.52, y - 0.32, G * 0.45 + 0.035))
    }
    if (!col) {
      for (let i = 0; i <= nb; i++) { // white tapered cantilever beams
        const x = Math.min(len - 0.3, Math.max(0.3, i * bw)), yb = y - 0.27
        if (x < xa || x > xb) continue
        B.add('trim', hexa(
          [[x - 0.17, yb - 0.5, 0], [x + 0.17, yb - 0.5, 0], [x + 0.17, yb - 0.16, G - 0.2], [x - 0.17, yb - 0.16, G - 0.2]],
          [[x - 0.17, yb, 0], [x + 0.17, yb, 0], [x + 0.17, yb, G - 0.2], [x - 0.17, yb, G - 0.2]]))
      }
      // Coffered longitudinal fascia beam along corridor outer underside (photo 113643)
      for (const [a, b] of segs) {
        if (b - a > 0.4) B.add('trim', box(a, y - 0.43, G - 0.30, b, y - 0.27, G - 0.18))
      }
    }
  }

  // ---------------------------------------------------------------- ground floor walkway
  B.add('concrete', box(0, 0, 0, len, P, G), { collide: true })
  B.add('corridorTile', box(0, P - 0.02, 0.02, len, P, G - 0.18))
  {
    const gapZones = gaps.map((g) => [g * len - 1.1, g * len + 1.1])
    for (const f of front) {
      // Open only the stair entrance plus 1 compact adjacent entry bay per real site photos
      const gNeg = f.sinks ? stairOpenHalf + 3.65 : stairOpenHalf
      const gPos = f.sinks ? stairOpenHalf + 2.85 : (f.hasRack ? stairOpenHalf + 3.65 : stairOpenHalf + 0.35)
      gapZones.push([f.x - gNeg, f.x + gPos])
    }
    if (col && stepSet.size) {
      for (const bi of stepSet) {
        const ba = bi * bw + 0.18, bb = (bi + 1) * bw - 0.18
        gapZones.push([ba, bb])
        const zOut = G + 0.36
        B.add('concrete', box(ba, 0, G - 0.18, bb, P, zOut), { collide: true })
        B.add('parapet', box(ba, P, zOut - 0.18, bb, P + 0.90, zOut), { collide: true })
        B.add('parapet', box(ba, P, G - 0.18, ba + 0.18, P + 0.90, zOut - 0.18), { collide: true })
        B.add('parapet', box(bb - 0.18, P, G - 0.18, bb, P + 0.90, zOut - 0.18), { collide: true })
      }
    }
    let segs = [[Math.max(sz0, trim[0]), Math.min(sz1, len - trim[1])]]
    for (const [o0, o1] of gapZones) {
      segs = segs.flatMap(([a, b]) => (o1 <= a || o0 >= b ? [[a, b]] : [[a, o0], [o1, b]].filter(([u, v]) => v - u > 0.15)))
    }
    for (const [a, b] of segs) B.add('parapet', box(a, P, G - 0.18, b, P + 0.9, G), { collide: true })
    for (const g of gaps) {
      const gx = g * len
      if (!front.some((f) => Math.abs(gx - f.x) < stairOpenHalf + 3.0)) {
        addGroundSteps(B, gx - 1.1, gx + 1.1, P, G, 0.95, 2)
      }
    }
  }

  // Block 510 east wing projecting corner balcony boxes + 4 horizontal louver bars (photos 145629, 145630)
  if (wingEnd) {
    const xOut = wingEnd === 'start' ? 0 : len
    const dir = wingEnd === 'start' ? 1 : -1 // inward along wing
    const boxW = 1.45, louvW = 0.62
    const bx0 = Math.min(xOut, xOut + dir * boxW), bx1 = Math.max(xOut, xOut + dir * boxW)
    const lx0 = Math.min(xOut + dir * boxW, xOut + dir * (boxW + louvW))
    const lx1 = Math.max(xOut + dir * boxW, xOut + dir * (boxW + louvW))
    const zOut = G + 0.42
    for (let k = 0; k < F; k++) {
      const y = lvl(k)
      const yBot = k === 0 ? 0.08 : y - 0.26
      B.add('concrete', box(bx0, yBot, G - 0.20, bx1, y, zOut), { collide: true })
      B.add('parapet', box(bx0, y, zOut - 0.16, bx1, y + 0.96, zOut), { collide: true })
      B.add('parapet', box(wingEnd === 'start' ? bx0 : bx1 - 0.16, y, 0.04, wingEnd === 'start' ? bx0 + 0.16 : bx1, y + 0.96, zOut), { collide: true })
      B.add('parapet', box(wingEnd === 'start' ? bx1 - 0.16 : bx0, y, G - 0.20, wingEnd === 'start' ? bx1 : bx0 + 0.16, y + 0.96, zOut), { collide: true })
      // 4 horizontal louver bars stacked vertically next to corner balcony
      for (let b = 0; b < 4; b++) {
        const ly = y + 0.18 + b * 0.20
        B.add('concrete', box(lx0, ly - 0.035, G - 0.10, lx1, ly + 0.035, G - 0.02))
      }
    }
  }

  // ---------------------------------------------------------------- ends & front stairs
  const sinks = []
  for (const d of frontDoorSpecs) addDoorBay(B, put, d.dx, P, d)
  for (const f of front) {
    frontStair(B, { ...f, F, FH, P, G, lvl })
    if (f.sinks) {
      // B 508 (south block, photos 145456, 145459, 113643):
      // East bay (-x): narrow tan door beside stairwell, twin sinks, ASTU poster, compact 2-step entry & manhole apron
      const xSink = f.x - stairOpenHalf - 1.56
      const xPoster = f.x - stairOpenHalf - 2.78
      sinks.push(xSink)
      put('poster', quad(1.60, 1.15), xPoster, P + 1.20, 0.055)
      addGroundSteps(B, f.x - stairOpenHalf - 3.65, xSink - 0.35, P, G, 0.68, 2)
      // Flat plinth-height concrete apron + raised square manhole box bridging poster steps to stair plinth (photos 145456, 145459)
      B.add('concrete', box(xSink - 0.35, 0, G - 0.10, f.x - stairOpenHalf + 0.15, 0.15, G + 1.05), { collide: true })
      B.add('concrete', box(xSink - 0.30, 0.14, G + 0.12, xSink + 0.62, 0.25, G + 0.94), { collide: true })
      B.add('curb', box(xSink - 0.22, 0.24, G + 0.20, xSink + 0.54, 0.27, G + 0.86))
      // West bay (+x, photo 113643): ASTU poster + sloped concrete entry ramp right beside Ground Flight A
      const xOppPoster = f.x + stairOpenHalf + 1.98
      put('poster', quad(1.55, 1.15), xOppPoster, P + 1.20, 0.055)
      B.add('concrete', hexa(
        [[xOppPoster - 0.80, 0, G + 1.95], [xOppPoster + 0.78, 0, G + 1.95], [xOppPoster + 0.78, 0, G - 0.05], [xOppPoster - 0.80, 0, G - 0.05]],
        [[xOppPoster - 0.80, 0.06, G + 1.95], [xOppPoster + 0.78, 0.06, G + 1.95], [xOppPoster + 0.78, P, G - 0.05], [xOppPoster - 0.80, P, G - 0.05]]
      ), { collide: true })
    } else if (f.hasRack) {
      // B 509 (north block, photos 145542, 145547):
      // East bay (+x): open door + red bucket, ASTU poster, steps, then parapet resumes enclosing black AC rack & Computer Lab door
      const xPoster = f.x + stairOpenHalf + 2.48
      put('poster', quad(1.65, 1.18), xPoster, P + 1.20, 0.055)
      addGroundSteps(B, f.x + 1.95, f.x + stairOpenHalf + 3.60, P, G, 0.68, 2)
      const xLabDoor = f.x + stairOpenHalf + 5.44
      B.add('post', box(xLabDoor - 1.38, P + 1.60, 0.04, xLabDoor - 0.74, P + 2.05, 0.28))
    } else {
      const oppDir = -1
      put('poster', quad(1.65, 1.18), f.x + oppDir * (stairOpenHalf + 2.8), P + 1.20, 0.055)
    }
  }

  for (const [which, kind] of [['start', start], ['end', end]]) {
    const x0 = which === 'start' ? 0 : len, out = which === 'start' ? -1 : 1
    if (kind === 'round') roundEnd(B, { x0, out, F, lvl, G })
    else if (kind === 'plain') {
      for (let k = 1; k < F; k++) {
        const y = lvl(k)
        B.add('parapet', box(Math.min(x0, x0 - out * 0.18), y - 0.3, 0, Math.max(x0, x0 - out * 0.18), y + parH, G), { collide: true })
      }
    } else if (isStair(kind)) {
      stair(B, { x0, out, F, FH, P, G, RUN, square: kind === 'stairSquare', lvl })
      sinks.push(x0 - out * (RUN + 1.2))
    }
  }
  // twin pedestal ceramic wash-basins on the ground-floor walkway next to stair (photos 145456, fix.jpg)
  for (const sx of sinks) for (const dx of [-0.28, 0.28]) {
    const bx = sx + dx
    B.add('ceramic', new THREE.CylinderGeometry(0.07, 0.11, 0.76, 12).translate(bx, P + 0.38, 0.38))
    B.add('ceramic', box(bx - 0.26, P + 0.74, 0.06, bx + 0.26, P + 0.88, 0.52))
    B.add('metal', new THREE.CylinderGeometry(0.015, 0.015, 0.14, 8).translate(bx, P + 0.94, 0.15))
    B.add('fixtureSlot', box(bx - 0.03, P + 0.87, 0.28, bx + 0.03, P + 0.875, 0.34))
  }
  return { yTop: roofY + rise, levels: Array.from({ length: F }, (_, k) => lvl(k)) }
}

// D-shaped balconies stacked at a gallery end (every floor + ground curb + roof cap)
function roundEnd(B, { x0, out, F, lvl, G }) {
  const R = G / 2 + 0.2, cz = G / 2
  const half = (r) => arcPts(x0, cz, r, -Math.PI / 2, Math.PI / 2, 18).map(([x, z]) => [x0 + out * (x - x0), z])
  for (let k = 0; k <= F; k++) {
    const y = lvl(k)
    const disc = half(R - 0.04)
    if (k === 0) {
      B.add('concrete', prism(disc, 0, y), { collide: true })
      B.add('parapet', wallPath(half(R - 0.09), 0.18, y, y + 0.9), { collide: true })
      continue
    }
    B.add('concrete', prism(disc, y - 0.25, y), { collide: true })
    B.add('trim', prism(disc, y - 0.27, y - 0.25))
    const top = k === F ? y + 0.3 : y + 1.05
    B.add('parapet', wallPath(half(R - 0.09), 0.18, y - 0.45, top), { collide: true })
    B.add('parapet', wallPath(half(R - 0.06), 0.26, top - 0.08, top))
    if (k < F) {
      // small drainage weep pipe protruding from the curved balcony face
      B.add('metal', new THREE.CylinderGeometry(0.02, 0.02, 0.14, 6).rotateZ(Math.PI / 2).translate(x0 + out * (R + 0.02), y + 0.06, cz))
    }
  }
}

// Switchback stair inside the gallery's end bays; half-landings project beyond the end.
function stair(B, { x0, out, F, FH, P, G, RUN, square, lvl }) {
  const inw = -out, X = (d) => x0 + inw * d
  const half = G / 2
  const zO0 = half + 0.08, zO1 = G - 0.18, zI0 = 0.02, zI1 = half - 0.08
  const nSteps = 10, T = 0.2

  const flight = (yA, yB, z0, z1, xa, xb) => {
    const rise = (yB - yA) / nSteps, run = (xb - xa) / nSteps
    for (let i = 0; i < nSteps; i++) {
      const x1 = xa + run * i, x2 = xa + run * (i + 1)
      B.add('stairs', box(Math.min(x1, x2), yA + rise * i - 0.02, z0, Math.max(x1, x2), yA + rise * (i + 1), z1))
    }
    B.add('concrete', hexa(
      [[xa, yA - T - 0.05, z0], [xb, yB - T - rise, z0], [xb, yB - T - rise, z1], [xa, yA - T - 0.05, z1]],
      [[xa, yA - 0.05, z0], [xb, yB - rise, z0], [xb, yB - rise, z1], [xa, yA - 0.05, z1]]))
    B.collider(hexa(
      [[xa, yA - 0.2, z0], [xb, yB - 0.2, z0], [xb, yB - 0.2, z1], [xa, yA - 0.2, z1]],
      [[xa, yA, z0], [xb, yB, z0], [xb, yB, z1], [xa, yA, z1]]))
  }
  const sloped = (xa, xb, yA, yB, z0, z1, h, down) => B.add('parapet', hexa(
    [[xa, yA - down, z0], [xb, yB - down, z0], [xb, yB - down, z1], [xa, yA - down, z1]],
    [[xa, yA + h, z0], [xb, yB + h, z0], [xb, yB + h, z1], [xa, yA + h, z1]]), { collide: true })

  const R = half + 0.12
  const halfDisc = (r) => arcPts(x0, half, r, -Math.PI / 2, Math.PI / 2, 18).map(([x, z]) => [x0 + out * (x - x0), z])
  for (let k = 0; k < F - 1; k++) {
    const y = lvl(k), ym = y + FH / 2, y2 = lvl(k + 1)
    flight(y, ym, zO0, zO1, X(RUN), X(0))
    sloped(X(RUN), X(0), y, ym, G - 0.18, G, 1.05, k === 0 ? ym + 0.2 : 0.5)
    sloped(X(RUN), X(0), y, ym, half, half + 0.08, 1.0, 0.3)
    if (square) {
      const xa = Math.min(x0, X(-1.4)), xb = Math.max(x0, X(-1.4))
      B.add('concrete', box(xa, ym - 0.3, -0.1, xb, ym, G + 0.1), { collide: true })
      B.add('parapet', box(Math.min(X(-1.4), X(-1.22)), ym - 0.45, -0.1, Math.max(X(-1.4), X(-1.22)), ym + 1.0, G + 0.1), { collide: true })
      B.add('parapet', box(xa, ym - 0.45, G - 0.08, xb, ym + 1.0, G + 0.1), { collide: true })
      B.add('parapet', box(xa, ym - 0.45, -0.1, xb, ym + 1.0, 0.08), { collide: true })
    } else {
      B.add('concrete', prism(halfDisc(R), ym - 0.35, ym), { collide: true })
      B.add('parapet', wallPath(halfDisc(R + 0.02), 0.2, ym - 0.6, ym + 1.05), { collide: true })
      B.add('parapet', wallPath(halfDisc(R + 0.05), 0.28, ym + 0.97, ym + 1.05))
    }
    if (k === 0) {
      B.add('render', box(Math.min(X(-0.55), X(-1.15)), 0, half - 0.35, Math.max(X(-0.55), X(-1.15)), ym - 0.35, half + 0.35), { collide: true })
    }
    flight(ym, y2, zI0, zI1, X(0), X(RUN))
    sloped(X(0), X(RUN), ym, y2, half - 0.08, half, 1.0, 0.3)
  }
  const yt = lvl(F - 1)
  B.add('parapet', box(Math.min(X(RUN), X(RUN + 0.18)), yt - 0.3, half, Math.max(X(RUN), X(RUN + 0.18)), yt + 1.05, G), { collide: true })
}

// Stair tower standing perpendicular in FRONT (+Z) of the gallery (photos fix.jpg, 145427, 145540, 145543):
//  - Projects outward (+Z) by ~4.45 m from corridor edge z = G, centered at x = xc, width 2*R = 3.10 m.
//  - Two straight flights run along Z on either side of a central yellow spine wall:
//      * +x lane (xc+0.13 .. xc+1.37): climbs OUTWARD (-Z -> +Z) from Floor k (zStart) to Drum k (zDrum)
//      * -x lane (xc-1.37 .. xc-0.13): climbs INWARD  (+Z -> -Z) from Drum k (zDrum) to Floor k+1 (zStart)
//  - Smooth quarter-round parapet fillets curve 90 deg from the X corridor parapet into the Z stair parapets.
//  - Cantilevered semicircular half-landing drums at ym = lvl(k)+FH/2 (k = 0,1,2) + Roof Drum 4 canopy with skylight cutout.
//  - Ground level: vertical dark-grey blade pier under Drum 1, white drum fascia, stepped D-plinth, recessed dark-grey
//    triangular infill under ground flight, and open ground-floor corridor behind the pier.
function frontStair(B, { x: xc, sign = 'B 508', signFloor = 2, signSide = -1, F, FH, P, G, lvl }) {
  const R = STAIR_R
  const tPar = STAIR_PAR_T
  const rFil = STAIR_FILLET
  const spineH = 0.13 // half-thickness of yellow central spine wall (0.26 m thick)
  const xWallCenter = R - tPar / 2 // 1.46 m from xc
  const openHalf = xWallCenter + rFil // 2.11 m from xc

  const zCorCenter = G - tPar / 2 // 2.51 m
  const zStart = zCorCenter + rFil // 3.16 m (where curved fillets finish & stair flights begin)
  const zDrum = zStart + 2.38 // 5.54 m (center of semicircular drums -> apex at 7.09 m)
  const nSteps = 10, Twaist = 0.18

  // +x lane (outward), -x lane (inward)
  const xa0 = xc + spineH, xa1 = xc + R - tPar
  const xb0 = xc - R + tPar, xb1 = xc - spineH

  // Quarter-round fillet centerlines connecting corridor (z = zCorCenter) to stair side wall (x = xc ± xWallCenter)
  const cxPos = xc + openHalf, czFil = zCorCenter + rFil
  const cxNeg = xc - openHalf
  const filPos = arcPts(cxPos, czFil, rFil, -Math.PI / 2, -Math.PI, 10) // (xc+openHalf, zCor) -> (xc+xWallCenter, zStart)
  const filNeg = arcPts(cxNeg, czFil, rFil, -Math.PI / 2, 0, 10)        // (xc-openHalf, zCor) -> (xc-xWallCenter, zStart)

  // Semicircular drum geometry (curving forward +Z from zDrum to zDrum+R)
  const drumArc = arcPts(xc, zDrum, R - tPar / 2, 0, Math.PI, 24)
  const drumDisc = arcPts(xc, zDrum, R - 0.045, 0, Math.PI, 24)

  // Floor/ceiling apron polygon bridging corridor edge (z = G - tPar) to zStart inside the curved fillets
  const filPosInner = arcPts(cxPos, czFil, rFil, -Math.PI / 2, -Math.PI, 10)
  const filNegInner = arcPts(cxNeg, czFil, rFil, -Math.PI / 2, 0, 10)
  const apronPts = [[xc + openHalf, G - tPar], ...filPosInner, ...filNegInner.slice().reverse(), [xc - openHalf, G - tPar]]

  // Helper to build one sloped flight (treads, tile, waist slab, white soffit, fluorescent strip light, BVH ramp)
  const buildFlight = (x0, x1, zA, yA, zB, yB) => {
    const rise = (yB - yA) / nSteps, run = (zB - zA) / nSteps
    for (let i = 0; i < nSteps; i++) {
      const sz0 = zA + run * i, sz1 = zA + run * (i + 1)
      const sy0 = yA + rise * i, sy1 = yA + rise * (i + 1)
      B.add('stairs', box(x0, sy0 - 0.03, Math.min(sz0, sz1), x1, sy1, Math.max(sz0, sz1)))
      B.add('corridorTile', box(x0 + 0.015, sy1 - 0.02, Math.min(sz0, sz1) + 0.01, x1 - 0.015, sy1, Math.max(sz0, sz1) - 0.01))
    }
    // Reinforced concrete waist slab
    B.add('concrete', hexa(
      [[x0, yA - Twaist - 0.04, zA], [x1, yA - Twaist - 0.04, zA], [x1, yB - rise - Twaist - 0.04, zB], [x0, yB - rise - Twaist - 0.04, zB]],
      [[x0, yA - 0.04, zA], [x1, yA - 0.04, zA], [x1, yB - rise - 0.04, zB], [x0, yB - rise - 0.04, zB]]
    ), { collide: true })
    // White-painted soffit underneath waist slab
    B.add('trim', hexa(
      [[x0, yA - Twaist - 0.08, zA], [x1, yA - Twaist - 0.08, zA], [x1, yB - rise - Twaist - 0.08, zB], [x0, yB - rise - Twaist - 0.08, zB]],
      [[x0, yA - Twaist - 0.04, zA], [x1, yA - Twaist - 0.04, zA], [x1, yB - rise - Twaist - 0.04, zB], [x0, yB - rise - Twaist - 0.04, zB]]
    ))
    // Tilted industrial fluorescent strip light flush with angled soffit
    slopedFixture(B, (x0 + x1) / 2, zA, yA - Twaist - 0.08, zB, yB - rise - Twaist - 0.08)
    // Smooth BVH ramp collider
    B.collider(hexa(
      [[x0, yA - 0.22, zA], [x1, yA - 0.22, zA], [x1, yB - 0.22, zB], [x0, yB - 0.22, zB]],
      [[x0, yA, zA], [x1, yA, zA], [x1, yB, zB], [x0, yB, zB]]
    ))
  }

  // Helper for sloped parapet wall + capping arris
  const slopedParapet = (x0, x1, zA, yA, zB, yB, downA = 0.45, downB = 0.45, topH = 1.05) => {
    B.add('parapet', hexa(
      [[x0, yA - downA, zA], [x1, yA - downA, zA], [x1, yB - downB, zB], [x0, yB - downB, zB]],
      [[x0, yA + topH, zA], [x1, yA + topH, zA], [x1, yB + topH, zB], [x0, yB + topH, zB]]
    ), { collide: true })
    B.add('parapet', hexa(
      [[x0 - 0.03, yA + topH - 0.08, zA], [x1 + 0.03, yA + topH - 0.08, zA], [x1 + 0.03, yB + topH - 0.08, zB], [x0 - 0.03, yB + topH - 0.08, zB]],
      [[x0 - 0.03, yA + topH + 0.01, zA], [x1 + 0.03, yA + topH + 0.01, zA], [x1 + 0.03, yB + topH + 0.01, zB], [x0 - 0.03, yB + topH + 0.01, zB]]
    ))
  }

  // -------------------------------------------------------- Ground plinth, blade pier & central spine wall
  const plinthPts = [...arcPts(xc, zDrum, R + 0.35, 0, Math.PI, 24), [xc - R - 0.35, G + 0.15], [xc + R + 0.35, G + 0.15]]
  B.add('concrete', prism(plinthPts, 0, 0.15), { collide: true })
  const plinthCap = [...arcPts(xc, zDrum, R + 0.10, 0, Math.PI, 24), [xc - R - 0.10, zDrum - 0.65], [xc + R + 0.10, zDrum - 0.65]]
  B.add('concrete', prism(plinthCap, 0.15, 0.22), { collide: true })

  // +x Flight A takeoff pad to zStart; -x open entry keeps corridor edge flush at z = G with smooth BVH ramp threshold
  B.add('concrete', box(xc - spineH, 0, G - 0.18, xc + openHalf, P, zStart), { collide: true })
  B.add('corridorTile', box(xc - spineH, P - 0.02, G - 0.15, xc + openHalf - 0.05, P, zStart - 0.04))
  B.add('concrete', box(xc - openHalf, 0, G, xc - spineH, 0.24, G + 0.36), { collide: true })
  B.collider(hexa(
    [[xc - openHalf + 0.04, 0.10, G + 0.48], [xc - spineH, 0.10, G + 0.48], [xc - spineH, 0.10, G - 0.12], [xc - openHalf + 0.04, 0.10, G - 0.12]],
    [[xc - openHalf + 0.04, 0.18, G + 0.48], [xc - spineH, 0.18, G + 0.48], [xc - spineH, P, G - 0.12], [xc - openHalf + 0.04, P, G - 0.12]]
  ))

  // Massive vertical dark-grey blade pier under Drum 1 (photos fix.jpg, 145427)
  const yDrum1 = lvl(0) + FH / 2
  B.add('dado', box(xc - 0.17, 0.15, zDrum - 0.65, xc + 0.17, yDrum1 - 0.36, zDrum + 0.55), { collide: true })
  // White fascia beam capping the blade pier beneath Drum 1's straight edge (photo fix.jpg)
  B.add('trim', box(xc - R + 0.02, yDrum1 - 0.38, zDrum - 0.12, xc + R - 0.02, yDrum1 - 0.22, zDrum + 0.12))

  // Central yellow spine wall between +x and -x flights (runs from zStart to zDrum, full height)
  const yRoof = lvl(F)
  B.add('wall', box(xc - spineH, P, zStart, xc + spineH, yRoof - 0.30, zDrum), { collide: true })
  B.add('dado', box(xc - spineH - 0.01, 0.15, zStart, xc + spineH + 0.01, P + 1.05, zDrum))

  // Dark-grey triangular solid wedge wall closing the underside of Ground -> Drum 1 (+x flight) (photo 113657)
  B.add('dado', hexa(
    [[xa0, 0.15, zStart], [xa1, 0.15, zStart], [xa1, 0.15, zDrum], [xa0, 0.15, zDrum]],
    [[xa0, P - 0.12, zStart], [xa1, P - 0.12, zStart], [xa1, yDrum1 - 0.26, zDrum], [xa0, yDrum1 - 0.26, zDrum]]
  ), { collide: true })

  // -------------------------------------------------------- Stacked Levels k = 0 .. F - 1
  for (let k = 0; k < F; k++) {
    const y = lvl(k), ym = y + FH / 2, y2 = lvl(k + 1)

    // Upper floor corridor transition aprons & curved parapet fillets
    if (k > 0) {
      B.add('concrete', prism(apronPts, y - 0.25, y), { collide: true })
      B.add('corridorTile', prism(apronPts, y - 0.02, y))
      B.add('trim', prism(apronPts, y - 0.27, y - 0.25))

      // +x fillet (connected to Flight A on k < F-1, or closed at top floor k = F-1)
      B.add('parapet', wallPath(filPos, tPar, y - 0.45, y + 1.05), { collide: true })
      B.add('parapet', wallPath(filPos, 0.25, y + 0.97, y + 1.05))
      // -x fillet (receives Flight B from Drum k-1)
      B.add('parapet', wallPath(filNeg, tPar, y - 0.45, y + 1.05), { collide: true })
      B.add('parapet', wallPath(filNeg, 0.25, y + 0.97, y + 1.05))

      // Blue enamel building plaque ('B 508' / 'B 509') mounted on the curved fillet (photos 145543, fix.jpg)
      if (k === signFloor) {
        const signKey = sign.includes('508') ? 'towerSign508' : sign.includes('509') ? 'towerSign509' : 'towerSign510'
        const cxS = signSide > 0 ? cxPos : cxNeg
        const dirX = signSide > 0 ? -1 : 1
        const sx = cxS + dirX * (rFil - tPar / 2 - 0.015) * Math.SQRT1_2
        const sz = czFil - (rFil - tPar / 2 - 0.015) * Math.SQRT1_2
        B.frame(sx, y + 0.42, sz, signSide > 0 ? Math.PI / 4 : -Math.PI / 4, () => B.add(signKey, quad(0.42, 0.74)))
      }
    }

    if (k === F - 1) {
      // Top open floor (Floor 3): close off the +x bay where no flight rises above Floor 3 (photo 145427)
      B.add('parapet', box(xc - spineH, y - 0.45, zStart - tPar, xc + R, y + 1.05, zStart), { collide: true })
      B.add('parapet', box(xc - spineH, y + 0.97, zStart - tPar - 0.04, xc + R + 0.04, y + 1.05, zStart + 0.04))
      break
    }

    // Semicircular cantilevered half-landing drum at height ym
    B.add('concrete', prism(drumDisc, ym - 0.25, ym), { collide: true })
    B.add('corridorTile', prism(drumDisc, ym - 0.02, ym))
    B.add('trim', prism(drumDisc, ym - 0.34, ym - 0.25))
    // Crisp transverse white beam along drum diameter z = zDrum (photos fix.jpg, 145543)
    B.add('trim', box(xc - R + 0.02, ym - 0.38, zDrum - 0.09, xc + R - 0.02, ym - 0.24, zDrum + 0.09))
    // Curved roughcast parapet & coping lip
    B.add('parapet', wallPath(drumArc, tPar, ym - 0.45, ym + 1.05), { collide: true })
    B.add('parapet', wallPath(drumArc, 0.26, ym + 0.97, ym + 1.06))
    // Drainage weep pipe protruding from the curved drum face
    const pTh = Math.PI * 0.5 + (signSide > 0 ? -0.22 : 0.22)
    B.add('metal', new THREE.CylinderGeometry(0.022, 0.022, 0.18, 6).rotateX(Math.PI / 2).translate(
      xc + (R + 0.03) * Math.cos(pTh), ym + 0.08, zDrum + (R + 0.03) * Math.sin(pTh)
    ))

    // Flight A (+x lane): climbs OUTWARD from (zStart, y) to (zDrum, ym)
    buildFlight(xa0, xa1, zStart, y, zDrum, ym)
    slopedParapet(xa1, xc + R, zStart, y, zDrum, ym, k === 0 ? y - 0.16 : 0.45, 0.45, 1.05)
    // Hardwood handrail along spine wall side of Flight A
    B.add('wood', hexa(
      [[xa0 - 0.02, y + 0.88, zStart], [xa0 + 0.04, y + 0.88, zStart], [xa0 + 0.04, ym + 0.88, zDrum], [xa0 - 0.02, ym + 0.88, zDrum]],
      [[xa0 - 0.02, y + 0.94, zStart], [xa0 + 0.04, y + 0.94, zStart], [xa0 + 0.04, ym + 0.94, zDrum], [xa0 - 0.02, ym + 0.94, zDrum]]
    ))

    // Flight B (-x lane): climbs INWARD from (zDrum, ym) to (zStart, y2)
    buildFlight(xb0, xb1, zDrum, ym, zStart, y2)
    slopedParapet(xc - R, xb0, zDrum, ym, zStart, y2, 0.45, 0.45, 1.05)
    B.add('wood', hexa(
      [[xb1 - 0.04, ym + 0.88, zDrum], [xb1 + 0.02, ym + 0.88, zDrum], [xb1 + 0.02, y2 + 0.88, zStart], [xb1 - 0.04, y2 + 0.88, zStart]],
      [[xb1 - 0.04, ym + 0.94, zDrum], [xb1 + 0.02, ym + 0.94, zDrum], [xb1 + 0.02, y2 + 0.94, zStart], [xb1 - 0.04, y2 + 0.94, zStart]]
    ))
  }

  // -------------------------------------------------------- Roof Canopy Drum 4 (with rectangular skylight cutout)
  const holePts = [[xc - 0.40, zDrum + 0.34], [xc + 0.40, zDrum + 0.34], [xc + 0.40, zDrum + 0.98], [xc - 0.40, zDrum + 0.98]].reverse()
  // Rectangular apron roof from G - tPar to zDrum
  const roofApronPts = [
    [xc + openHalf, G - tPar],
    ...filPosInner,
    [xc + R, zDrum],
    [xc - R, zDrum],
    ...filNegInner.slice().reverse(),
    [xc - openHalf, G - tPar],
  ]
  B.add('concrete', prism(roofApronPts, yRoof - 0.25, yRoof), { collide: true })
  B.add('trim', prism(roofApronPts, yRoof - 0.31, yRoof - 0.25))
  // Roof semicircular canopy with rectangular skylight opening
  B.add('concrete', prism(drumDisc, yRoof - 0.25, yRoof, [holePts]), { collide: true })
  B.add('trim', prism(drumDisc, yRoof - 0.31, yRoof - 0.25, [holePts]))
  // Trim rim inside the skylight hatch
  B.add('parapet', box(xc - 0.42, yRoof - 0.31, zDrum + 0.32, xc + 0.42, yRoof + 0.04, zDrum + 0.36))
  B.add('parapet', box(xc - 0.42, yRoof - 0.31, zDrum + 0.96, xc + 0.42, yRoof + 0.04, zDrum + 1.00))
  B.add('parapet', box(xc - 0.44, yRoof - 0.31, zDrum + 0.36, xc - 0.38, yRoof + 0.04, zDrum + 0.96))
  B.add('parapet', box(xc + 0.38, yRoof - 0.31, zDrum + 0.36, xc + 0.44, yRoof + 0.04, zDrum + 0.96))
  // Continuous roof parapet rim: fillets -> side edges -> Drum 4 arc
  const roofPath = [...filPos, [xc + xWallCenter, zDrum], ...drumArc.slice(1, -1), [xc - xWallCenter, zDrum], ...filNeg.slice().reverse()]
  B.add('parapet', wallPath(roofPath, tPar, yRoof - 0.45, yRoof + 0.32))
  B.add('parapet', wallPath(roofPath, 0.25, yRoof + 0.24, yRoof + 0.33))
  // Fluorescent strip lights on underside of roof canopy
  for (const fx of [(xa0 + xa1) / 2, (xb0 + xb1) / 2]) {
    const fz = (zStart + zDrum) / 2
    B.add('fixture', box(fx - 0.08, yRoof - 0.36, fz - 0.55, fx + 0.08, yRoof - 0.31, fz + 0.55))
    B.add('fixtureSlot', box(fx - 0.032, yRoof - 0.365, fz - 0.48, fx + 0.032, yRoof - 0.36, fz + 0.48))
  }
}
