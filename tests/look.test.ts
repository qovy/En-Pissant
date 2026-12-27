import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BOARDS } from '../src/look/boards'
import { contrast, isHex, readable } from '../src/look/colour'
import { isPicture } from '../src/look/images'
import { DEFAULT, GREEN, readBoard, readCloset, readLook, unusedPictures, type Look } from '../src/look/look'
import { READY } from '../src/look/ready'
import { paletteOf } from '../src/look/render'
import { PIECE_CODES, SETS } from '../src/look/sets'
import { fromCode, fromFile, pieceFromName, toCode, toFile } from '../src/look/share'
import { boardSvg, TEXTURE_IDS } from '../src/look/textures'
import { BACKGROUNDS, findTheme, THEMES, tokensOf } from '../src/look/themes'

const sound = (svg: string) => {
  expect(svg).toMatch(/^<svg xmlns.*<\/svg>$/s)
  expect(svg).not.toMatch(/NaN|undefined|Infinity|null/)
}

describe('piece sets', () => {
  it('are at least 30, all different', () => {
    expect(SETS.length).toBeGreaterThanOrEqual(30)
    expect(new Set(SETS.map((s) => s.id)).size).toBe(SETS.length)
    expect(new Set(SETS.map((s) => s.paint('k', s.w) + s.paint('n', s.b))).size).toBe(SETS.length)
  })
  it('draw every piece, also in colours people choose', () => {
    for (const s of SETS)
      for (const c of PIECE_CODES) {
        sound(s.paint(c[1] as 'k', s[c[0] as 'w']))
        for (const own of ['#000000', '#ffffff', '#ff0000']) sound(s.paint(c[1] as 'k', paletteOf(own)))
      }
  })
})

describe('boards', () => {
  it('are at least 40, all different', () => {
    expect(BOARDS.length).toBeGreaterThanOrEqual(40)
    expect(new Set(BOARDS.map((b) => b.id)).size).toBe(BOARDS.length)
    expect(new Set(BOARDS.map((b) => b.light + b.dark + b.texture)).size).toBe(BOARDS.length)
  })
  it('have squares, letters and frames that can be told apart', () => {
    for (const b of BOARDS) {
      expect(contrast(b.light, b.dark), b.name).toBeGreaterThan(1.3)
      expect(contrast(b.onLight, b.light), b.name).toBeGreaterThan(3)
      expect(contrast(b.onDark, b.dark), b.name).toBeGreaterThan(3)
      for (const [k, v] of Object.entries(b)) if (String(v).startsWith('#')) expect(isHex(v), `${b.name} ${k}`).toBe(true)
    }
  })
  it('can have any texture', () => {
    for (const t of TEXTURE_IDS) for (const [light, dark] of [['#ffffff', '#000000'], ['#f3dfa4', '#b98b2f']]) sound(boardSvg({ light, dark, texture: t, strength: 1 }))
  })
})

