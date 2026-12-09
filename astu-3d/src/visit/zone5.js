// Zone 5 expansion (Tasks 1–10): North cobblestone compound path, 3-storey Male Dorm courtyard grid,
// communal washhouses, Task 6 interlocking-tile dorm avenue, West Spine road & tactile sidewalks,
// and the STEM Center cobblestone corridor with stone/iron perimeter walls and workshops.
import { box, prism, prismX, hexa, wallPath, quad } from './builder.js'
import { tree, shrub, lamp, noticeBoard, cypress, parkBench, rng } from './nature.js'

const FLOOR_H = 3.05

// Two-slope pitched gable/hip roof plate via hexa (matches block.js style cleanly)
function gableRoof(B, matKey, x0, x1, z0, z1, yEave, ridgeH, { gableMat = 'render' } = {}) {
  const zm = (z0 + z1) / 2, yt = yEave + 0.06
  B.add(matKey, hexa([[x0, yEave, z0], [x1, yEave, z0], [x1, yEave + ridgeH, zm], [x0, yEave + ridgeH, zm]],
    [[x0, yt, z0], [x1, yt, z0], [x1, yt + ridgeH, zm], [x0, yt + ridgeH, zm]]))
  B.add(matKey, hexa([[x0, yEave + ridgeH, zm], [x1, yEave + ridgeH, zm], [x1, yEave, z1], [x0, yEave, z1]],
    [[x0, yt + ridgeH, zm], [x1, yt + ridgeH, zm], [x1, yt, z1], [x0, yt, z1]]))
  if (gableMat) {
    const prof = [[z0 + 0.35, yEave], [z1 - 0.35, yEave], [zm, yEave + ridgeH]]
    B.add(gableMat, prismX(prof, x0 + 0.35, x0 + 0.65))
    B.add(gableMat, prismX(prof, x1 - 0.65, x1 - 0.35))
  }
}

// Stone masonry retaining wall + concrete coping + vertical iron fence + optional roadside drain trench
export function ironWallFence(B, pts, {
  wallH = 0.88,
  fenceH = 1.05,
  wallT = 0.34,
  postStep = 2.4,
  barStep = 0.24,
  wallMat = 'stone',
  fenceMat = 'rustIron',
  withDrain = false,
  drainSide = -1, // -1 left of path direction, +1 right
} = {}) {
  if (pts.length < 2) return
  B.add(wallMat, wallPath(pts, wallT, 0, wallH), { collide: true })
  B.add('concrete', wallPath(pts, wallT + 0.08, wallH, wallH + 0.09))

  const barBase = wallH + 0.09
  const barTop = barBase + fenceH
  B.add(fenceMat, wallPath(pts, 0.045, barBase + 0.05, barBase + 0.095))
  B.add(fenceMat, wallPath(pts, 0.045, barTop - 0.045, barTop))

  for (let s = 0; s < pts.length - 1; s++) {
    const [x0, z0] = pts[s], [x1, z1] = pts[s + 1]
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz)
    if (len < 0.1) continue
    const ux = dx / len, uz = dz / len, ang = Math.atan2(-dz, dx)
    const nx = -uz * drainSide, nz = ux * drainSide

    if (withDrain) {
      // Concrete roadside storm gutter running parallel beside the retaining wall
      const gx = (x0 + x1) / 2 + nx * (wallT / 2 + 0.42)
      const gz = (z0 + z1) / 2 + nz * (wallT / 2 + 0.42)
      B.frame(gx, 0, gz, ang, () => {
        B.add('curb', box(-len / 2, 0, -0.34, len / 2, 0.06, 0.34), { collide: true })
        B.add('concrete', box(-len / 2, 0.06, -0.34, len / 2, 0.22, -0.22))
        B.add('concrete', box(-len / 2, 0.06, 0.22, len / 2, 0.22, 0.34))
      })
    }

    const nPosts = Math.max(2, Math.floor(len / postStep) + 1)
    for (let i = 0; i < nPosts; i++) {
      const t = i / (nPosts - 1)
      B.add(fenceMat, box(x0 + dx * t - 0.035, barBase, z0 + dz * t - 0.035, x0 + dx * t + 0.035, barTop + 0.03, z0 + dz * t + 0.035))
    }
    const nBars = Math.floor(len / barStep)
    for (let i = 1; i < nBars; i++) {
      const t = i / nBars
      B.add(fenceMat, box(x0 + dx * t - 0.012, barBase + 0.06, z0 + dz * t - 0.012, x0 + dx * t + 0.012, barTop - 0.02, z0 + dz * t + 0.012))
    }
  }
}

