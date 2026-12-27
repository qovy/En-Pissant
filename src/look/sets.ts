import type { Color, PieceSymbol } from '../core/types'
import { chunky, faces, flat, folded, glass, ink, liquid, marble, metal, neon, outline, pixel, sculpt, sketch, soft, sticker, stitched, striped, turnedWood, wood, type Painter, type Palette } from './render'
import { block, bold, club, court, house, letters, robot, solids, staunton, throne } from './shapes'

export interface PieceSet {
  id: string
  name: string
  group: string
  paint: Painter
  w: Palette
  b: Palette
}

const p = (fill: string, shade: string, line: string, detail: string): Palette => ({ fill, shade, line, detail })

const IVORY = p('#fffaf0', '#e6d3a3', '#33240c', '#33240c')
const COCOA = p('#46382a', '#2b2118', '#120c06', '#f0dcae')
const PLAIN_W = p('#ffffff', '#d5d8de', '#23262d', '#23262d')
const PLAIN_B = p('#3d424d', '#262a33', '#0b0d11', '#f2f4f8')

const set = (group: string, id: string, name: string, paint: Painter, w: Palette, b: Palette): PieceSet => ({ id, name, group, paint, w, b })

const EYES: Record<PieceSymbol, [number, number]> = { p: [50, 45], r: [50, 54], n: [51, 38], b: [50, 42], q: [50, 53], k: [50, 47] }

