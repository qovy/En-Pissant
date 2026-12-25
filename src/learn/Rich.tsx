/** Text in which **double stars** make a word stand out. */
export function Rich({ text }: { text: string }) {
  return text.split('**').map((part, i) => (i % 2 ? <strong key={i} className="font-semibold text-gold">{part}</strong> : part))
}