// Reusable 3-storey hollow-courtyard Male Dormitory (task3_malesDorm + task4..task6)
export function maleDormBlock(B, cx, cz, {
  rot = 0,
  fullInterior = false,
  portalEnd = 1,   // +1 east end, -1 west end
  portalSide = 1,  // +1 south corner, -1 north corner
  seed = 1,
} = {}) {
  const L = 40, D = 24, W = 6.2
  const hx = L / 2, hz = D / 2
  const ix = hx - W, iz = hz - W // inner courtyard: -13.8..13.8 x -5.8..5.8
  const F = 3, yEave = 0.12 + F * FLOOR_H // 9.27 m

  B.frame(cx, 0, cz, rot, () => {
    // Perimeter apron + 1.5m inner courtyard concrete walk ring leaving open dirt garden bed cleanly recessed inside (photo 103035)
    for (const [ax0, az0, ax1, az1] of [
      [-hx - 0.65, -hz - 0.65, hx + 0.65, -iz + 1.5],
      [-hx - 0.65, iz - 1.5, hx + 0.65, hz + 0.65],
      [-hx - 0.65, -iz + 1.5, -ix + 1.5, iz - 1.5],
      [ix - 1.5, -iz + 1.5, hx + 0.65, iz - 1.5],
    ]) B.add('concrete', box(ax0, 0, az0, ax1, 0.13, az1), { collide: true })
    // Central courtyard sunken earth/mulch bed (0.06m below inner concrete walk — zero z-fighting!)
    B.add('dirt', box(-ix + 1.5, 0, -iz + 1.5, ix - 1.5, 0.06, iz - 1.5), { collide: true })
    // Inner courtyard shade tree + tall columnar cypress (photos 103035, 103250)
    tree(B, -2.5, 0.4, { h: 8.4, crown: 4.2, kind: 'round', seed })
    cypress(B, 5.8, -1.1, { h: 9.6, r: 0.72, seed: seed + 7 })
    shrub(B, -8.5, 2.0, { s: 1.0, seed: seed + 13 })
    // Free-standing laundry/drying steel frame in courtyard earth (photo 103035)
    B.add('rustIron', box(-0.8, 0.05, -2.2, -0.74, 1.35, -2.14))
    B.add('rustIron', box(0.8, 0.05, -2.2, 0.86, 1.35, -2.14))
    B.add('rustIron', box(-0.8, 1.32, -2.2, 0.86, 1.37, -2.14))

    // Four perimeter wing masses: inner 1.7m open gallery set back behind concrete columns
    const gW = 1.65 // open courtyard gallery width
    const wings = [
      // [x0, z0, x1, z1, backWallAxis('z'|'x'), backCoord, colAxis, colLine, galleryOuterZ/X]
      [-hx, -hz, hx, -iz - gW, 'z', -iz - gW, 'z', -iz - 0.18, -iz], // North wing
      [-hx, iz + gW, hx, hz, 'z', iz + gW, 'z', iz + 0.18, iz],     // South wing
      [-hx, -iz - gW, -ix - gW, iz + gW, 'x', -ix - gW, 'x', -ix - 0.18, -ix], // West wing
      [ix + gW, -iz - gW, hx, iz + gW, 'x', ix + gW, 'x', ix + 0.18, ix],     // East wing
    ]

    for (const [x0, z0, x1, z1, ax, backC] of wings) {
      // Enclosed ground & upper structural core (leaving an open 2.2m walkthrough tunnel at portalEnd so players can enter courtyard!)
      const isPortalWing = (ax === 'x') && ((portalEnd > 0 && x1 > 0) || (portalEnd < 0 && x0 < 0))
      if (isPortalWing) {
        const doorZ0 = portalSide > 0 ? iz + 1.8 : -hz + 1.4
        const doorZ1 = doorZ0 + 2.2
        if (doorZ0 > z0) {
          B.add('dado', box(x0, 0.12, z0, x1, 1.32, doorZ0), { collide: true })
          B.add('render', box(x0, 1.32, z0, x1, 3.17, doorZ0), { collide: true })
        }
        if (doorZ1 < z1) {
          B.add('dado', box(x0, 0.12, doorZ1, x1, 1.32, z1), { collide: true })
          B.add('render', box(x0, 1.32, doorZ1, x1, 3.17, z1), { collide: true })
        }
        B.add('concrete', box(x0 - 0.1, 0.12, doorZ0, x1 + 0.1, 0.45, doorZ1), { collide: true })
        B.add('render', box(x0, 2.55, doorZ0, x1, 3.17, doorZ1), { collide: true }) // solid doorway lintel soffit
        B.add('render', box(x0, 3.17, z0, x1, yEave, z1), { collide: true })
      } else {
        B.add('dado', box(x0, 0.12, z0, x1, 1.32, z1), { collide: true })
        B.add('render', box(x0, 1.32, z0, x1, yEave, z1), { collide: true })
      }
      // Back wall of open courtyard galleries on each floor: teal dado + yellow plaster (photo 103035)
      for (let k = 0; k < F; k++) {
        const yB = 0.12 + k * FLOOR_H
        const len = ax === 'z' ? x1 - x0 : z1 - z0
        const [bx0, bz0, bx1, bz1] = ax === 'z'
          ? [x0 + 0.05, backC - (backC < 0 ? 0 : 0.03), x1 - 0.05, backC + (backC < 0 ? 0.03 : 0)]
          : [backC - (backC < 0 ? 0 : 0.03), z0 + 0.05, backC + (backC < 0 ? 0.03 : 0), z1 - 0.05]
        B.add('tealDado', box(bx0, yB, bz0, bx1, yB + 1.32, bz1))
        B.add('dormYellow', box(bx0, yB + 1.32, bz0, bx1, yB + FLOOR_H - 0.25, bz1))
        // Dorm room wooden doors facing courtyard every ~4.6m
        const nDoors = Math.max(2, Math.floor(len / 4.8))
        for (let d = 0; d < nDoors; d++) {
          const pos = (ax === 'z' ? x0 : z0) + (d + 0.5) * (len / nDoors)
          const rotY = ax === 'z' ? (backC < 0 ? 0 : Math.PI) : (backC < 0 ? Math.PI / 2 : -Math.PI / 2)
          const px = ax === 'z' ? pos : backC + (backC < 0 ? 0.045 : -0.045)
          const pz = ax === 'z' ? backC + (backC < 0 ? 0.045 : -0.045) : pos
          B.frame(px, yB + 1.05, pz, rotY, () => B.add('panel', quad(0.95, 2.05)))
        }
      }
    }

    // Smooth beige concrete floor bands + pilasters around outer shell
    for (let k = 1; k <= F; k++) {
      const sy = 0.12 + k * FLOOR_H - 0.14
      B.add('trim', box(-hx - 0.04, sy, -hz - 0.04, hx + 0.04, sy + 0.22, -hz + 0.04))
      B.add('trim', box(-hx - 0.04, sy, hz - 0.04, hx + 0.04, sy + 0.22, hz + 0.04))
      B.add('trim', box(-hx - 0.04, sy, -hz, -hx + 0.04, sy + 0.22, hz))
      B.add('trim', box(hx - 0.04, sy, -hz, hx + 0.04, sy + 0.22, hz))
    }

    // Deep vertical projecting lightwell/privacy fins & recessed windows on long North & South outer walls (photos 102945, 102719)
    const finBay = 3.55
    for (const s of [-1, 1]) {
      const zFace = s * hz
      const zFinOut = zFace + s * 1.05
      for (let bx = -hx + 1.2; bx <= hx - 1.2; bx += finBay) {
        B.add('trim', box(bx - 0.12, 0.12, Math.min(zFace, zFinOut), bx + 0.12, yEave, Math.max(zFace, zFinOut)), { collide: true })
        if (bx + finBay <= hx - 1.0) {
          const wx = bx + finBay / 2
          for (let k = 0; k < F; k++) {
            const wy = 0.12 + k * FLOOR_H + 1.72
            B.frame(wx, wy, zFace + s * 0.03, s > 0 ? 0 : Math.PI, () => B.add('window', quad(1.55, 1.35)))
          }
        }
      }
      // Cantilever top fin canopy sill above ground floor & roof eaves
      B.add('trim', box(-hx + 0.8, 3.05, Math.min(zFace, zFinOut), hx - 0.8, 3.22, Math.max(zFace, zFinOut)))
    }

    // End wings (East +hx and West -hx): stair grille cage + sky-blue walkable portal corner on end face
    for (const endS of [-1, 1]) {
      const xFace = endS * hx
      const hasPortal = endS === portalEnd
      if (hasPortal) {
        const doorZ0 = portalSide > 0 ? iz + 1.8 : -hz + 1.4
        const doorZ1 = doorZ0 + 2.2
        const px0 = Math.min(xFace - endS * 0.02, xFace + endS * 0.04)
        const px1 = Math.max(xFace - endS * 0.02, xFace + endS * 0.04)
        // Sky-blue painted pilasters flanking open courtyard entry portal (tucked cleanly below y=3.0 trim band)
        B.add('skyBlue', box(px0, 0.45, doorZ0 - 1.0, px1, 3.00, doorZ0))
        B.add('skyBlue', box(px0, 0.45, doorZ1, px1, 3.00, doorZ1 + 1.0))
        B.add('skyBlue', box(px0, 2.52, doorZ0, px1, 3.00, doorZ1))
        for (let st = 0; st < 3; st++) {
          const pad = 1.45 - st * 0.35
          const sx0 = endS > 0 ? xFace : xFace - pad, sx1 = endS > 0 ? xFace + pad : xFace
          B.add('stairs', box(sx0, st * 0.15, doorZ0 - 0.5, sx1, (st + 1) * 0.15, doorZ1 + 0.5), { collide: true })
        }
        // Step inside courtyard too so player walks smoothly ground -> portal -> courtyard!
        const inX0 = endS > 0 ? ix - 0.6 : -ix, inX1 = endS > 0 ? ix : -ix + 0.6
        B.add('stairs', box(inX0, 0.12, doorZ0, inX1, 0.30, doorZ1), { collide: true })
        // Propped-open leaf against left jamb (inviting walkthrough)
        B.frame(xFace - endS * 0.25, 1.50, doorZ0 + 0.08, endS > 0 ? 0.12 : Math.PI - 0.12, () =>
          B.add('dormDoor', box(0, -1.05, -0.03, 0.85, 1.05, 0.03)))
      }
      // Open exterior dark-iron horizontal grille stairwell slot beside end bay (photos 102835, 102433)
      const gz0 = -portalSide * (hz - 4.8), gz1 = -portalSide * (hz - 1.2)
      const xIn = xFace - endS * 1.4
      B.add('trim', box(Math.min(xFace, xIn), 0.12, Math.min(gz0, gz1) - 0.25, Math.max(xFace, xIn), yEave, Math.min(gz0, gz1)))
      B.add('trim', box(Math.min(xFace, xIn), 0.12, Math.max(gz0, gz1), Math.max(xFace, xIn), yEave, Math.max(gz0, gz1) + 0.25))
      for (let ry = 0.55; ry < yEave - 0.3; ry += 0.26) {
        B.add('rustIron', box(xFace + endS * 0.01, ry, Math.min(gz0, gz1), xFace + endS * 0.05, ry + 0.045, Math.max(gz0, gz1)))
      }
      // Two small upper clerestory/restroom windows on end wall center
      for (let k = 1; k < F; k++) {
        B.frame(xFace + endS * 0.04, 0.12 + k * FLOOR_H + 1.8, 0, endS > 0 ? Math.PI / 2 : -Math.PI / 2, () =>
          B.add('window', quad(1.3, 0.9)))
      }
    }

    // Inner courtyard perimeter galleries (Upper slabs F1/F2 + square columns + 3-rail horizontal steel pipe balustrade)
    const galRings = [
      // North gallery walk + outer edge
      { x0: -ix, z0: -iz - gW, x1: ix, z1: -iz, rx0: -ix, rz0: -iz - 0.06, rx1: ix, rz1: -iz + 0.06 },
      // South gallery
      { x0: -ix, z0: iz, x1: ix, z1: iz + gW, rx0: -ix, rz0: iz - 0.06, rx1: ix, rz1: iz + 0.06 },
      // West gallery
      { x0: -ix - gW, z0: -iz - gW, x1: -ix, z1: iz + gW, rx0: -ix - 0.06, rz0: -iz, rx1: -ix + 0.06, rz1: iz },
      // East gallery
      { x0: ix, z0: -iz - gW, x1: ix + gW, z1: iz + gW, rx0: ix - 0.06, rz0: -iz, rx1: ix + 0.06, rz1: iz },
    ]
    for (let k = 1; k < F; k++) {
      const ySlab = 0.12 + k * FLOOR_H
      for (const g of galRings) {
        B.add('concrete', box(g.x0, ySlab - 0.14, g.z0, g.x1, ySlab, g.z1), { collide: fullInterior })
        // Low masonry curb + 3 horizontal steel rails (photo 103035, 103218)
        B.add('trim', box(g.rx0, ySlab, g.rz0, g.rx1, ySlab + 0.16, g.rz1), { collide: fullInterior })
        for (const h of [0.38, 0.64, 0.90]) {
          B.add('rustIron', box(g.rx0, ySlab + h, g.rz0, g.rx1, ySlab + h + 0.04, g.rz1))
        }
      }
    }

    // Courtyard structural columns at 4.6m rhythm around inner perimeter
    for (let cxP = -ix; cxP <= ix + 0.1; cxP += ix * 2 / 6) {
      for (const czP of [-iz, iz]) B.add('render', box(cxP - 0.18, 0.12, czP - 0.18, cxP + 0.18, yEave, czP + 0.18), { collide: true })
    }
    for (const czP of [-iz * 0.45, 0, iz * 0.45]) {
      for (const cxP of [-ix, ix]) B.add('render', box(cxP - 0.18, 0.12, czP - 0.18, cxP + 0.18, yEave, czP + 0.18), { collide: true })
    }

    // Walkable open steel courtyard stairs in NE courtyard wing for hero dorms (photo 103035 background)
    if (fullInterior) {
      const nSteps = 12
      for (let k = 0; k < F - 1; k++) {
        const y0 = 0.12 + k * FLOOR_H
        for (let st = 0; st < nSteps; st++) {
          const sx0 = 4.5 + st * 0.65, sy1 = y0 + (st + 1) * (FLOOR_H / nSteps)
          B.add('rustIron', box(sx0, sy1 - 0.12, -iz - 1.5, sx0 + 0.68, sy1, -iz - 0.2), { collide: true })
        }
      }
    }

    // Hollow pitched corrugated metal roof over the 4 wings leaving center courtyard 100% open to sky
    const ov = 0.48
    gableRoof(B, 'dormRoof', -hx - ov, hx + ov, -hz - ov, -iz + 0.25, yEave, 1.15)
    gableRoof(B, 'dormRoof', -hx - ov, hx + ov, iz - 0.25, hz + ov, yEave, 1.15)
    B.frame(0, 0, 0, Math.PI / 2, () => {
      gableRoof(B, 'dormRoof', -iz, iz, ix - 0.25, hx + ov, yEave, 1.0)
      gableRoof(B, 'dormRoof', -iz, iz, -hx - ov, -ix + 0.25, yEave, 1.0)
    })
    // Hollow perimeter fascia eaves trim (4 separate edge beams so center courtyard sky stays 100% open!)
    for (const [fx0, fz0, fx1, fz1] of [
      [-hx - ov, -hz - ov, hx + ov, -hz - ov + 0.22],
      [-hx - ov, hz + ov - 0.22, hx + ov, hz + ov],
      [-hx - ov, -hz - ov, -hx - ov + 0.22, hz + ov],
      [hx + ov - 0.22, -hz - ov, hx + ov, hz + ov],
    ]) B.add('trim', box(fx0, yEave - 0.14, fz0, fx1, yEave + 0.06, fz1))
  })
}

