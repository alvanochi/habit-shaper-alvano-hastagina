const COLORS = [
  'var(--color-primary)',
  'var(--color-secondary)',
  'var(--color-accent)',
  'var(--color-success)',
]
const PARTICLES = 10

/**
 * Celebration for a check-in: small ink-bordered squares fly out of `origin` and fade.
 * Plain DOM + one CSS keyframe; removed after the animation; skipped under reduced motion.
 */
export const burst = (origin: Element): void => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const rect = origin.getBoundingClientRect()
  const centerX = rect.left + rect.width / 2
  const centerY = rect.top + rect.height / 2

  for (let index = 0; index < PARTICLES; index += 1) {
    const angle = (Math.PI * 2 * index) / PARTICLES + Math.random() * 0.4
    const distance = 50 + Math.random() * 40
    const particle = document.createElement('span')
    particle.setAttribute('aria-hidden', 'true')
    particle.className =
      'pointer-events-none fixed z-50 size-2.5 rounded-[2px] border-2 border-ink animate-burst'
    Object.assign(particle.style, {
      left: `${centerX - 5}px`,
      top: `${centerY - 5}px`,
      background: COLORS[index % COLORS.length],
    })
    particle.style.setProperty('--dx', `${Math.cos(angle) * distance}px`)
    particle.style.setProperty('--dy', `${Math.sin(angle) * distance - 20}px`)
    particle.style.setProperty('--rot', `${Math.floor(Math.random() * 360)}deg`)
    document.body.append(particle)
    window.setTimeout(() => particle.remove(), 650)
  }
}