export const SETS: PieceSet[] = [
  set('Classic', 'staunton', 'Staunton', turnedWood(staunton), p('#f8f5ee', '#cfc7b8', '#4a443c', '#6b6357'), p('#54504c', '#2b2927', '#141312', '#b9b3aa')),
  set('Classic', 'signature', 'Signature', sculpt(bold), p('#fffaf0', '#d3c2a6', '#43331f', '#43331f'), p('#5d5650', '#332d29', '#120e0c', '#f1e4cc')),
  set('Classic', 'ivory', 'Ivory and ebony', soft(club, 0.75), p('#fbf3e2', '#cdb894', '#33261a', '#7d6748'), p('#4d4640', '#1c1815', '#060504', '#e3d2b4')),
  set('Classic', 'house', 'House', ink(house), IVORY, COCOA),
  set('Classic', 'club', 'Club', ink(club, 6, 2.2, 2.6), IVORY, COCOA),
  set('Classic', 'tournament', 'Tournament', soft(club), p('#f4e3bd', '#c9a86c', '#3a2508', '#5b3d12'), p('#4a3b34', '#1f1613', '#0a0605', '#dcc7a5')),
  set('Classic', 'print', 'Book print', flat(club, 3.4), p('#ffffff', '#ffffff', '#111111', '#111111'), p('#1d1d1d', '#1d1d1d', '#000000', '#ffffff')),

  set('Minimal', 'block', 'Block', flat(block, 6), PLAIN_W, PLAIN_B),
  set('Minimal', 'line', 'Line', outline(block, 5), p('#20232a', '#ffffff', '#ffffff', '#20232a'), p('#ffffff', '#20232a', '#20232a', '#ffffff')),
  set('Minimal', 'solids', 'Solids', soft(solids, 0.4), p('#f3efe6', '#bdb4a2', '#3b352a', '#7b7160'), p('#4c5563', '#252b35', '#0d1016', '#c9d2e0')),
  set('Minimal', 'letters', 'Letters', flat(letters, 8), p('#fdf6e3', '#efe3c4', '#40351d', '#3b3017'), p('#38404f', '#2b323f', '#0e1117', '#f6eedb')),

  set('Neo', 'neo', 'Neo', soft(house, 0.9), p('#fdfdff', '#b9c4dd', '#2a3350', '#4a5a8a'), p('#4b5578', '#232a45', '#0b0e1c', '#c4d0f4')),
  set('Neo', 'bubble', 'Bubble', chunky(house), p('#fff3d6', '#eebc6b', '#5d3510', '#8a5418'), p('#7a5bd0', '#4a3096', '#1d0f4a', '#efe6ff')),
  set('Neo', 'sticker', 'Stickers', sticker(house), p('#ffe9a8', '#ffcf55', '#3b2a05', '#3b2a05'), p('#3c4a7d', '#27325a', '#0f1530', '#e7ecff')),
  set('Neo', 'faces', 'Little faces', faces(house, EYES), p('#ffeec2', '#f1cb7c', '#4a2f0a', '#4a2f0a'), p('#5b4a86', '#3f3164', '#150d2b', '#f1e6ff')),
  set('Neo', 'candy', 'Candy', striped(house), p('#fff7fb', '#ff9fc3', '#8c2350', '#8c2350'), p('#6d3bb8', '#3c1a78', '#1b0740', '#f2e2ff')),

  set('Pixel', 'pixel', 'Pixel', pixel, p('#fff4d2', '#e0b867', '#3a2610', '#c4402f'), p('#5a5370', '#383150', '#100c1c', '#ffcf55')),
  set('Pixel', 'pocket', 'Pocket console', pixel, p('#e3f0b4', '#a9c06a', '#23351c', '#5c7a3a'), p('#3f5c34', '#2b4327', '#0c1a0e', '#a9c06a')),
  set('Pixel', 'cartridge', 'Cartridge', pixel, p('#d9fbff', '#6fcdf0', '#082a45', '#2a86c8'), p('#d43a86', '#92215f', '#2c0722', '#ffe27a')),

  set('Neon', 'neon', 'Neon sign', neon(house), p('#d6fcff', '#2fc3da', '#043640', '#ffffff'), p('#ff4fa3', '#45102f', '#19040f', '#ffc4e0')),
  set('Neon', 'laser', 'Laser', neon(block), p('#fffcc8', '#e0c81e', '#3b3300', '#ffffff'), p('#a86bff', '#2a1257', '#0e0420', '#e4d2ff')),
  set('Neon', 'midnight', 'Midnight court', neon(court), p('#dcffe2', '#38b95c', '#063417', '#ffffff'), p('#ff8a4c', '#4d1f07', '#1a0800', '#ffdcc7')),

  set('Wood', 'walnut', 'Maple and walnut', wood(club), p('#efcf94', '#c99a55', '#4a2b0c', '#5a3510'), p('#84502c', '#54301a', '#1e0f06', '#f0cf9c')),
  set('Wood', 'carved', 'Carved court', wood(court), p('#f2d9a8', '#cda569', '#4c2f10', '#4c2f10'), p('#7a3f28', '#4c2415', '#1b0b05', '#f3cda6')),
  set('Wood', 'toy', 'Toy blocks', wood(block), p('#ffe0a0', '#dcab5e', '#5c3a10', '#7c4a14'), p('#4f7d8c', '#2f5461', '#0e2128', '#dff3f8')),

  set('Glass', 'glass', 'Glass', glass(house), p('#f2fbff', '#a9cfe2', '#1c4254', '#1c4254'), p('#3e5870', '#152636', '#050d15', '#d8efff')),
  set('Glass', 'ice', 'Ice and ink', glass(club), p('#e6fbff', '#74c8e8', '#0b4a66', '#0b4a66'), p('#31407a', '#111a40', '#04081c', '#cfd9ff')),
  set('Glass', 'stained', 'Stained glass', folded(3), p('#ffd766', '#f08a3c', '#2b1a0a', '#2b1a0a'), p('#4b6be0', '#5a2a9c', '#0c0822', '#ffffff')),

  set('Stone and metal', 'marble', 'Marble', marble(club), p('#f7f5f1', '#c6c2ba', '#3b3833', '#6d675e'), p('#3d4a45', '#1c2622', '#070c0a', '#d2e4dc')),
  set('Stone and metal', 'steel', 'Steel and brass', metal(club), p('#dbe2ea', '#8593a3', '#1f2831', '#1f2831'), p('#8a6a2e', '#4a3510', '#160e02', '#ffe9b0')),
  set('Stone and metal', 'papercraft', 'Origami', folded(), p('#fff6e6', '#dcc39c', '#5a4526', '#5a4526'), p('#5f6f8f', '#36425c', '#111827', '#ffffff')),

  set('Medieval', 'court', 'The court', ink(court, 6, 2.4, 2.8), p('#fff6df', '#efcf96', '#33200a', '#33200a'), p('#74343a', '#9d6a5a', '#1c0709', '#fbe3c4')),
  set('Medieval', 'tapestry', 'Tapestry', stitched(court), p('#f3e2b8', '#d8b878', '#4b2c12', '#7e3b1c'), p('#28475e', '#4f7088', '#081824', '#f0dca6')),
  set('Medieval', 'iron', 'Iron keep', metal(court), p('#e9e4d6', '#a49b85', '#2b261a', '#2b261a'), p('#4d5560', '#2a3038', '#0a0d11', '#e3e9f2')),

  set('Sci-fi', 'robots', 'Robots', ink(robot, 6, 2.6, 3), p('#eef4fa', '#b6c8da', '#1a2b3c', '#0d8fb8'), p('#414b59', '#28303b', '#0a0e14', '#ff6a4d')),
  set('Sci-fi', 'hologram', 'Hologram', neon(robot), p('#dcf3ff', '#3f9ddb', '#05263d', '#ffffff'), p('#ffb14a', '#4c2c04', '#190d00', '#ffe7c2')),
  set('Sci-fi', 'orbit', 'Orbit', metal(solids), p('#e8ecf7', '#97a3c4', '#1c2440', '#1c2440'), p('#5b3a86', '#2c1650', '#0c0420', '#ecdcff')),

  set('Hand-drawn', 'sketch', 'Sketchbook', sketch(club), p('#fffdf6', '#cfc6b2', '#2b2720', '#2b2720'), p('#57524a', '#312d27', '#0e0c09', '#fffdf6')),
  set('Hand-drawn', 'crayon', 'Crayon', sketch(house, 2.2), p('#ffe27d', '#ffb52e', '#6b3a00', '#6b3a00'), p('#4d8fd6', '#2a62a4', '#0a2648', '#eaf5ff')),
  set('Hand-drawn', 'doodle', 'Margin doodles', sketch(court, 1.4, false), p('#ffffff', '#ffffff', '#2347a8', '#2347a8'), p('#2347a8', '#6f8ede', '#0a1c52', '#ffffff')),

  set('Liquid gold', 'liquid', 'Liquid gold', liquid(house), p('#ffd935', '#f0a400', '#5a3800', '#7a4c00'), p('#8a5a12', '#4d2c03', '#1c0f00', '#ffe27a')),
  set('Liquid gold', 'throne', 'Throne room', ink(throne, 6, 2.6, 3), p('#fffbe9', '#ffe27a', '#4a3305', '#e39b00'), p('#5b4524', '#3b2b12', '#140d02', '#ffc61a')),
  set('Liquid gold', 'gilded', 'Gilded court', metal(court), p('#ffd44a', '#c98a06', '#4a2d00', '#4a2d00'), p('#5c3b1c', '#33200e', '#120900', '#ffd44a')),
  set('Liquid gold', 'fizz', 'Fizz', glass(throne), p('#fff2a0', '#ffc61a', '#6a4700', '#6a4700'), p('#94610a', '#4a2c00', '#1a0e00', '#ffe89a')),
  set('Collector', 'porcelain', 'Porcelain', soft(court, 0.8), p('#fffdf5', '#c7d6e8', '#263e63', '#315c92'), p('#294d83', '#152747', '#0b162a', '#e8f1ff')),
  set('Collector', 'obsidian', 'Obsidian and pearl', sculpt(club), p('#fff9ec', '#bfc7d0', '#39404b', '#39404b'), p('#444954', '#171a20', '#08090b', '#e4e9f2')),
  set('Collector', 'copperwork', 'Copperwork', metal(throne), p('#f7d6aa', '#c98c54', '#54301c', '#54301c'), p('#507b78', '#294a48', '#102a28', '#e0f5e9')),
  set('Collector', 'aurora', 'Aurora crystal', glass(solids), p('#dcfff2', '#6bcab7', '#174f52', '#174f52'), p('#6452a2', '#322657', '#180f32', '#eee5ff')),
  set('Collector', 'blueprint', 'Blueprint', outline(robot, 5), p('#e9f7ff', '#a6d8f0', '#163c65', '#163c65'), p('#234a77', '#142a49', '#e0f2ff', '#e0f2ff')),
  set('Collector', 'royal', 'Royal enamel', sculpt(throne), p('#fff4d4', '#d4ad58', '#49320e', '#49320e'), p('#67418a', '#35204e', '#1b102b', '#ffe4a0')),
  set('Collector', 'sakura', 'Sakura paper', folded(), p('#fff2ed', '#e7a9b7', '#703b50', '#703b50'), p('#76516d', '#412d40', '#231622', '#ffe8ee')),
  set('Collector', 'carbon', 'Carbon and chrome', metal(block), p('#e6edf4', '#9aa7b6', '#26323e', '#26323e'), p('#414953', '#20262e', '#0b1016', '#e0e8ef')),
]

export const SET_GROUPS = [...new Set(SETS.map((s) => s.group))]
const byId = new Map(SETS.map((s) => [s.id, s]))
export const findSet = (id: string) => byId.get(id)

export type PieceCode = `${Color}${PieceSymbol}`
export const PIECE_CODES = (['w', 'b'] as const).flatMap((c) => (['k', 'q', 'r', 'b', 'n', 'p'] as const).map((t): PieceCode => `${c}${t}`))
