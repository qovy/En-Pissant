interface Viewer {
  use(name: 'downloads'): Promise<{ save(file: { filename: string; data: string }): Promise<unknown> } | null>
}

/** Hands the user a file. False when that did not work. A page shown inside claude.ai has to ask the viewer to do it. */
export async function saveFile(filename: string, data: string): Promise<boolean> {
  const viewer = (window as { claude?: Viewer }).claude
  if (viewer?.use)
    try {
      const downloads = await viewer.use('downloads')
      if (!downloads) return false
      await downloads.save({ filename, data })
      return true
    } catch {
      return false
    }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
  return true
}
