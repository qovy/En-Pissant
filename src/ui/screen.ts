/**
 * iPhones may tell a home screen app that the screen ends one status bar higher than it does, which leaves an empty strip
 * under the tabs. When exactly that much is missing, the app takes its height from the screen itself.
 */
export function fillScreen() {
  if ((navigator as { standalone?: boolean }).standalone !== true) return
  const probe = document.createElement('div')
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;height:env(safe-area-inset-top)'
  document.body.append(probe)
  const fit = () => {
    const bar = probe.offsetHeight
    // iPhones give the size of the screen as if it were always upright.
    const upright = innerHeight >= innerWidth
    const full = upright ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height)
    const missing = full - innerHeight
    const root = document.documentElement.style
    if (bar > 0 && Math.abs(missing - bar) <= 2) root.setProperty('--screen', `${full}px`)
    else root.removeProperty('--screen')
  }
  fit()
  addEventListener('resize', fit)
  // Right after turning, the old sizes are still reported.
  addEventListener('orientationchange', () => setTimeout(fit, 400))
  addEventListener('pageshow', fit)
}
