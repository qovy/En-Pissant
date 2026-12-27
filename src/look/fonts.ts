/** The letters of the whole app: one font for headings and numbers, one for everything else. */
export interface Lettering {
  name: string
  about: string
  display: string
  text: string
  /** How heavy headings are, and how closely their letters stand, in em. */
  weight: number
  tight: number
}

const DEVICE = "system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
const own = (font: string, last = DEVICE) => `'${font} Variable', ${last}`

export const FONTS = {
  classic: { name: 'Classic', about: 'Bold headings, plain text', display: own('Montserrat'), text: DEVICE, weight: 700, tight: -0.018 },
  club: { name: 'Clubhouse', about: 'Sporty and friendly', display: own('Gabarito'), text: own('Onest'), weight: 700, tight: -0.012 },
  clean: { name: 'Clean', about: 'Smooth and quiet', display: own('Figtree'), text: own('Figtree'), weight: 750, tight: -0.022 },
  poster: { name: 'Poster', about: 'Narrow with character', display: own('Bricolage Grotesque'), text: own('Figtree'), weight: 750, tight: -0.025 },
  round: { name: 'Round', about: 'Soft all over', display: own('Nunito'), text: own('Nunito'), weight: 900, tight: -0.015 },
  bubble: { name: 'Bubble', about: 'Playful headings', display: own('Baloo 2'), text: own('Nunito'), weight: 750, tight: -0.01 },
  book: { name: 'Storybook', about: 'Like a printed book', display: own('Fraunces', 'Georgia, serif'), text: own('Figtree'), weight: 650, tight: -0.015 },
  easy: { name: 'Easy to read', about: 'Wide, open letters', display: own('Lexend'), text: own('Lexend'), weight: 650, tight: -0.02 },
  device: { name: 'Your device', about: 'The font of your phone', display: DEVICE, text: DEVICE, weight: 750, tight: -0.02 },
} satisfies Record<string, Lettering>