describe('themes', () => {
  const easyToRead = (t: ReturnType<typeof tokensOf>, name: string) => {
    for (const on of [t.ground, t.panel, t.raised]) {
      expect(contrast(t.ink, on), `${name}: text`).toBeGreaterThan(7)
      expect(contrast(t.muted, on), `${name}: quiet text`).toBeGreaterThan(4.5)
      expect(contrast(t.gold, on), `${name}: accent`).toBeGreaterThan(4.5)
      expect(contrast(t.danger, on), `${name}: warnings`).toBeGreaterThan(4.5)
    }
    // White on green is allowed a little less, because the words on that button are always large and bold.
    expect(contrast(t['on-main'], t.main), `${name}: buttons`).toBeGreaterThan(name === 'Chess club' ? 3.3 : 4.5)
    expect(contrast(t.ground, t.danger), `${name}: red buttons`).toBeGreaterThan(4.5)
  }
  it('can all be read', () => THEMES.forEach((t) => easyToRead(t.tokens, t.name)))
  it('can be read whatever two colours someone picks', () => {
    const some = ['#000000', '#ffffff', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#808080', '#ff00ff', '#123456', '#fedcba']
    for (const dark of [true, false]) for (const base of some) for (const accent of some) easyToRead(tokensOf({ name: '', dark, base, accent }), `${dark ? 'dark' : 'light'} ${base} ${accent}`)
  })
  it('have sound backgrounds', () => {
    for (const b of Object.values(BACKGROUNDS)) if (b.draw) sound(b.draw(findTheme('gold')!.tokens))
  })
  it('is the same in the stylesheet as in the list, so nothing changes colour while the app starts', () => {
    const css = readFileSync('src/index.css', 'utf8')
    for (const [k, v] of Object.entries(findTheme('chess-club')!.tokens)) expect(css).toContain(`--color-${k}: ${v};`)
  })
  it('make any colour readable', () => expect(contrast(readable('#777777', ['#808080']), '#808080')).toBeGreaterThan(4.5))
})

const OWN: Look = {
  ...DEFAULT, white: 'neon', mix: { bn: 'throne' }, tintBlack: '#aabbcc', board: { ...readBoard(BOARDS[7]), name: 'Ünïcödé ♞ board' }, theme: { name: 'Mine', dark: false, base: '#eeeeff', accent: '#883311' },
  back: 'drops', move: 'hop', speed: 300, sounds: 'throne', panel: 'left', taken: false,
}

describe('sharing', () => {
  it('codes bring back exactly the same style', () => {
    expect(fromCode(toCode(OWN, 'Köningsstil 👑'))).toEqual({ name: 'Köningsstil 👑', look: OWN })
    for (const r of READY) expect(fromCode(toCode(r.look, r.name))).toEqual({ name: r.name, look: r.look })
  })
  it('codes work inside other text and over several lines, and are short', () => {
    const code = toCode(OWN, 'x')
    expect(fromCode(` ${code.slice(0, 30)}\n  ${code.slice(30)} `)?.look).toEqual(OWN)
    expect(toCode(READY[2].look, READY[2].name).length).toBeLessThan(400)
  })
  it('leave uploads out of codes', () => {
    const look: Look = { ...OWN, white: 'my-abc1', back: 'my-abc2', board: { ...readBoard(BOARDS[7]), photo: 'my-abc3' } }
    const got = fromCode(toCode(look, 'x'))!.look
    expect(JSON.stringify(got)).not.toContain('my-')
    expect(got.mix).toEqual(OWN.mix)
  })
  it('made before the look of the app changed still give what they gave then', () => {
    const old = `EP1-${btoa(JSON.stringify({ n: 'Old', theme: 'rose' }))}`
    expect(fromCode(old)?.look).toMatchObject({ white: 'house', black: 'house', board: 'house', theme: 'rose' })
    expect(fromFile(JSON.stringify({ enpissant: 'style', theme: 'rose' }))?.look).toMatchObject({ white: 'house', board: 'house' })
    expect(fromFile(toFile(DEFAULT, 'x', {}))?.look).toEqual(DEFAULT)
  })
  it('of the first green look keep its pieces', () => {
    expect(fromCode(`EP3-${btoa(JSON.stringify({ name: 'Old' }))}`)?.look).toMatchObject({ white: 'signature', theme: 'chess-club', sounds: 'drip' })
  })
  it('that were never changed move on to the new look, and chosen ones stay', () => {
    expect(readCloset({ look: { ...DEFAULT, ...GREEN } }).look).toEqual(DEFAULT)
    expect(readCloset({ look: { ...DEFAULT, ...GREEN, theme: 'rose' } }).look).toMatchObject({ theme: 'rose', white: 'signature' })
    expect(readCloset({ v: 4, look: { ...DEFAULT, ...GREEN } }).look.white).toBe('signature')
  })
  it('of the gold days keep their colours', () => {
    const old = fromCode(`EP2-${btoa(JSON.stringify({ name: 'Old', white: 'neon' }))}`)
    expect(old?.look).toMatchObject({ white: 'neon', black: 'signature', board: 'signature', theme: 'gold', corners: 100 })
    const file = fromFile(JSON.stringify({ enpissant: 'style', v: 2, name: 'Old' }))
    expect(file?.look).toMatchObject({ board: 'signature', theme: 'gold' })
    expect(fromCode(toCode({ ...DEFAULT, font: 'book' }, 'x'))?.look.font).toBe('book')
  })
  it('refuse nonsense', () => {
    for (const bad of ['', 'hello', 'EP1-', 'EP2-', 'EP3-', 'EP4-', 'EP1-!!!!', 'EP1-AAAAAAAA', `EP1-${btoa('[1,2]')}`, `EP1-${btoa('"text"')}`]) expect(fromCode(bad), bad).toBeNull()
    for (const bad of ['', '{}', '[]', 'null', '{"enpissant":"game"}']) expect(fromFile(bad), bad).toBeNull()
  })
  it('never let anything but plain values through', () => {
    const evil = "red;} body{background:url('//bad.example')"
    const raw = {
      white: evil, black: '__proto__', mix: { wk: evil, constructor: 'neon' }, tintWhite: evil, size: Infinity, speed: 'fast', board: { name: `<img>${evil}`, light: evil, dark: '#12345g', texture: 'constructor', strength: 1e9, photo: evil, frameWidth: -4 },
      theme: { base: evil, accent: 5, name: 'a'.repeat(900) }, back: 'toString', move: 'valueOf', panel: evil, corners: NaN,
    }
    const look = readLook(JSON.parse(JSON.stringify(raw)))
    const { name: _n, ...board } = look.board as { name: string }
    const { name, ...theme } = look.theme as { name: string }
    expect(name.length).toBe(40)
    expect(JSON.stringify({ ...look, board, theme })).not.toMatch(/url|bad|toString|valueOf|constructor|__proto__/)
    expect(look.size).toBeLessThanOrEqual(115)
    expect(readLook(null)).toEqual(DEFAULT)
    expect(readCloset('x').look).toEqual(DEFAULT)
    expect(isPicture("data:image/png;base64,AAAA'); x")).toBe(false)
    expect(isPicture('data:image/svg+xml;base64,AAAA')).toBe(false)
    expect(isPicture('data:image/png;base64,iVBORw0KGgo=')).toBe(true)
  })
  it('files give everything a new id and only take pictures', () => {
    const png = 'data:image/png;base64,iVBORw0KGgo='
    const raw = JSON.parse(toFile({ ...OWN, white: 'my-set', back: 'my-back' }, 'Mine', {}))
    raw.images = { 'my-set/wk': png, 'my-set/bq': 'data:text/html;base64,AAAA', 'my-set/../x': png, 'my-back': png, 'my-other': png }
    raw.setNames = { 'my-set': 'Cats' }
    const got = fromFile(JSON.stringify(raw))!
    expect(got.sets).toEqual([{ id: got.look.white, name: 'Cats' }])
    expect(got.look.white).not.toBe('my-set')
    expect(Object.keys(got.images).sort()).toEqual([`${got.look.white}/wk`, got.look.back].sort())
    expect(got.pictures).toEqual([{ id: got.look.back, name: 'Mine', use: 'back' }])
    expect(readLook(got.look)).toEqual(got.look)
  })
  it('knows pieces by their file names', () => {
    const names = { 'wK.png': 'wk', 'bn.svg': 'bn', 'white-king.png': 'wk', 'Black_Knight (1).webp': 'bn', 'knight-black.png': 'bn', 'pawn_white.png': 'wp', 'light queen.png': 'wq', 'set1_wR.png': 'wr', 'w_p.png': 'wp', 'holiday.jpg': null, 'brown.png': null }
    for (const [file, code] of Object.entries(names)) expect(pieceFromName(file), file).toBe(code)
  })
  it('finds board pictures nothing uses', () => {
    const c = readCloset({ look: OWN, boards: [{ photo: 'my-a' }], pictures: [{ id: 'my-a', use: 'board' }, { id: 'my-b', use: 'board' }, { id: 'my-c', use: 'back' }] })
    expect(unusedPictures(c)).toEqual(['my-b'])
  })
})
