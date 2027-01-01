// Rehace 5 dibujos de Charmeleon a partir de los de la PR, sin tocar los demás.
// Desde la raíz del repositorio:  node charmeleon-morro.mjs
// Los números son píxeles del dibujo de 600 × 600.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const COMMIT = '868a865' // siempre desde estos dibujos, para no aplicarlo dos veces
const FOLDER = 'src/assets/creatures'
const c = (n) => 'data:image/webp;base64,' + execFileSync('git', ['show', `${COMMIT}:${FOLDER}/charmeleon-${n}.webp`], { maxBuffer: 1e8 }).toString('base64')
const b = await chromium.launch(), p = await b.newPage()

// 1. Morro. El labio de arriba sube hasta el de la postura normal (tabla D); la boca y el
//    contorno (borde) son los de face-happy. Sale la cara contenta y la de morder.
const [boca, feliz, info] = await p.evaluate(async ([u, base]) => { const carga = async (q) => { const i = new Image(); i.src = q; await i.decode(); return i }, im = await carga(u), ib = await carga(base)
  const nuevo = () => Object.assign(document.createElement('canvas'), { width: 1200, height: 1200 }).getContext('2d')
  const src = nuevo(); src.imageSmoothingQuality = 'high'; src.drawImage(im, 0, 0, 1200, 1200)
  const D = [[184, 0], [188, 3], [192, 3.6], [196, 3.2], [200, 3], [204, 3], [208, 2.8], [212, 2.2], [216, 2], [224, 2], [232, 1.5], [240, .6], [247, 0]], del = (X) => { if (X <= 184 || X >= 247) return 0; for (let i = 1; i < D.length; i++) if (X <= D[i][0]) { const [a, p0] = D[i - 1], [b, q0] = D[i]; return p0 + (q0 - p0) * (X - a) / (b - a) } return 0 }
  const sd = src.getImageData(0, 0, 1200, 1200), od = new ImageData(new Uint8ClampedArray(sd.data), 1200, 1200)
  for (let X = 368; X < 494; X++) { const d = del(X / 2) * 2; if (!d) continue; for (let Y = 380; Y < 476; Y++) { const y = Y / 2, w = y < 200 ? (y - 190) / 10 : y < 222 ? 1 : (238 - y) / 16, q = Y - d * w, y0 = Math.floor(q), f = q - y0, i = (Y * 1200 + X) * 4, a = (y0 * 1200 + X) * 4; for (let c = 0; c < 4; c++) od.data[i + c] = sd.data[a + c] * (1 - f) + sd.data[a + 4800 + c] * f } }
  const W = nuevo(); W.putImageData(od, 0, 0)
  const recorta = (ms) => { const m = nuevo(); m.scale(2, 2); ms(m); m.setTransform(1, 0, 0, 1, 0, 0); m.filter = 'none'; m.globalCompositeOperation = 'source-in'; m.drawImage(W.canvas, 0, 0); return m }
  const pinta = (m, q) => { m.beginPath(); q.forEach((a) => m.lineTo(...a)); m.fill() }
  const izq = [[177.4, 231.2], [178.6, 228.8], [180, 227.8], [184, 225.8], [188, 224.2], [192, 222.2], [196, 219.8], [200, 218.2], [204, 216.4], [209, 214], [221, 214], [221, 251.7], [207, 251.7], [185, 241]]
  const borde = [[130, 193], [151.5, 193], [152.5, 199], [154.5, 205], [158.5, 211.5], [164, 217.5], [169.5, 221.5], [174, 224], [178, 225.8], [181, 228.2], [184, 232], [190, 243], [179, 240], [152, 223], [141, 208]]
  const B = recorta((m) => { pinta(m, izq); m.filter = 'blur(2px)'; pinta(m, [[208, 205], [232, 200], [250, 188], [262, 181], [320, 181], [320, 262], [261, 261], [222, 251], [208, 251]]); m.filter = 'blur(1.2px)'; pinta(m, borde) })
  const F = recorta((m) => { const g = m.createLinearGradient(0, 178, 0, 184); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); m.fillStyle = g; m.fillRect(0, 0, 600, 600); m.fillStyle = '#000'; pinta(m, izq); m.filter = 'blur(2px)'; pinta(m, [[208, 170], [400, 170], [400, 262], [261, 261], [222, 251], [208, 251]]); m.filter = 'blur(1.2px)'; pinta(m, borde) })
  // comprobacion pixel a pixel
  const px = (...l) => { const x = nuevo(); l.forEach((i) => x.drawImage(i, 0, 0, 1200, 1200)); return x.getImageData(0, 0, 1200, 1200).data }, dif = (a, b, x0, x1, y0, y1) => { let n = 0; for (let y = y0 * 2; y < y1 * 2; y++) for (let x = x0 * 2; x < x1 * 2; x++) { const i = (y * 1200 + x) * 4; if (Math.max(...[0, 1, 2, 3].map((c) => Math.abs(a[i + c] - b[i + c]))) > 24) n++ } return n }
  const no = px(ib), co = px(ib, im), nc = px(ib, F.canvas), nb = px(ib, B.canvas)
  return [B.canvas.toDataURL(), F.canvas.toDataURL(), { 'pico distinto de Normal': [dif(nb, no, 140, 200, 184, 214), dif(nc, no, 140, 200, 186, 214)], 'comisura distinta de Contento': [dif(nb, co, 248, 290, 196, 262), dif(nc, co, 248, 290, 170, 262)] }] }, [c('face-happy'), c('body-standing')])

