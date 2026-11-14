/** Decorative slogan strip that scrolls forever (content is duplicated for a seamless loop). */
export function Marquee({ items }: { items: string[] }) {
  const loop = [...items, ...items, ...items, ...items]
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden border-b-3 border-ink bg-ink whitespace-nowrap"
    >
      <div className="inline-flex animate-marquee py-2.5">
        {[...loop, ...loop].map((item, index) => (
          <span
            key={index}
            className="px-4 text-sm font-extrabold tracking-[0.1em] text-paper uppercase odd:text-primary [&:nth-child(4n+3)]:text-secondary"
          >
            {item}
            <span className="pl-8 text-paper/60">/</span>
          </span>
        ))}
      </div>
    </div>
  )
}
