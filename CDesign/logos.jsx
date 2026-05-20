// Seven logo directions for Fernando Oliveira (real estate, working under KCasa).
// All two-color: amber gold + cream on dark slate. Modern + minimal.

const FO_GOLD = 'oklch(0.78 0.14 75)';
const FO_GOLD_DEEP = 'oklch(0.68 0.15 65)';
const FO_CREAM = 'oklch(0.96 0.01 80)';
const FO_DIM = 'oklch(0.72 0.01 80 / 0.55)';

// ── 1. WORDMARK — minimal lowercase sans, single color cream, gold dot
function LogoWordmarkMinimal({ scale = 1 }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'baseline', gap: 0,
      fontFamily: '"Space Grotesk", sans-serif',
      fontWeight: 300, fontSize: 22 * scale, letterSpacing: '-0.02em',
      color: FO_CREAM, lineHeight: 1,
    }}>
      <span>fernando</span>
      <span style={{
        display: 'inline-block',
        width: 4 * scale, height: 4 * scale, borderRadius: '50%',
        background: FO_GOLD, margin: `0 ${8 * scale}px ${2 * scale}px`,
      }} />
      <span style={{ fontWeight: 500 }}>oliveira</span>
    </div>
  );
}

// ── 2. FO MONOGRAM TILE — solid gold square with cream FO, wordmark beside
function LogoTileMonogram({ scale = 1 }) {
  const tile = 38 * scale;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 * scale }}>
      <div style={{
        width: tile, height: tile, borderRadius: 6 * scale,
        background: FO_GOLD,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: '"Space Grotesk", sans-serif',
        fontWeight: 700, fontSize: 16 * scale, letterSpacing: '-0.04em',
        color: 'oklch(0.18 0.01 250)', lineHeight: 1,
      }}>FO</div>
      <div style={{
        display: 'flex', flexDirection: 'column', gap: 2 * scale, lineHeight: 1,
      }}>
        <div style={{
          fontFamily: '"Space Grotesk", sans-serif',
          fontWeight: 600, fontSize: 16 * scale, letterSpacing: '-0.02em',
          color: FO_CREAM,
        }}>Fernando Oliveira</div>
        <div style={{
          fontFamily: '"Space Grotesk", sans-serif',
          fontWeight: 400, fontSize: 9.5 * scale, letterSpacing: '0.22em',
          textTransform: 'uppercase', color: FO_DIM,
        }}>Real Estate · Porto</div>
      </div>
    </div>
  );
}

