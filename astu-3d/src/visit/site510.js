// Block 510 / LAB 5 / School of Electrical Engineering cluster (academic core).
// Layout calibrated to photos/buildings/001/ref3.png (Google Maps) and photos/buildings/001 + 002:
//  - Main pair (Electrical Eng.): two 4-storey bracket-gallery slabs facing each other across a
//    planted walkway: North = Block 509 (stair at x ≈ +6.0), South = Block 508 (stair at x ≈ -2.0).
//    West ends: ashlar stone walls with stacked D-balconies + N-S paved cross-path.
//    East ends: round balconies, twin Canary palms on North (B 509) side, dead bare tree on
//    South (B 508) east corner, and outdoor café under raised tent canopies.
//  - Block 510 / LAB 5: 3-storey U-block across the west dirt yard (open to the east, stepped
//    balconies, east corner louver boxes, notched gable crowns, and open breezeway T-stair).
// Site frame: x along the blocks (ENE), z across (SSE).
import * as THREE from 'three'
import { Builder, box, prism, rectPts, hexa, quad } from './builder.js'
import { galleryBlock } from './block.js'
import { tree, palm, conifer, shrub, lamp, noticeBoard, planter, tent, cafeTable, fence, cypress, fanPalm, utilityPoleGantry, parkBench, rng } from './nature.js'

export const SITE_ROT = (15 * Math.PI) / 180 // blocks run ~15° north of east