// Communal concrete washhouse / shower pavilion with cantilevered awning + outdoor multi-tap sink troughs (task5 photo 102846)
export function washhousePavilion(B, cx, cz, ry = 0) {
  const L = 11.4, D = 5.2, H = 3.05
  B.frame(cx, 0, cz, ry, () => {
    B.add('concrete', box(-L / 2 - 0.7, 0, -D / 2 - 1.6, L / 2 + 0.7, 0.14, D / 2 + 0.7), { collide: true })
    B.add('washTaupe', box(-L / 2, 0.14, -D / 2, L / 2, H, D / 2), { collide: true })
    B.add('dado', box(-L / 2 - 0.02, 0.14, -D / 2 - 0.02, L / 2 + 0.02, 0.75, D / 2 + 0.02))
    // Vertical green louvered vent slits on front & sides
    for (const x of [-4.2, -3.1, -1.6, -0.5, 1.5, 2.7, 4.1]) {
      B.frame(x, 1.55, -D / 2 - 0.02, Math.PI, () => B.add('greenDoor', quad(0.55, 2.15)))
      B.frame(x, 1.55, D / 2 + 0.02, 0, () => B.add('greenDoor', quad(0.55, 2.15)))
    }
    // Pitched metal roof extending into 1.45m front awning (over sinks) supported by dark iron posts
    gableRoof(B, 'dormRoof', -L / 2 - 0.5, L / 2 + 0.5, -D / 2 - 1.55, D / 2 + 0.5, H, 0.82)
    for (const px of [-4.8, -1.6, 1.6, 4.8]) {
      B.add('rustIron', box(px - 0.04, 0.14, -D / 2 - 1.35, px + 0.04, H, -D / 2 - 1.27))
    }
    // Twin outdoor cast-concrete wash troughs with leg piers (photo 102846 left)
    for (const sx of [-2.4, 2.4]) {
      const sz = -D / 2 - 0.42
      B.add('concrete', box(sx - 1.25, 0.68, sz - 0.36, sx + 1.25, 0.92, sz + 0.36), { collide: true })
      B.add('concrete', box(sx - 1.15, 0.14, sz - 0.28, sx - 0.95, 0.68, sz + 0.28))
      B.add('concrete', box(sx + 0.95, 0.14, sz - 0.28, sx + 1.15, 0.68, sz + 0.28))
      B.add('concrete', box(sx - 1.25, 0.92, sz + 0.25, sx + 1.25, 1.18, sz + 0.38))
      for (const tx of [-0.75, 0, 0.75]) {
        B.add('galvSteel', box(sx + tx - 0.02, 0.98, sz + 0.12, sx + tx + 0.02, 1.04, sz + 0.26))
      }
    }
  })
}