// ── 3. CIRCULAR INITIALS — gold ring with F·O, wordmark beside
function LogoRingInitials({ scale = 1 }) {
  const ring = 40 * scale;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 * scale }}>
      <div style={{
        width: ring, height: ring, borderRadius: '50%',
        border: `${1.5 * scale}px solid ${FO_GOLD}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 * scale,
        fontFamily: '"Instrument Serif", serif',
        fontSize: 17 * scale, color: FO_GOLD, lineHeight: 1,
      }}>
        <span>F</span>
        <span style={{
          width: 2 * scale, height: 2 * scale, borderRadius: '50%', background: FO_GOLD,
        }} />
        <span>O</span>
      </div>
      <div style={{
        fontFamily: '"Instrument Serif", serif',
        fontSize: 22 * scale, color: FO_CREAM, lineHeight: 1, letterSpacing: '-0.01em',
      }}>
        Fernando Oliveira
      </div>
    </div>
  );
}

// ── 4. STAMP LOCKUP — uppercase tracked, gold rule between two words
function LogoStampRule({ scale = 1 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 * scale }}>
      <div style={{
        fontFamily: '"Space Grotesk", sans-serif',
        fontWeight: 600, fontSize: 13 * scale, letterSpacing: '0.28em',
        textTransform: 'uppercase', color: FO_CREAM, lineHeight: 1,
      }}>Fernando</div>
      <div style={{
        width: 28 * scale, height: 1.5 * scale, background: FO_GOLD,
      }} />
      <div style={{
        fontFamily: '"Space Grotesk", sans-serif',
        fontWeight: 600, fontSize: 13 * scale, letterSpacing: '0.28em',
        textTransform: 'uppercase', color: FO_GOLD, lineHeight: 1,
      }}>Oliveira</div>
    </div>
  );
}

// ── 5. OVERLAPPING MONOGRAM — F and O overlap as a graphic mark
function LogoOverlapMonogram({ scale = 1 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 * scale }}>
      <div style={{
        position: 'relative', width: 50 * scale, height: 38 * scale,
        fontFamily: '"Instrument Serif", serif',
      }}>
        <span style={{
          position: 'absolute', left: 0, top: 0,
          fontSize: 42 * scale, color: FO_CREAM, lineHeight: 0.9, fontStyle: 'italic',
        }}>F</span>
        <span style={{
          position: 'absolute', right: 0, top: 2 * scale,
          fontSize: 38 * scale, color: FO_GOLD, lineHeight: 0.9, fontStyle: 'italic',
          mixBlendMode: 'screen',
        }}>O</span>
      </div>
      <div style={{
        display: 'flex', flexDirection: 'column', gap: 2 * scale, lineHeight: 1,
      }}>
        <div style={{
          fontFamily: '"Instrument Serif", serif',
          fontSize: 19 * scale, color: FO_CREAM, lineHeight: 1,
        }}>Fernando Oliveira</div>
        <div style={{
          fontFamily: '"Space Grotesk", sans-serif',
          fontWeight: 400, fontSize: 9 * scale, letterSpacing: '0.3em',
          textTransform: 'uppercase', color: FO_DIM,
        }}>Imobiliário</div>
      </div>
    </div>
  );
}

// ── 6. EDITORIAL SERIF — soft italic, personal-brand feel
function LogoEditorialSerif({ scale = 1 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 * scale, lineHeight: 1 }}>
      <div style={{
        fontFamily: '"Instrument Serif", serif',
        fontSize: 28 * scale, color: FO_CREAM, letterSpacing: '-0.01em', lineHeight: 0.95,
      }}>
        Fernando <span style={{ fontStyle: 'italic', color: FO_GOLD }}>Oliveira</span>
      </div>
      <div style={{
        fontFamily: '"Space Grotesk", sans-serif',
        fontWeight: 400, fontSize: 9 * scale, letterSpacing: '0.32em',
        textTransform: 'uppercase', color: FO_DIM, marginTop: 2 * scale,
      }}>Consultor Imobiliário</div>
    </div>
  );
}

// ── 7. STACKED VERTICAL — name above, rule, role below (badge feel)
function LogoStackedBadge({ scale = 1 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 * scale }}>
      <div style={{
        fontFamily: '"Space Grotesk", sans-serif',
        fontWeight: 700, fontSize: 30 * scale, letterSpacing: '-0.05em',
        color: FO_GOLD, lineHeight: 0.85,
      }}>FO.</div>
      <div style={{
        display: 'flex', flexDirection: 'column', alignItems: 'flex-start',
        gap: 3 * scale, paddingLeft: 12 * scale,
        borderLeft: `1px solid ${FO_GOLD}`, lineHeight: 1,
      }}>
        <div style={{
          fontFamily: '"Space Grotesk", sans-serif',
          fontWeight: 500, fontSize: 12 * scale, letterSpacing: '0.18em',
          textTransform: 'uppercase', color: FO_CREAM,
        }}>Fernando Oliveira</div>
        <div style={{
          fontFamily: '"Space Grotesk", sans-serif',
          fontWeight: 400, fontSize: 9 * scale, letterSpacing: '0.22em',
          textTransform: 'uppercase', color: FO_DIM,
        }}>Real Estate · Porto</div>
      </div>
    </div>
  );
}

const LOGO_VARIANTS = [
  { id: 'wordmark-min',   name: '01 · Wordmark',              tag: 'Minimal sans wordmark',     Component: LogoWordmarkMinimal },
  { id: 'tile-monogram',  name: '02 · Tile Monogram',         tag: 'FO tile + lockup',          Component: LogoTileMonogram },
  { id: 'ring-initials',  name: '03 · Ring Initials',         tag: 'Circular F·O + serif',      Component: LogoRingInitials },
  { id: 'stamp-rule',     name: '04 · Stamp Rule',            tag: 'Tracked caps, gold rule',   Component: LogoStampRule },
  { id: 'overlap-mark',   name: '05 · Overlap Monogram',      tag: 'Editorial italic mark',     Component: LogoOverlapMonogram },
  { id: 'editorial',      name: '06 · Editorial Serif',       tag: 'Personal-brand serif',      Component: LogoEditorialSerif },
  { id: 'badge-stack',    name: '07 · Badge',                 tag: 'FO. + tracked caps',        Component: LogoStackedBadge },
];

Object.assign(window, {
  LogoWordmarkMinimal, LogoTileMonogram, LogoRingInitials, LogoStampRule,
  LogoOverlapMonogram, LogoEditorialSerif, LogoStackedBadge,
  LOGO_VARIANTS,
});