export function buildSite() {
  const B = new Builder()
  const globes = []
  const places = []
  const keepOut = []
  const ko = (x0, z0, x1, z1) => keepOut.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)])

  B.add('dirt', box(-1600, -0.2, -1600, 1600, 0, 1600), { collide: true })

  B.frame(0, 0, 0, SITE_ROT, () => {
    // ---------------------------------------------------------------- roads & paths
    for (const [x0, x1] of [[-170, 84], [99, 170]]) {
      B.add('road', prism(rectPts(x0, -38, x1, -31), 0, 0.08), { collide: true }); ko(x0, -39, x1, -30)
      B.add('road', prism(rectPts(x0, 33, x1, 40), 0, 0.08), { collide: true }); ko(x0, 32, x1, 41)
    }
    buildCentralAvenue(B, ko, places)

    // ================================================== MAIN PAIR · School of Electrical Eng.
    const L = 44, D = 8.5, G = 2.6, W = 6 // W = half-gap between gallery edges
    // North block (Block 509): front stair at local x = 28 (world x = +6.0), B 509 plaque on Floor 1 east curve
    B.frame(-L / 2, 0, -W - G, 0, () => galleryBlock(B, {
      len: L, D, G, start: 'round', end: 'round', stone: ['start'], gaps: [0.3, 0.72],
      front: [{ x: 28, sign: 'B 509', signFloor: 1, signSide: 1, sinks: false, hasRack: true }],
    }))
    // South block (Block 508): front stair at local x = 24 (world x = -2.0), B 508 plaque on Floor 2 east curve, sinks east of stair
    B.frame(L / 2, 0, W + G, Math.PI, () => galleryBlock(B, {
      len: L, D, G, start: 'round', end: 'round', stone: ['end'], gaps: [0.28, 0.72],
      cornerSign: { x: L - 0.35, key: 'cornerSign508' },
      front: [{ x: 24, sign: 'B 508', signFloor: 2, signSide: -1, sinks: true }],
    }))
    ko(-L / 2 - 3, -W - G - D - 2, L / 2 + 3, W + G + D + 2)
    places.push({ name: 'School of Electrical Engineering · Block 509 (north block)', x: 0, z: -W - G - D / 2, r: 30 })
    places.push({ name: 'School of Electrical Engineering · Block 508 (south block)', x: 0, z: W + G + D / 2, r: 30 })
    places.push({ name: 'Electrical Eng. walkway', x: 0, z: 0, r: 24 })

    // Walkway paving + North-South paved cross-path west of stone ends (photos 145649, 145653, ref3.png)
    B.add('paving', prism(rectPts(-26.5, -W, 26, W), 0, 0.05), { collide: true })
    B.add('paving', prism(rectPts(-26.5, -31, -23.0, 33), 0, 0.045), { collide: true }); ko(-27.5, -31, -22, 33)

    // Raised planter beds cleanly avoiding Block 509 stair (world x = +6) and Block 508 stair + sink plaza (world x = -2 .. +5.5)
    const side = {
      [-1]: {
        beds: [[-21.2, -9.8], [-7.5, 2.8], [9.8, 17.8]],
        palms: [-20.0, -5.0, 0.5, 12.2, 15.6],
        trees: [[-2.0, 'round'], [14.0, 'tulip']],
      },
      [1]: {
        beds: [[-20.8, -5.2], [7.8, 17.8]],
        palms: [-18.8, -12.8, 12.2],
        trees: [[-16.2, 'tulip'], [-9.0, 'round'], [8.6, 'round'], [15.2, 'tulip']],
      },
    }
    for (const s of [-1, 1]) {
      const cfg = side[s], zz = s * 3.3
      for (const [x0, x1] of cfg.beds) planter(B, x0, s * 1.9, x1, s * 4.7, 0.32)
      cfg.palms.forEach((x, i) => palm(B, x, zz + (i % 2 ? 0.45 : -0.35) * s, { h: 0.45 + (i % 3) * 0.35, fronds: 13, flen: 1.35, trunkR: 0.11, seed: 30 + i + s * 10 }))
      cfg.trees.forEach(([x, kind], i) => tree(B, x, zz, { h: kind === 'tulip' ? 6.5 : 5.2, crown: 1.75, kind, seed: 70 + i + s * 5 }))
    }

    // Notice boards + tall West Canary palm in North-West planter bed (photos 113734, 145636)
    noticeBoard(B, -19.8, -3.2, 0.12)
    noticeBoard(B, -17.9, -3.4, -0.05)
    noticeBoard(B, -15.9, -3.2, 0.18)
    palm(B, -13.6, -3.5, { h: 3.5, seed: 41, flen: 3.6, fronds: 30 })

    // Walkway globe lamp posts (photos 113734, 145427, 145543)
    lamp(B, -24.5, -2.5, globes); lamp(B, -24.5, 2.8, globes)
    lamp(B, -17.0, -1.9, globes)
    lamp(B, -4.6, 1.7, globes)
    lamp(B, 3.4, -1.7, globes)
    lamp(B, 11.5, 1.8, globes)

    // Twin Canary palms on NORTH (Block 509) east side + young stump palm (photos 145520, 145547)
    palm(B, 22.8, -3.6, { h: 3.5, seed: 43, flen: 3.8, fronds: 34 })
    palm(B, 24.4, -4.2, { h: 2.9, seed: 44, flen: 3.4, fronds: 28 })
    palm(B, 21.4, -3.8, { h: 0.45, seed: 45, flen: 1.0, fronds: 10, trunkR: 0.22 })

    // Dead bare tree stump + slender sapling right beside SOUTH (Block 508) east round corner (photos 145533, 145536)
    tree(B, 23.2, 6.2, { h: 5.2, crown: 2.2, kind: 'bare', seed: 9 })
    tree(B, 21.4, 4.7, { h: 3.5, crown: 0.85, kind: 'round', seed: 14 })
    tree(B, 24.5, -12.5, { h: 7, crown: 3.2, kind: 'jacaranda', seed: 12 })

    // ------------------------------------------------ outdoor café east of the stairs (photos 145520-145535)
    B.add('paving', prism(rectPts(26, -2.2, 83.8, 2.2), 0, 0.11), { collide: true }); ko(26, -3, 84, 3)
    B.add('curb', box(26, 0, -2.28, 82.0, 0.18, -2.14))
    B.add('curb', box(26, 0, 2.14, 82.0, 0.18, 2.28))
    B.add('paving', prism(rectPts(30, 3.5, 48, 15), 0, 0.35), { collide: true }) // raised terrace
    B.add('stairs', box(30, 0, 2.6, 48, 0.175, 3.5))
    B.collider(prism(rectPts(30, 2.4, 48, 3.5), 0, 0.2))
    ko(29, 2, 50, 17)
    B.frame(0, 0.35, 0, 0, () => {
      ;[[33.5, 7], [39, 7], [44.5, 7], [36, 12.2], [42, 12.2]].forEach(([x, z], i) => {
        tent(B, x, z, 4.2)
        cafeTable(B, x, z, i + 1)
      })
    })
    B.add('kiosk', box(44, 0.35, 12.5, 48, 2.9, 15), { collide: true })
    B.add('roof', box(43.6, 2.9, 12.1, 48.4, 3.05, 15.4))
    places.push({ name: 'Café (tent canopies)', x: 39, z: 9, r: 10 })
    fence(B, [[23.5, 2.5], [29.5, 2.5]])
    fence(B, [[26, -2.5], [60, -2.5]])
    fence(B, [[48.5, 2.5], [60, 2.5]])

    // ================================================== BLOCK 510 / LAB 5 · U-block (photos 113618, 145622-145633)
    const UL = 32, UD = 7, UG = 2.4, UW = 4.5, UX = -67, UF = 3 // east gables end at x = -35 (~8.5 m west of N-S path)
    const uz = UW + UG + UD // outer face of the wings (13.9 m)
    const blockH = 0.45 + UF * 3.4 + 0.45 // 11.10 m

    // North wing (Block 510 · Python Lab)
    B.frame(UX, 0, -UW - UG, 0, () => galleryBlock(B, {
      len: UL, D: UD, G: UG, F: UF, style: 'column', start: 'open', end: 'plain',
      gable: [false, true], trim: [UG, 0], gaps: [0.45], posters: false,
      steppedBays: [2, 3, 5, 6], wingEnd: 'end', downpipes: true, notchedGable: true, tallWindows: true,
    }))
    // South wing (LAB 5)
    B.frame(UX + UL, 0, UW + UG, Math.PI, () => galleryBlock(B, {
      len: UL, D: UD, G: UG, F: UF, style: 'column', start: 'plain', end: 'open',
      gable: [true, false], trim: [0, UG], gaps: [0.55], posters: false,
      steppedBays: [2, 3, 5, 6], wingEnd: 'start', downpipes: true, notchedGable: true, tallWindows: true,
    }))

    // West cross-wing: solid 3-storey north & south corner wings + OPEN CENTRAL BREEZEWAY STAIRWELL (crop_510_stair.jpg)
    for (const s of [-1, 1]) {
      const z0 = s < 0 ? -uz : 2.6, z1 = s < 0 ? -2.6 : uz
      B.add('render', box(UX - UD, 0, z0, UX, blockH, z1), { collide: true })
      B.add('wall', box(UX, 0.45, s < 0 ? -UW - UG : 2.6, UX + 0.02, blockH - 0.55, s < 0 ? -2.6 : UW + UG))
      B.add('dado', box(UX + 0.02, 0.45, s < 0 ? -UW - UG : 2.6, UX + 0.045, 1.5, s < 0 ? -2.6 : UW + UG))
      B.add('dado', box(UX - UD - 0.03, 0.3, z0, UX - UD, 1.3, z1))
      // Corner columns & Floor 1 / Floor 2 rear cross-gallery slabs
      for (let k = 1; k < UF; k++) {
        const y = 0.45 + k * 3.4
        B.add('concrete', box(UX, y - 0.25, z0, UX + UG, y, z1), { collide: true })
        B.add('corridorTile', box(UX, y - 0.02, z0, UX + UG - 0.16, y, z1))
        B.add('trim', box(UX, y - 0.27, z0, UX + UG - 0.16, y - 0.25, z1))
      }
      B.add('render', box(UX + UG - 0.4, 0, s * 2.6 - 0.2, UX + UG, blockH, s * 2.6 + 0.2), { collide: true })
    }
    // Continuous flat roof canopy over the entire west cross-wing + central breezeway
    B.add('concrete', box(UX - UD - 0.2, blockH - 0.3, -uz - 0.2, UX + UG + 0.1, blockH, uz + 0.2), { collide: true })
    B.add('trim', box(UX - UD - 0.2, blockH - 0.35, -2.6, UX + UG + 0.1, blockH - 0.3, 2.6))
    B.add('roof', box(UX - UD - 0.4, blockH, -uz - 0.4, UX + UG + 0.3, blockH + 0.15, uz + 0.4))
    B.add('fixture', box(UX + 0.7, blockH - 0.4, -0.6, UX + 0.9, blockH - 0.35, 0.6))
    B.add('fixtureSlot', box(UX + 0.75, blockH - 0.405, -0.52, UX + 0.85, blockH - 0.4, 0.52))

    // Courtyard central paving, side drainage gutters, ramps & approach paving (photos 145622, 113618)
    B.add('paving', prism(rectPts(UX + 2.6, -UW + 0.35, -26.5, UW - 0.35), 0, 0.05), { collide: true })
    B.add('curb', box(UX + 2.6, 0, -UW - 0.35, UX + UL + 1.5, 0.02, -UW + 0.35))
    B.add('curb', box(UX + 2.6, 0, UW - 0.35, UX + UL + 1.5, 0.02, UW + 0.35))
    B.add('corridorTile', box(UX + 2.6, 0.02, -UW - UG, UX + UL, 0.08, -UW - 0.35), { collide: true })
    B.add('corridorTile', box(UX + 2.6, 0.02, UW + 0.35, UX + UL, 0.08, UW + UG), { collide: true })
    // Access bridges + diagonal courtyard gutter ramps near west stair (photo 145622)
    for (const bx of [UX + 12, UX + 22]) {
      B.add('curb', box(bx - 0.8, 0.05, -UW - 0.4, bx + 0.8, 0.08, -UW + 0.4), { collide: true })
      B.add('curb', box(bx - 0.8, 0.05, UW - 0.4, bx + 0.8, 0.08, UW + 0.4), { collide: true })
    }
    for (const s of [-1, 1]) {
      // Sloped concrete ramps bridging the gutter onto north & south ground walkways (crop_510_stair.jpg)
      B.add('concrete', hexa(
        [[UX + 3.4, 0.0, s * 3.4], [UX + 5.6, 0.0, s * 3.4], [UX + 5.6, 0.0, s * (UW + 0.4)], [UX + 3.4, 0.0, s * (UW + 0.4)]],
        [[UX + 3.4, 0.05, s * 3.4], [UX + 5.6, 0.05, s * 3.4], [UX + 5.6, 0.45, s * (UW + 0.4)], [UX + 3.4, 0.45, s * (UW + 0.4)]]
      ), { collide: true })
    }

    // Central open breezeway T-staircase + horizontal rail balconies (crop_510_stair.jpg)
    {
      // Ground platform & wide courtyard steps
      B.add('concrete', box(UX - 3.0, 0, -UW - UG, UX + 2.6, 0.45, UW + UG), { collide: true })
      B.add('corridorTile', box(UX - 2.6, 0.43, -UW - UG, UX + 2.55, 0.45, UW + UG))
      for (let i = 0; i < 4; i++) {
        const sx = UX + 2.6 + i * 0.30, sy = 0.45 * ((4 - i) / 4)
        B.add('stairs', box(sx, 0, -2.55, sx + 0.30, sy, 2.55))
        // Side corridor steps
        B.add('stairs', box(sx, 0, -UW + 0.3, sx + 0.30, sy, -2.8))
        B.add('stairs', box(sx, 0, 2.8, sx + 0.30, sy, UW - 0.3))
      }
      B.collider(hexa(
        [[UX + 3.9, 0, -2.6], [UX + 3.9, 0, 2.6], [UX + 2.55, 0, 2.6], [UX + 2.55, 0, -2.6]],
        [[UX + 3.9, 0.04, -2.6], [UX + 3.9, 0.04, 2.6], [UX + 2.55, 0.45, 2.6], [UX + 2.55, 0.45, -2.6]]
      ))
      for (const s of [-1, 1]) {
        B.add('parapet', box(UX + 2.55, 0, s * 2.55 - 0.15, UX + 3.55, 0.95, s * 2.55 + 0.15), { collide: true })
      }

      const xMid0 = UX - 3.4, xMid1 = UX - 1.2, xBridge0 = UX + 1.1, xFront = UX + 2.4
      for (let k = 0; k < UF - 1; k++) {
        const y0 = 0.45 + k * 3.4, ym = y0 + 1.7, y1 = 0.45 + (k + 1) * 3.4
        const f1X0 = k === 0 ? UX + 2.45 : xBridge0
        // Mid-landing (open back with parapet showing trees/sky behind)
        B.add('concrete', box(xMid0, ym - 0.25, -2.35, xMid1, ym, 2.35), { collide: true })
        B.add('corridorTile', box(xMid0 + 0.16, ym - 0.02, -2.3, xMid1 - 0.02, ym, 2.3))
        B.add('parapet', box(xMid0, ym - 0.3, -2.35, xMid0 + 0.16, ym + 1.0, 2.35), { collide: true })

        // Flight 1 (central-north lane z in [-1.5, +0.2]): climbs WEST from f1X0 to xMid1
        const nSt = 10, run1 = (f1X0 - xMid1) / nSt, rse = 1.7 / nSt
        for (let i = 0; i < nSt; i++) {
          const sx = f1X0 - run1 * (i + 1)
          B.add('stairs', box(sx, y0 + rse * i - 0.02, -1.5, sx + run1, y0 + rse * (i + 1), 0.2))
        }
        B.add('concrete', hexa(
          [[f1X0, y0 - 0.22, -1.5], [xMid1, ym - 0.22, -1.5], [xMid1, ym - 0.22, 0.2], [f1X0, y0 - 0.22, 0.2]],
          [[f1X0, y0 - 0.02, -1.5], [xMid1, ym - 0.02, -1.5], [xMid1, ym - 0.02, 0.2], [f1X0, y0 - 0.02, 0.2]]
        ), { collide: true })
        B.collider(hexa(
          [[f1X0, y0 - 0.22, -1.5], [xMid1, ym - 0.22, -1.5], [xMid1, ym - 0.22, 0.2], [f1X0, y0 - 0.22, 0.2]],
          [[f1X0, y0, -1.5], [xMid1, ym, -1.5], [xMid1, ym, 0.2], [f1X0, y0, 0.2]]
        ))

        // Flight 2 (south lane z in [0.4, 2.0]): climbs EAST from xMid1 to xBridge0 (flush with cross-bridge edge!)
        const run2 = (xBridge0 - xMid1) / nSt
        for (let i = 0; i < nSt; i++) {
          const sx = xMid1 + run2 * i
          B.add('stairs', box(sx, ym + rse * i - 0.02, 0.4, sx + run2, ym + rse * (i + 1), 2.0))
        }
        B.add('concrete', hexa(
          [[xMid1, ym - 0.22, 0.4], [xBridge0, y1 - 0.22, 0.4], [xBridge0, y1 - 0.22, 2.0], [xMid1, ym - 0.22, 2.0]],
          [[xMid1, ym - 0.02, 0.4], [xBridge0, y1 - 0.02, 0.4], [xBridge0, y1 - 0.02, 2.0], [xMid1, ym - 0.02, 2.0]]
        ), { collide: true })
        B.collider(hexa(
          [[xMid1, ym - 0.22, 0.4], [xBridge0, y1 - 0.22, 0.4], [xBridge0, y1 - 0.22, 2.0], [xMid1, ym - 0.22, 2.0]],
          [[xMid1, ym, 0.4], [xBridge0, y1, 0.4], [xBridge0, y1, 2.0], [xMid1, ym, 2.0]]
        ))
        // Divider rail
        B.add('parapet', box(xMid1, y0, 0.22, xBridge0, ym + 0.85, 0.38), { collide: true })

        // Cross-bridge deck at y1 (xBridge0..xFront connects north & south galleries across the open stairwell)
        B.add('concrete', box(xBridge0, y1 - 0.25, -2.6, xFront, y1, 2.6), { collide: true })
        B.add('corridorTile', box(xBridge0, y1 - 0.02, -2.6, xFront - 0.16, y1, 2.6))
        B.add('trim', box(xBridge0, y1 - 0.27, -2.6, xFront - 0.16, y1 - 0.25, 2.6))
        // Central solid balcony parapet + 3 horizontal white rail bars on each side (crop_510_stair.jpg)
        B.add('parapet', box(xFront - 0.18, y1 - 0.3, -1.55, xFront, y1 + 1.0, 1.55), { collide: true })
        for (const s of [-1, 1]) {
          for (let r = 0; r < 3; r++) {
            const ry = y1 + 0.26 + r * 0.26
            B.add('trim', box(xFront - 0.14, ry - 0.035, s < 0 ? -2.6 : 1.55, xFront - 0.04, ry + 0.035, s < 0 ? -1.55 : 2.6))
          }
        }
        if (k === 0) {
          // Blue 'B 510' enamel plaque centered on Floor 1 cross-bridge (crop_510_stair.jpg)
          B.frame(xFront + 0.03, y1 + 0.45, 0, Math.PI / 2, () => B.add('towerSign510', quad(0.56, 0.38)))
        }
      }
    }

    lamp(B, UX + 3.6, -1.1, globes)
    lamp(B, UX + UL - 2.0, UW - 1.2, globes)
    // Planter bed, trees & manhole at the east mouth of Block 510 court (clear of north/south wings, photos 113618, 145622, 145624, 145632, 145655)
    tree(B, UX + UL + 3.2, -UW + 0.4, { h: 7.0, crown: 2.6, kind: 'round', seed: 81 })
    conifer(B, UX + UL + 5.2, -UW - 1.5, { h: 5.5, seed: 82 })
    planter(B, UX + UL + 0.8, UW - 0.6, UX + UL + 6.4, UW + 3.2, 0.25)
    palm(B, UX + UL + 2.2, UW + 1.1, { h: 0.7, flen: 1.4, fronds: 14, trunkR: 0.14, seed: 85 })
    conifer(B, UX + UL + 3.8, UW + 0.2, { h: 4.8, seed: 84 })
    tree(B, UX + UL + 4.8, UW + 2.2, { h: 7.4, crown: 2.7, kind: 'tulip', seed: 86 })
    tree(B, UX + UL + 6.2, UW - 1.0, { h: 7.8, crown: 3.0, kind: 'tulip', seed: 87 })
    B.add('concrete', box(UX + UL + 1.5, 0, -UW - 3.6, UX + UL + 2.8, 0.08, -UW - 2.3)) // manhole cover outside north wing (145632)

    ko(UX - UD - 3, -uz - 3, UX + UL + 6, uz + 3)
    places.push({ name: 'Block 510 · Python Lab (north wing)', x: UX + UL / 2, z: -UW - UG - UD / 2, r: 18 })
    places.push({ name: 'LAB 5 (south wing)', x: UX + UL / 2, z: UW + UG + UD / 2, r: 18 })
    places.push({ name: 'Block 510 court', x: UX + UL / 2, z: 0, r: 16 })

    // Dirt yard between Block 510 and the stone ends: dense shrubs & giant umbrella acacias (photos 145633-145638)
    shrub(B, -28, -11.5, { s: 4.0, seed: 91 })
    shrub(B, -33, -15.5, { s: 3.6, seed: 92 })
    shrub(B, -32, 13.5, { s: 3.8, seed: 93 })
    tree(B, -32, -19.5, { h: 8.5, crown: 5.8, kind: 'umbrella', seed: 95 })
    tree(B, -34, 18.0, { h: 9.0, crown: 6.0, kind: 'umbrella', seed: 94 })
    ko(-38, -6, -24, 6) // keep the yard entrance clear

    // Green-roofed masonry building visible north-west across the dirt yard (photos 145633-145636)
    B.add('render', box(-56, 0, -39, -40, 4.2, -31), { collide: true })
    B.add('roofGreen', box(-56.6, 4.2, -39.5, -39.4, 4.45, -30.5))
    ko(-58, -41, -38, -29)

    // --------------------------------------------- context buildings (simpler)
    const ctx = [
      [-25, -60, 40, 0, 3], [25, -62, 30, 0, 2], [-90, -55, 34, 0, 3],
      [-10, 55, 30, Math.PI, 2], [32, 55, 30, Math.PI, 2], [-62, 57, 36, Math.PI, 3],
      [132, -25, 30, -Math.PI / 2, 3], [132, 30, 30, -Math.PI / 2, 2],
    ]
    ctx.forEach(([x, z, len, ry, F], i) => {
      B.frame(x, 0, z, ry, () => galleryBlock(B, { len, D: 8, G: 2.4, F, start: i % 2 ? 'round' : 'plain', end: i % 3 ? 'stair' : 'round', stone: i % 3 === 0 ? ['start'] : [] }))
      const c = Math.cos(ry), s = Math.sin(ry)
      const pts = [[-3, -9], [len + 3, -9], [len + 3, 4], [-3, 4]].map(([a, b]) => [x + a * c + b * s, z - a * s + b * c])
      ko(Math.min(...pts.map((p) => p[0])) - 1, Math.min(...pts.map((p) => p[1])) - 1, Math.max(...pts.map((p) => p[0])) + 1, Math.max(...pts.map((p) => p[1])) + 1)
    })

    // ------------------------------------------------------------- scattered trees
    const r = rng(2024)
    let placed = 0
    for (let tries = 0; placed < 260 && tries < 8000; tries++) {
      const x = -160 + r() * 320, z = -115 + r() * 230
      if (keepOut.some(([a, b, c, d]) => x > a - 1 && x < c + 1 && z > b - 1 && z < d + 1)) continue
      const roll = r()
      const kind = roll < 0.3 ? 'umbrella' : roll < 0.42 ? 'jacaranda' : roll < 0.5 ? 'tulip' : 'round'
      if (roll > 0.94) palm(B, x, z, { h: 3 + r() * 3, seed: placed })
      else if (roll > 0.88) conifer(B, x, z, { h: 5 + r() * 4, seed: placed })
      else tree(B, x, z, { h: 6 + r() * 6, crown: 2.5 + r() * 3, kind, seed: placed + 100 })
      placed++
    }
  })

  return { builder: B, globes, places }
}

