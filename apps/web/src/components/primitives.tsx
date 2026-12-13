import { AnimatePresence, m, type HTMLMotionProps } from 'motion/react';
import type { CSSProperties, ReactNode } from 'react';
import { shotSrc, useSite, type ShotName } from '../lib/site';

const EASE = [0.22, 1, 0.36, 1] as const;

/** Fades and lifts its children in once they scroll into view. */
export function Reveal({ delay = 0, y = 24, ...props }: HTMLMotionProps<'div'> & { delay?: number; y?: number }) {
  return (
    <m.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={{ duration: 0.8, ease: EASE, delay }}
      {...props}
    />
  );
}

export function SectionHeading({
  eyebrow,
  title,
  lead,
  align = 'center',
  tone = 'default',
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  align?: 'center' | 'left';
  tone?: 'default' | 'night';
}) {
  const centered = align === 'center';
  return (
    <Reveal className={centered ? 'mx-auto max-w-3xl text-center' : 'max-w-2xl'}>
      <p className={`font-mono text-xs font-medium uppercase tracking-[0.2em] ${tone === 'night' ? 'text-neon' : 'text-accent'}`}>
        {eyebrow}
      </p>
      {/* Soft hyphens in long German words are for phones; a centred heading has room for whole words from sm. */}
      <h2 className={`mt-4 text-4xl font-bold leading-[1.02] tracking-tight sm:text-5xl lg:text-6xl ${centered ? 'sm:hyphens-none' : ''}`}>{title}</h2>
      {lead && (
        <p className={`mt-5 text-lg leading-relaxed ${tone === 'night' ? 'text-white/70' : 'text-muted'}`}>{lead}</p>
      )}
    </Reveal>
  );
}

/** A theme- and locale-aware product screenshot that cross-fades when either changes. */
export function Shot({
  name,
  alt,
  className = '',
  priority = false,
  sizes = '(min-width: 1280px) 640px, (min-width: 1024px) 50vw, 100vw',
}: {
  name: ShotName;
  alt: string;
  className?: string;
  priority?: boolean;
  /** Rendered width, so phones and half-width frames get the 1000 px file. */
  sizes?: string;
}) {
  const { locale, theme } = useSite();
  const src = shotSrc(name, locale, theme);
  const mobile = name.startsWith('mobile-');
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <AnimatePresence initial={false} mode="popLayout">
        <m.img
          key={src}
          src={src}
          srcSet={mobile ? undefined : `${src.replace(/\.webp$/, '-1000.webp')} 1000w, ${src} 2000w`}
          sizes={mobile ? undefined : sizes}
          width={mobile ? 780 : 2000}
          height={mobile ? 1688 : 1250}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45 }}
          className="block h-auto w-full select-none"
        />
      </AnimatePresence>
    </div>
  );
}

/** Minimal browser chrome around a screenshot. */
export function BrowserFrame({ url, children, className = '' }: { url: string; children: ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-xl border border-border bg-surface shadow-float ${className}`}>
      <div className="flex items-center gap-3 border-b border-border bg-surface-secondary px-4 py-2.5">
        <div className="flex gap-1.5" aria-hidden>
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
        </div>
        <div className="mx-auto flex min-w-0 max-w-sm flex-1 items-center justify-center gap-1.5 rounded-md bg-background/70 px-3 py-1 font-mono text-[11px] text-muted">
          <svg viewBox="0 0 16 16" className="size-3" aria-hidden>
            <path fill="currentColor" d="M8 1a3.5 3.5 0 0 0-3.5 3.5V6H4a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-.5V4.5A3.5 3.5 0 0 0 8 1Zm2 5H6V4.5a2 2 0 1 1 4 0V6Z" />
          </svg>
          <span className="truncate">{url}</span>
        </div>
        <div className="hidden w-10 sm:block" aria-hidden />
      </div>
      {children}
    </div>
  );
}

export { EASE };

/** The neon wallpaper behind dark sections, with a smaller file for phones. Spread onto an <img>. */
export const WALLPAPER = {
  src: '/brand/neon-wallpaper.webp',
  srcSet: '/brand/neon-wallpaper-480.webp 480w, /brand/neon-wallpaper-760.webp 760w, /brand/neon-wallpaper.webp 951w',
  width: 951,
  height: 1080,
} as const;

/** The raccoon-in-keyhole mark (from /logo.png, see scripts/image-variants.mjs). Spread onto an <img>. */
export const LOGO_MARK = { src: '/brand/logo-mark.webp', width: 48, height: 96 } as const;

/** The mascot illustration, shown at most ~120 px wide. */
export const MASCOT = { src: '/brand/mascot-240.webp', width: 240, height: 479 } as const;

/** The Attractap photo; the 600 px file covers it at phone and laptop sizes. */
export const ATTRACTAP = {
  src: '/hardware/attractap.webp',
  srcSet: '/hardware/attractap-600.webp 600w, /hardware/attractap.webp 900w',
  width: 900,
  height: 1622,
} as const;

/**
 * Inline style for the CSS entrance class `hero-rise` in styles.css. Use it instead
 * of Motion's `initial` for anything in the first viewport, so it paints before JavaScript runs.
 */
export function entrance(delay: number, rise?: number): CSSProperties {
  return { '--delay': `${delay}s`, ...(rise !== undefined && { '--rise': `${rise}px` }) } as CSSProperties;
}