// 1-storey academic workshop/lab block with steel grille window bays & optional external galvanized stair (tasks 8-10)
function workshopBlock(B, cx, cz, len, dep, {
  ry = 0, wallMat = 'stemWall', trimMat = 'stemTrim', clerestory = false, extStair = false,
} = {}) {
  const H = 3.85
  B.frame(cx, 0, cz, ry, () => {
    B.add('concrete', box(-len / 2 - 0.6, 0, -dep / 2 - 0.6, len / 2 + 0.6, 0.14, dep / 2 + 0.6), { collide: true })
    B.add('dado', box(-len / 2, 0.14, -dep / 2, len / 2, 0.82, dep / 2))
    B.add(wallMat, box(-len / 2, 0.82, -dep / 2, len / 2, H, dep / 2), { collide: true })
    B.add(trimMat, box(-len / 2 - 0.45, H, -dep / 2 - 0.45, len / 2 + 0.45, H + 0.22, dep / 2 + 0.45))
    gableRoof(B, 'dormRoof', -len / 2 - 0.4, len / 2 + 0.4, -dep / 2 - 0.4, dep / 2 + 0.4, H + 0.22, 0.88)

    const nBays = Math.max(2, Math.floor((len - 3) / 4.2))
    for (let i = 0; i < nBays; i++) {
      const bx = -len / 2 + 2.2 + i * ((len - 4.4) / Math.max(1, nBays - 1))
      for (const s of [-1, 1]) {
        const wy = clerestory ? 3.1 : 2.15
        const wh = clerestory ? 0.9 : 1.75
        B.frame(bx, wy, s * (dep / 2 + 0.03), s > 0 ? 0 : Math.PI, () => B.add('blueGrille', quad(2.4, wh)))
      }
    }

    if (extStair) {
      // Exterior white galvanized steel staircase on SOUTH (+Z) corridor-facing front (task9 photos 102307, 102332)
      const sx0 = len / 2 - 2.2, zIn = dep / 2 + 0.05, zOut = dep / 2 + 1.35
      B.add('galvSteel', box(sx0, 2.35, zIn, sx0 + 3.2, 2.48, zOut), { collide: true })
      for (const px of [sx0 + 0.1, sx0 + 3.1]) {
        for (const pz of [zIn + 0.05, zOut - 0.05]) B.add('galvSteel', box(px - 0.04, 0, pz - 0.04, px + 0.04, 3.35, pz + 0.04))
      }
      B.add('galvSteel', box(sx0, 3.3, zOut - 0.08, sx0 + 3.2, 3.35, zOut))
      const steps = 10
      for (let st = 0; st < steps; st++) {
        const rx = sx0 - 4.2 + st * 0.42, ry1 = 0.14 + (st + 1) * (2.34 / steps)
        B.add('galvSteel', box(rx, ry1 - 0.08, zIn + 0.05, rx + 0.44, ry1, zOut - 0.05), { collide: true })
      }
      B.add('galvSteel', box(sx0 - 4.2, 0.95, zOut - 0.08, sx0, 1.0, zOut))
    }
  })
}