// west entrance of the walkway looking east (like photos 113734, 145640)
export const START = { x: -29, z: -0.4, yaw: -Math.PI / 2 }

export function toWorld(x, z) {
  const c = Math.cos(SITE_ROT), s = Math.sin(SITE_ROT)
  return new THREE.Vector3(x * c + z * s, 0, -x * s + z * c)
}

// Divided four-lane Central Avenue east of the academic core (photos/street/140903-140925 & ref.jpg)
function buildCentralAvenue(B, ko, places) {
  const zMin = -170, zMax = 170
  ko(68, zMin, 128, zMax)

  // Twin two-lane asphalt carriageways (west 84..90.5, east 92.5..99.0)
  for (const [ax0, ax1] of [[84.0, 90.5], [92.5, 99.0]]) {
    B.add('asphalt', box(ax0, 0, zMin, ax1, 0.10, zMax), { collide: true })
    for (const lx of [ax0 + 0.18, ax1 - 0.30]) B.add('stripeYellow', box(lx, 0.095, -120, lx + 0.12, 0.108, 120))
    const cx = (ax0 + ax1) / 2
    for (let z = -112; z < 112; z += 8.0) B.add('stripeWhite', box(cx - 0.055, 0.095, z, cx + 0.055, 0.108, z + 3.2))
  }

  // Pedestrian zebra crosswalks across both carriageways
  for (const zc of [-24.5, 45.0]) {
    for (const [x0, x1] of [[84.5, 90.1], [92.9, 98.5]]) {
      for (let x = x0; x < x1; x += 0.92) B.add('stripeWhite', box(x, 0.095, zc, x + 0.44, 0.110, zc + 3.0))
    }
  }

  // Raised center grass median with dwarf fan palms (open across North & South Road junctions)
  for (const [mz0, mz1] of [[zMin, -40.5], [-28.5, 30.5], [42.5, zMax]]) {
    B.add('curb', box(90.5, 0, mz0, 90.66, 0.22, mz1), { collide: true })
    B.add('curb', box(92.34, 0, mz0, 92.5, 0.22, mz1), { collide: true })
    B.add('grass', box(90.66, 0, mz0, 92.34, 0.16, mz1), { collide: true })
    for (let z = Math.max(-72, mz0 + 3.5); z <= Math.min(72, mz1 - 3.5); z += 8.6) {
      fanPalm(B, 91.5, z, { s: 1.25 + ((Math.abs(Math.round(z)) % 3) * 0.14), seed: Math.round(z + 200) })
    }
  }

  // East curb: precast concrete storm-drain slabs, grass verge, cypress colonnade, HV pole gantries, sidewalk & shaded park
  for (const [dz0, dz1] of [[-130, -39.5], [-29.5, 31.5], [41.5, 130]]) {
    B.add('stormDrain', box(99.0, 0, dz0, 100.3, 0.108, dz1), { collide: true })
    B.add('curb', box(100.3, 0, dz0, 100.5, 0.22, dz1), { collide: true })
    B.add('grass', box(100.5, 0, dz0, 102.0, 0.14, dz1), { collide: true })
    B.add('cobbleWalk', box(102.0, 0, dz0, 104.4, 0.15, dz1), { collide: true })
    B.add('grass', box(104.4, 0, dz0, 125.0, 0.09, dz1), { collide: true })
  }
  const cypressZ = [-60, -53, -46, -26, -19.5, -13.5, -6.2, 1.5, 8.0, 14.5, 21.0, 27.5, 45.5, 52.5, 59.5]
  cypressZ.forEach((z, i) => {
    const isYoung = Math.abs(z + 6.2) < 0.2
    cypress(B, 101.2, z, { h: isYoung ? 4.3 : 5.2 + (i % 3) * 0.45, r: isYoung ? 0.34 : 0.40, seed: 300 + i })
  })
  utilityPoleGantry(B, 101.2, -10.5, { ry: 0, cabinet: true, stay: true })
  utilityPoleGantry(B, 101.2, -1.8, { ry: 0, cabinet: true })
  for (const ox of [-0.55, 0.0, 0.55]) {
    B.add('metal', box(101.2 + ox - 0.015, 8.38, -26.0, 101.2 + ox + 0.015, 8.41, -1.5))
  }
  parkBench(B, 105.0, -16.5, Math.PI / 2)
  parkBench(B, 105.0, 9.0, Math.PI / 2)
  ;[
    [108.5, -21, 11.5, 4.8, 'round', 401], [112.0, -7.5, 12.2, 5.2, 'round', 402],
    [107.8, 3.5, 10.5, 4.4, 'tulip', 403], [114.5, 16.0, 11.0, 4.8, 'umbrella', 404],
    [119.5, -14.0, 9.8, 4.5, 'jacaranda', 405], [120.5, 8.0, 10.2, 4.6, 'round', 406],
    [115.5, -26.0, 10.8, 4.5, 'round', 407], [122.0, -3.0, 11.5, 4.8, 'tulip', 408],
    [109.5, 22.0, 9.6, 4.2, 'round', 409], [123.0, 21.0, 10.5, 4.6, 'jacaranda', 410],
  ].forEach(([x, z, h, crown, kind, seed]) => tree(B, x, z, { h, crown, kind, seed }))

  // West curb: cobblestone sidewalk, stone-and-metal gable pavilion, service stone block, & Postgraduate Library wing
  for (const [wz0, wz1] of [[-130, -39.5], [-29.5, -2.5], [2.5, 31.5], [41.5, 130]]) {
    B.add('cobbleWalk', box(81.2, 0, wz0, 83.8, 0.13, wz1), { collide: true })
    B.add('curb', box(83.8, 0, wz0, 84.0, 0.21, wz1), { collide: true })
  }
  // Grey-metal & ashlar-stone gable pavilion facing Central Ave (photos 140905-140908)
  B.add('render', box(72.6, 0, -28.4, 80.6, 3.1, -13.6), { collide: true })
  B.add('stone', box(72.5, 0, -14.2, 80.7, 3.15, -13.5))
  B.add('stone', box(79.4, 0, -22.2, 80.7, 3.15, -13.6))
  B.add('window', box(80.62, 1.35, -27.4, 80.72, 2.35, -22.5))
  B.add('roof', hexa([[72.1, 3.05, -28.8], [76.6, 4.10, -28.8], [76.6, 4.10, -13.2], [72.1, 3.05, -13.2]],
    [[72.1, 3.15, -28.8], [76.6, 4.20, -28.8], [76.6, 4.20, -13.2], [72.1, 3.15, -13.2]]))
  B.add('roof', hexa([[76.6, 4.10, -28.8], [81.1, 3.05, -28.8], [81.1, 3.05, -13.2], [76.6, 4.10, -13.2]],
    [[76.6, 4.20, -28.8], [81.1, 3.15, -28.8], [81.1, 3.15, -13.2], [76.6, 4.20, -13.2]]))
  B.add('roofGreen', box(80.65, 2.85, -28.2, 82.1, 2.94, -13.8))
  for (let z = -27.2; z <= -14.8; z += 3.1) {
    B.add('post', box(81.82, 2.48, z - 0.04, 81.90, 2.88, z + 0.04))
    cypress(B, 81.4, z, { h: 3.4, r: 0.26, seed: Math.round(z + 500) })
  }
  // Secondary flat-roofed stone service building + tall background canopy trees (photos 140905-140908)
  B.add('stone', box(73.4, 0, 4.8, 80.4, 3.0, 13.8), { collide: true })
  B.add('parapet', box(73.25, 2.85, 4.65, 80.55, 3.25, 13.95))
  tree(B, 77.2, -9.2, { h: 13.0, crown: 4.0, kind: 'round', seed: 411 })
  tree(B, 70.5, -22.0, { h: 13.5, crown: 5.0, kind: 'round', seed: 412 })
  tree(B, 75.0, -3.5, { h: 9.2, crown: 3.8, kind: 'round', seed: 413 })
  // Modern 2-storey cream & stone Postgraduate Library wing further north on west side
  B.add('render', box(70.0, 0, -58.0, 80.4, 7.2, -41.5), { collide: true })
  B.add('stone', box(78.4, 0, -47.2, 80.7, 7.45, -41.3))
  B.add('parapet', box(69.8, 7.1, -58.2, 80.7, 7.55, -41.3))
  B.add('window', box(80.42, 1.4, -56.5, 80.52, 2.9, -47.8))
  B.add('window', box(80.42, 4.4, -56.5, 80.52, 6.0, -47.8))

  places.push({ name: 'Central Avenue', x: 92, z: 0, r: 28 })
  places.push({ name: 'Central Avenue Park', x: 109, z: -6, r: 16 })
}
