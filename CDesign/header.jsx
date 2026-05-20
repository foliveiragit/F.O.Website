// A mock KCasa-style website header so each logo lands in its real home.
// Matches the actual site's vocabulary: dark slate, amber underline on hover,
// pill CTA, real estate hero strip behind.

const HERO_IMG = 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=90&w=2200&auto=format&fit=crop';

const FO_GOLD_HEADER = 'oklch(0.78 0.14 75)';
const FO_CREAM_HEADER = 'oklch(0.96 0.01 80)';

function MockHeader({ Logo, tag, title }) {
  const menu = ['Serviços', 'Sobre', 'Testemunhos', 'Contacto'];
  return (
    <div style={{
      position: 'relative', width: '100%', height: '100%',
      background: 'oklch(0.18 0.01 250)', overflow: 'hidden',
      fontFamily: '"Space Grotesk", sans-serif',
    }}>
      {/* hero image */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: `url(${HERO_IMG})`,
        backgroundSize: 'cover', backgroundPosition: 'center',
        filter: 'saturate(0.85)',
      }} />
      {/* dark overlays — match site */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(180deg, oklch(0.18 0.01 250 / 0.72) 0%, oklch(0.18 0.01 250 / 0.55) 55%, oklch(0.18 0.01 250 / 0.95) 100%)',
      }} />
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(ellipse at top, oklch(0.55 0.13 65 / 0.18), transparent 60%)',
      }} />

      {/* nav */}
      <div style={{
        position: 'relative', zIndex: 2,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '22px 56px',
        borderBottom: '1px solid oklch(0.55 0.13 65 / 0.15)',
      }}>
        <Logo />
        <div style={{ display: 'flex', alignItems: 'center', gap: 36 }}>
          {menu.map((m, i) => (
            <span key={i} style={{
              fontSize: 13, fontWeight: 500, color: 'oklch(0.92 0.02 80 / 0.7)',
              letterSpacing: '-0.005em',
            }}>{m}</span>
          ))}
          <button style={{
            background: `linear-gradient(135deg, oklch(0.68 0.15 65), ${FO_GOLD_HEADER})`,
            color: 'white', border: 'none', padding: '10px 22px', borderRadius: 999,
            fontFamily: 'inherit', fontWeight: 600, fontSize: 13,
            boxShadow: '0 6px 20px oklch(0.4 0.1 65 / 0.35)',
            cursor: 'pointer',
          }}>Contactar</button>
        </div>
      </div>

      {/* hero copy */}
      <div style={{ position: 'relative', zIndex: 2, padding: '64px 56px 0' }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          padding: '7px 14px', borderRadius: 999,
          background: 'oklch(0.45 0.1 65 / 0.15)',
          border: '1px solid oklch(0.6 0.13 65 / 0.3)',
          marginBottom: 22,
        }}>
          <span style={{
            width: 7, height: 7, borderRadius: '50%', background: FO_GOLD_HEADER,
          }} />
          <span style={{
            fontSize: 11, color: 'oklch(0.92 0.02 80 / 0.9)',
            fontWeight: 500, letterSpacing: '0.04em',
          }}>{tag}</span>
        </div>
        <h1 style={{
          fontFamily: '"Instrument Serif", serif',
          fontSize: 78, fontWeight: 400, color: FO_CREAM_HEADER,
          margin: 0, lineHeight: 0.95, letterSpacing: '-0.02em',
          maxWidth: 820,
        }}>
          {title}
        </h1>
      </div>
    </div>
  );
}

window.MockHeader = MockHeader;