// 2. Garras: se recortan del cuerpo comiendo, limpio y con barro, para pintarlas sobre la baya.
const corta = (u, pol, mas = []) => p.evaluate(async ([u, pol, mas]) => { const im = new Image(); im.src = u; await im.decode(); const S = 1200, m = Object.assign(document.createElement('canvas'), { width: S, height: S }), x = m.getContext('2d'); x.scale(2, 2)
  for (const q of pol) { x.beginPath(); q.forEach((a) => x.lineTo(...a)); x.closePath(); x.fill() } x.globalCompositeOperation = 'source-in'; x.drawImage(im, 0, 0, 600, 600); x.globalCompositeOperation = 'source-over'
  x.lineCap = x.lineJoin = 'round'; for (const [col, w, l] of mas) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); l.forEach((a) => x.lineTo(...a)); x.stroke() } return m.toDataURL() }, [u, pol, mas])
const cPol = [[[90, 285], [125, 294], [130, 292], [140, 289], [149, 290], [154, 292.5], [149, 300], [142, 311], [150.5, 315], [146, 321], [138, 327], [138, 334], [150.5, 338], [146, 345], [138, 351], [134, 353], [134, 370], [90, 370]],
  [[220, 293], [228, 292], [238, 294], [247, 299], [262, 302], [275, 313], [275, 385], [240, 365], [231, 357], [216, 350], [207, 342], [218, 339], [225, 338], [225, 332], [212, 323], [203, 317], [215, 311], [228, 310], [232, 310], [226, 300]]]
const wrist = [['#5a1a12', 2.4, [[134, 353], [135.5, 358], [133, 363]]]]
const junta = (us) => p.evaluate(async (us) => { const x = Object.assign(document.createElement('canvas'), { width: 1200, height: 1200 }).getContext('2d'); for (const u of us) { const i = new Image(); i.src = u; await i.decode(); x.drawImage(i, 0, 0, 1200, 1200) } return x.canvas.toDataURL() }, us)
const hands = await corta(c('body-eating'), cPol, wrist), handsDirty = await corta(await junta([c('body-eating'), c('mud-eating')]), cPol, wrist)

// 3. Triste: se tapa el punto transparente junto a la uña.
const tapa = (u, cara = false) => p.evaluate(async ([u, cara]) => { const i = new Image(); i.src = u; await i.decode(); const x = Object.assign(document.createElement('canvas'), { width: 600, height: 600 }).getContext('2d'); x.drawImage(i, 0, 0, 600, 600); const im = x.getImageData(0, 0, 600, 600), d = im.data, a = d.slice(), log = []
  for (let y = 2; y < 598; y++) for (let X = 2; X < 598; X++) { const q = (y * 600 + X) * 4, A = (m, n) => a[((y + n) * 600 + X + m) * 4 + 3]; if (a[q + 3] >= 255) continue; const v = Math.max(A(0, -1), A(0, -2)) > 252 && Math.max(A(0, 1), A(0, 2)) > 252, h = Math.max(A(-1, 0), A(-2, 0)) > 252 && Math.max(A(1, 0), A(2, 0)) > 252
    if (v && (h || (cara && X > 130 && X < 306 && ((y > 182 && y < 190) || (y > 258 && y < 266))))) { if (a[q + 3] < 250) log.push([X, y, a[q + 3]]); const c = [[0, -2], [0, 2], [-2, 0], [2, 0]].filter(([m, n]) => A(m, n) > 252).map(([m, n]) => ((y + n) * 600 + X + m) * 4); if (a[q + 3] < 128 && c.length) for (let j = 0; j < 3; j++) d[q + j] = Math.min(...c.map((k) => a[k + j])); d[q + 3] = 255 } }
  x.putImageData(im, 0, 0); if (!cara) { x.fillStyle = '#5a1a12'; x.strokeStyle = '#5a1a12'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.moveTo(373, 404); x.lineTo(375.2, 406.4); x.stroke() } return [x.canvas.toDataURL(), log] }, [u, cara])
const [worried] = await tapa(c('body-worried'))

for (const [name, url, quality] of [['face-happy', feliz, 0.92], ['face-eat-bite', boca, 0.92], ['hands-eating', hands, 0.92], ['hands-eating-dirty', handsDirty, 0.92], ['body-worried', worried, 0.88]]) {
  const webp = await p.evaluate(async ([u, q]) => { const i = new Image(); i.src = u; await i.decode(); const x = Object.assign(document.createElement('canvas'), { width: 600, height: 600 }).getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, 600, 600); return x.canvas.toDataURL('image/webp', q) }, [url, quality])
  writeFileSync(`${FOLDER}/charmeleon-${name}.webp`, Buffer.from(webp.split(',')[1], 'base64'))
  console.log(name)
}
await b.close()