export function buildZone5(B, siteKo, places, globes = []) {
  const c15 = Math.cos((15 * Math.PI) / 180), s15 = Math.sin((15 * Math.PI) / 180)
  const toSite = (wx, wz) => [wx * c15 - wz * s15, wx * s15 + wz * c15]
  const wKoList = []
  // Convert world-axis bbox [x0,z0,x1,z1] into site510.js rotated frame keepOut & track locally
  const koW = (x0, z0, x1, z1) => {
    const a = Math.min(x0, x1), b = Math.min(z0, z1), c = Math.max(x0, x1), d = Math.max(z0, z1)
    wKoList.push([a, b, c, d])
    const corners = [[a, b], [c, b], [c, d], [a, d]].map(([x, z]) => toSite(x, z))
    siteKo(
      Math.min(...corners.map((p) => p[0])), Math.min(...corners.map((p) => p[1])),
      Math.max(...corners.map((p) => p[0])), Math.max(...corners.map((p) => p[1])),
    )
  }

  // ========================================================== TASK 7 · West Spine Asphalt Road & Tactile Sidewalks
  const WX = -224
  B.add('asphalt', box(WX - 3.5, 0, -165, WX + 3.5, 0.10, 135), { collide: true })
  koW(WX - 12, -165, WX + 12, 135)
  for (const lx of [WX - 3.25, WX + 3.13]) B.add('stripeYellow', box(lx, 0.095, -160, lx + 0.12, 0.108, 130))
  for (let z = -156; z < 126; z += 8.0) B.add('stripeWhite', box(WX - 0.06, 0.095, z, WX + 0.06, 0.108, z + 3.2))
  // Tactile brick sidewalks (brickWalk + centered yellow tactile brick guide strip) + raised concrete curbs
  for (const sx of [-1, 1]) {
    const xIn = WX + sx * 3.5, xOut = WX + sx * 6.3, xc = (xIn + xOut) / 2
    B.add('curb', box(Math.min(xIn, xIn + sx * 0.16), 0, -160, Math.max(xIn, xIn + sx * 0.16), 0.18, 130), { collide: true })
    B.add('tactileWalk', box(Math.min(xIn, xOut), 0, -160, Math.max(xIn, xOut), 0.16, 130), { collide: true })
    B.add('stripeYellow', box(xc - 0.26, 0.155, -160, xc + 0.26, 0.168, 130))
    for (let z = -140; z < 120; z += 18) B.add('stormDrain', box(Math.min(xIn, xIn + sx * 0.75), 0.148, z, Math.max(xIn, xIn + sx * 0.75), 0.168, z + 3.2))
  }
  // Zebra crosswalks at North Path (Z=-36), Dorm Tile Alley (Z=-5), & STEM Corridor (Z=+78)
  for (const zc of [-36, -5, 78]) {
    for (let sx = -2.6; sx <= 2.6; sx += 0.9) {
      B.add('stripeWhite', box(WX + sx - 0.24, 0.096, zc - 1.6, WX + sx + 0.24, 0.109, zc + 1.6))
    }
  }
  // Boundary wall, trees, & benches east of West Spine sidewalk (task7 photo 102545/102605)
  ironWallFence(B, [[WX + 7.2, 6], [WX + 7.2, 58]], { wallMat: 'stone', fenceMat: 'post' })
  for (let z = -110; z <= 105; z += 14) {
    if (Math.abs(z + 36) > 5 && Math.abs(z + 5) > 5 && Math.abs(z - 78) > 5) {
      tree(B, WX + 7.6, z, { h: 8.6, crown: 3.4, kind: z % 28 === 0 ? 'tulip' : 'round', seed: 400 + z })
    }
  }
  parkBench(B, WX + 8.5, -11, Math.PI / 2)
  places.push({ name: 'West Spine Road (B511)', x: toSite(WX, 0)[0], z: toSite(WX, 0)[1], r: 28 })

  // ========================================================== TASK 1 & 2 · North Cobblestone Path + Perforated Block Compound
  // Main E-W cobblestone walkway (West Spine X=-220 -> North of Block 510 X=-58 -> fork SE to EE walkway (-25, -18))
  B.add('cobbleRoad', box(-220, 0, -38.5, -52, 0.07, -34.2), { collide: true })
  koW(-222, -45, -24, -22)
  // Angled fork from (-54, -36) SE to EE N-S paved path (-25, -16) & Block 510 dirt plaza
  B.add('cobbleRoad', prism([[-56, -38.5], [-46, -34.0], [-21, -21.0], [-25, -16.5]], 0, 0.075), { collide: true })
  B.add('dirt', box(-76, -0.02, -39, -25, 0.02, -16))
  // North precast storm-drain slab curb & trimmed boxwood hedges along north lawn (task2 1st.jpg)
  for (let x = -210; x <= -58; x += 4.8) B.add('stormDrain', box(x, 0, -39.3, x + 4.6, 0.14, -38.4), { collide: true })
  B.add('grass', box(-215, 0, -56, -58, 0.04, -39.4), { collide: true })
  for (let x = -175; x <= -78; x += 28) {
    for (let dx = 0; dx < 5.2; dx += 1.3) shrub(B, x + dx, -40.8, { s: 0.72, seed: 500 + x + dx })
  }
  // Low boulder & acacia grove north of path
  B.add('stone', box(-118, 0, -32.2, -116.2, 0.75, -30.5))
  for (let x = -195; x <= -64; x += 18) tree(B, x, -43.5 - (x % 3), { h: 7.4, crown: 3.4, kind: 'round', seed: 550 + x })
  // Low stone retaining wall + black iron bar fence south-west near Block 510 NW corner (task2 105630)
  ironWallFence(B, [[-112, -30.5], [-74, -30.5], [-74, -20.5]], { wallH: 0.58, fenceH: 0.92, fenceMat: 'post' })

  // Task 1 Hero Compound: perforated concrete-block wall shed + turquoise corrugated roof + stone-base perimeter fence
  B.frame(-46, 0, -41.5, (15 * Math.PI) / 180, () => {
    B.add('concrete', box(-7.4, 0, -3.9, 7.4, 0.12, 3.9), { collide: true })
    B.add('concrete', box(-6.8, 0.12, -3.2, 6.8, 3.45, 3.2)) // dark interior core
    B.add('perfBlock', box(-7.0, 0.12, -3.45, 7.0, 3.55, 3.45), { collide: true })
    for (const px of [-7.0, -3.5, 0, 3.5, 7.0]) B.add('curb', box(px - 0.18, 0.12, -3.52, px + 0.18, 3.6, 3.52))
    B.add('curb', box(-7.1, 3.35, -3.55, 7.1, 3.65, 3.55))
    gableRoof(B, 'roofTeal', -7.6, 7.6, -3.9, 3.9, 3.65, 0.82, { gableMat: 'curb' })
    ironWallFence(B, [[-8.6, 4.9], [-2.5, 4.9]], { wallH: 0.25, fenceH: 1.45, wallMat: 'stone' })
    ironWallFence(B, [[0.5, 4.9], [8.6, 4.9], [8.6, -4.9], [-8.6, -4.9], [-8.6, 4.9]], { wallH: 0.25, fenceH: 1.45, wallMat: 'stone' })
  })
  koW(-58, -50, -34, -34)
  places.push({ name: 'North Compound Path', x: toSite(-55, -36)[0], z: toSite(-55, -36)[1], r: 30 })

  // ========================================================== TASK 3–6 · Male Courtyard Dorms Grid, Washhouses, Alleys & S-Curve Lane
  // 9 courtyard dormitories aligned with Zone 5 map (hero dorms around task3/4/5/6 get walkable courtyard stairs!)
  const dorms = [
    [-362, -70, false, 1, 1],
    [-306, -48, true, -1, 1],
    [-256, -26, true, 1, 1],
    [-362, -28, true, 1, 1],
    [-309, -7, true, 1, 1],
    [-256, 16, true, 1, -1],
    [-362, 13, true, 1, -1],
    [-256, -110, false, 1, 1],
    [-312, -90, false, -1, 1],
  ]
  dorms.forEach(([x, z, hero, pEnd, pSide], i) => {
    maleDormBlock(B, x, z, { fullInterior: hero, portalEnd: pEnd, portalSide: pSide, seed: 700 + i * 19 })
    koW(x - 22, z - 14, x + 22, z + 14)
  })
  // Lower bar dormitory buildings along West Spine south of S-curve (including B511 & B514 seen in task8 102500.jpg)
  for (const [bx, bz, name] of [[-256, 53, 'Block 511 (B511)'], [-256, 86, 'South Dorm Bar'], [-312, 98, 'Block 514']]) {
    workshopBlock(B, bx, bz, 36, 11, { wallMat: 'render', trimMat: 'trim' })
    koW(bx - 20, bz - 7.5, bx + 20, bz + 7.5)
    void name
  }
  places.push({ name: 'Male Dorms Courtyard (Task 3)', x: toSite(-309, -7)[0], z: toSite(-309, -7)[1], r: 42 })

  // Task 4 & Task 5 N-S cobblestone dorm alleys + S-curve asphalt lane + Task 6 interlocking tile alley
  B.add('cobbleRoad', box(-337.2, 0, -75, -333.2, 0.065, 22), { collide: true }); koW(-339, -75, -331, 22)
  B.add('cobbleRoad', box(-284.5, 0, -58, -280.5, 0.065, 28), { collide: true }); koW(-287, -58, -278, 28)
  // Circular precast concrete manhole covers in alleys (photos 102945, 102846)
  for (const [mx, mz] of [[-334.4, -8], [-281.8, -11]]) B.add('curb', box(mx - 0.55, 0.06, mz - 0.55, mx + 0.55, 0.22, mz + 0.55))

  // Task 6 East-West interlocking tile sidewalk from Task 5 cobble T-junction (-284.5) heading east to West Spine (photo 102719)
  B.add('tileWalk', box(-284.5, 0, -7.2, WX - 3.5, 0.08, -2.8), { collide: true }); koW(-286, -9, WX - 3, -1)
  B.add('curb', box(-284.5, 0, -7.35, WX - 3.5, 0.14, -7.15))
  B.add('curb', box(-284.5, 0, -2.85, WX - 3.5, 0.14, -2.65))
  for (const bx of [-272, -246]) { parkBench(B, bx, -1.8, 0); parkBench(B, bx - 4, -8.2, Math.PI) }
  for (const tx of [-266, -242]) { tree(B, tx, -9.8, { h: 7.5, crown: 3.1, kind: 'round', seed: 810 - tx }); tree(B, tx + 3, 0.2, { h: 7.2, crown: 3.0, kind: 'round', seed: 820 - tx }) }

  // Curved S-lane asphalt road connecting Libos SW (-370, 29) -> mid dorms -> West Spine (-224, -1)
  const sPts = [[-370, 29], [-320, 12], [-275, 2], [-224, 0.5]]
  for (let i = 0; i < sPts.length - 1; i++) {
    const [x0, z0] = sPts[i], [x1, z1] = sPts[i + 1]
    const len = Math.hypot(x1 - x0, z1 - z0)
    B.frame((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.atan2(-(z1 - z0), x1 - x0), () =>
      B.add('asphalt', box(-len / 2 - 0.5, 0, -2.0, len / 2 + 0.5, 0.085, 2.0), { collide: true }))
  }
  koW(-370, -2, -224, 32)

  // Task 5 & Task 8 Communal Concrete Washhouse Pavilions (turning awning & twin sinks toward +X East alley & crosswalk)
  washhousePavilion(B, -288, 12, -Math.PI / 2)
  koW(-293, 4, -283, 20)
  washhousePavilion(B, -249, 71, -Math.PI / 2)
  koW(-254, 63, -244, 79)

  // ========================================================== TASK 8, 9, 10 · STEM Center Cobblestone Corridor & Academic Labs
  const SZ = 78 // E-W cobblestone corridor centerline
  B.add('cobbleRoad', box(WX + 3.5, 0, SZ - 2.2, 56, 0.075, SZ + 2.2), { collide: true })
  koW(WX + 3, SZ - 4.5, 58, SZ + 4.5)
  // East Plaza Terrace turnaround (task10 102209 far right) connecting straight north toward Block 510/EE
  B.add('paving', box(44, 0, 18, 62, 0.06, SZ + 3.5), { collide: true })
  koW(43, 18, 63, SZ + 4)

  // South side (task9 / task10): continuous stone retaining wall + concrete drain + rust iron fence + ASTU STEM CENTER arched gate
  ironWallFence(B, [[-128, SZ + 2.8], [-58, SZ + 2.8]], { withDrain: true, drainSide: -1 })
  ironWallFence(B, [[-53.6, SZ + 2.8], [43, SZ + 2.8]], { withDrain: true, drainSide: -1 })
  // Arched beige entrance gate reading "ASTU STEM CENTER" (photo 102318)
  B.frame(-55.8, 0, SZ + 2.8, 0, () => {
    B.add('render', box(-2.2, 0, -0.35, -1.65, 3.4, 0.35), { collide: true })
    B.add('render', box(1.65, 0, -0.35, 2.2, 3.4, 0.35), { collide: true })
    B.add('render', box(-2.3, 2.75, -0.45, 2.3, 3.55, 0.45), { collide: true })
    B.frame(0, 3.15, -0.46, Math.PI, () => B.add('stemSign', quad(4.2, 0.92)))
    // Half-opened light-blue security gates inviting walking through inside STEM compound
    B.frame(-1.6, 0, 0.1, -0.85, () => B.add('blueGate', box(0, 0.08, -0.04, 1.45, 2.45, 0.04)))
    B.frame(1.6, 0, 0.1, 0.85, () => B.add('blueGate', box(-1.45, 0.08, -0.04, 0, 2.45, 0.04)))
    B.add('cobbleRoad', box(-1.8, 0, -0.8, 1.8, 0.06, 12.0), { collide: true })
  })
  // STEM Center yellow 1-storey labs inside compound + Engineering Workshop 1
  workshopBlock(B, -55, SZ + 15, 34, 11, { wallMat: 'stemWall', trimMat: 'stemTrim' })
  workshopBlock(B, 5, SZ + 15, 36, 11, { wallMat: 'stemWall', trimMat: 'stemTrim' })
  koW(-74, SZ + 8, 25, SZ + 23)
  // West un-walled workshop (task8 photo 102445 right side)
  workshopBlock(B, -168, SZ + 14, 34, 10, { wallMat: 'washTaupe', trimMat: 'trim', clerestory: true })
  koW(-188, SZ + 7, -148, SZ + 22)

  // North side of STEM Corridor:
  // West yard stone retaining fence + lab block
  ironWallFence(B, [[-210, SZ - 3.6], [-136, SZ - 3.6]], { wallH: 0.72, fenceH: 0.95 })
  workshopBlock(B, -196, SZ - 18, 26, 10, { wallMat: 'render', trimMat: 'trim' })
  koW(-212, SZ - 25, -180, SZ - 11)
  // Mid-North 1-storey academic workshop with EXTERIOR WHITE GALVANIZED STAIRCASE (task9 photos 102307, 102332)
  B.add('grass', box(-132, 0, SZ - 18, -56, 0.03, SZ - 2.3), { collide: true })
  workshopBlock(B, -94, SZ - 19, 28, 10, { wallMat: 'render', trimMat: 'trim', clerestory: true, extStair: true })
  koW(-112, SZ - 26, -74, SZ - 12)
  noticeBoard(B, -104, SZ - 7.5, 0.1)
  // Intervening Zone 5 lab blocks between Block 510 & STEM corridor (matching satellite & map)
  workshopBlock(B, -142, 40, 26, 11, { wallMat: 'render', trimMat: 'trim' })
  koW(-157, 33, -127, 47)
  // Sweeping umbrella acacias shading the northern workshop lawn (photo 102332)
  for (const [ax, az, sd] of [[-110, SZ - 11, 901], [-94, SZ - 11, 902], [-78, SZ - 10, 903], [-36, SZ - 9, 904], [14, SZ - 10, 905]]) {
    tree(B, ax, az, { h: 7.4, crown: 5.2, kind: 'umbrella', seed: sd })
  }
  // Task 10 tapered earth/gravel/aggregate conical mounds & lush tulip shade tree at east junction (photo 102209)
  for (const [mx, mz, rad, h, matK] of [[18, SZ - 5.2, 3.4, 1.35, 'dirt'], [28, SZ - 5.6, 2.8, 1.05, 'dirt'], [13.5, SZ - 4.4, 2.0, 0.72, 'stone']]) {
    const rx = rad, rz = rad * 0.75
    B.add(matK, hexa(
      [[mx - rx, 0, mz - rz], [mx + rx, 0, mz - rz], [mx + rx, 0, mz + rz], [mx - rx, 0, mz + rz]],
      [[mx - rx * 0.22, h, mz - rz * 0.22], [mx + rx * 0.22, h, mz - rz * 0.22], [mx + rx * 0.22, h, mz + rz * 0.22], [mx - rx * 0.22, h, mz + rz * 0.22]],
    ), { collide: true })
  }
  tree(B, 21.5, SZ - 8.2, { h: 7.8, crown: 3.8, kind: 'tulip', seed: 912 })

  places.push({ name: 'STEM Center Gate & Corridor', x: toSite(-55, SZ)[0], z: toSite(-55, SZ)[1], r: 44 })

  // ========================================================== Scattered Zone 5 Trees (avoiding ALL paths/dorms/yards)
  const r = rng(2026)
  for (let tries = 0, placed = 0; placed < 190 && tries < 6000; tries++) {
    const x = -385 + r() * 320, z = -145 + r() * 265
    if (wKoList.some(([a, b, c, d]) => x > a - 1.2 && x < c + 1.2 && z > b - 1.2 && z < d + 1.2)) continue
    if (x > -80 && x < 70 && z > -28 && z < 40) continue // core EE/B510 handled by site510.js
    const roll = r()
    const kind = roll < 0.35 ? 'umbrella' : roll < 0.55 ? 'tulip' : 'round'
    tree(B, x, z, { h: 6.5 + r() * 5, crown: 2.6 + r() * 2.8, kind, seed: 1200 + placed })
    placed++
  }

  for (let i = 0; i < 6; i++) lamp(B, WX + 6.8, -45 + i * 32, globes)
}
