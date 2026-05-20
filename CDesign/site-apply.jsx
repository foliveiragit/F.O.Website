// Logo 01 applied across surfaces: mobile nav, footer, light variant,
// business card, email signature, favicon preview.

const SA_BG = 'oklch(0.18 0.01 250)';
const SA_GOLD = 'oklch(0.78 0.14 75)';
const SA_GOLD_DEEP = 'oklch(0.68 0.15 65)';
const SA_CREAM = 'oklch(0.96 0.01 80)';
const SA_DIM = 'oklch(0.72 0.01 80 / 0.55)';

// The chosen wordmark — exposed at multiple scales / inverted variants
function Wordmark({ scale = 1, inverted = false, compact = false }) {
  const fg = inverted ? 'oklch(0.18 0.01 250)' : SA_CREAM;
  if (compact) {
    return (
      <div style={{
        display: 'flex', alignItems: 'baseline',
        fontFamily: '"Space Grotesk", sans-serif',
        fontWeight: 300, fontSize: 22 * scale, letterSpacing: '-0.02em',
        color: fg, lineHeight: 1,
      }}>
        <span>f</span>
        <span style={{
          display: 'inline-block',
          width: 4 * scale, height: 4 * scale, borderRadius: '50%',
          background: SA_GOLD, margin: `0 ${5 * scale}px ${2 * scale}px`,
        }} />
        <span style={{ fontWeight: 500 }}>o</span>
      </div>
    );
  }
  return (
    <div style={{
      display: 'flex', alignItems: 'baseline',
      fontFamily: '"Space Grotesk", sans-serif',
      fontWeight: 300, fontSize: 22 * scale, letterSpacing: '-0.02em',
      color: fg, lineHeight: 1,
    }}>
      <span>fernando</span>
      <span style={{
        display: 'inline-block',
        width: 4 * scale, height: 4 * scale, borderRadius: '50%',
        background: SA_GOLD, margin: `0 ${8 * scale}px ${2 * scale}px`,
      }} />
      <span style={{ fontWeight: 500 }}>oliveira</span>
    </div>
  );
}

// ─── Mobile header ────────────────────────────────────────────────────────
function MobileHeader() {
  return (
    <div style={{
      position: 'relative', width: '100%', height: '100%', background: SA_BG,
      fontFamily: '"Space Grotesk", sans-serif', overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: 'url(https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?q=90&w=1400&auto=format&fit=crop)',
        backgroundSize: 'cover', backgroundPosition: 'center',
      }} />
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(180deg, oklch(0.18 0.01 250 / 0.7), oklch(0.18 0.01 250 / 0.95))',
      }} />
      <div style={{
        position: 'relative', display: 'flex', justifyContent: 'space-between',
        alignItems: 'center', padding: '20px 22px',
        borderBottom: '1px solid oklch(0.55 0.13 65 / 0.18)',
      }}>
        <Wordmark scale={0.78} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <div style={{ width: 22, height: 1.5, background: SA_CREAM }} />
          <div style={{ width: 22, height: 1.5, background: SA_CREAM }} />
        </div>
      </div>
      <div style={{ position: 'relative', padding: '32px 22px 0' }}>
        <div style={{
          fontFamily: '"Instrument Serif", serif', fontSize: 40, color: SA_CREAM,
          lineHeight: 0.95, letterSpacing: '-0.02em',
        }}>A próxima casa<br/>começa aqui.</div>
      </div>
    </div>
  );
}

// ─── Footer ──────────────────────────────────────────────────────────────
function Footer() {
  return (
    <div style={{
      width: '100%', height: '100%', background: SA_BG,
      fontFamily: '"Space Grotesk", sans-serif',
      padding: '48px 56px 28px', boxSizing: 'border-box',
      display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      position: 'relative', overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(ellipse at 50% 120%, oklch(0.55 0.13 65 / 0.18), transparent 60%)',
      }} />
      <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 48 }}>
        <div>
          <Wordmark scale={1} />
          <p style={{
            fontSize: 12, color: SA_DIM, marginTop: 18, lineHeight: 1.6, maxWidth: 280,
          }}>Consultoria imobiliária e financeira no Porto. 8 anos a acompanhar famílias do início ao fim.</p>
        </div>
        {[
          ['Serviços', ['Crédito Habitação', 'Crédito Consolidado', 'Seguros', 'Mediação']],
          ['Sobre', ['Equipa', 'Testemunhos', 'Imóveis']],
          ['Contacto', ['(+351) 932 773 324', 'foliveira.kcasa@gmail.com', 'Baguim do Monte']],
        ].map(([h, items]) => (
          <div key={h}>
            <div style={{
              fontSize: 10, letterSpacing: '0.24em', textTransform: 'uppercase',
              color: SA_GOLD, marginBottom: 14, fontWeight: 500,
            }}>{h}</div>
            {items.map(it => (
              <div key={it} style={{ fontSize: 12, color: SA_DIM, marginBottom: 8 }}>{it}</div>
            ))}
          </div>
        ))}
      </div>
      <div style={{
        position: 'relative', display: 'flex', justifyContent: 'space-between',
        paddingTop: 20, borderTop: '1px solid oklch(0.55 0.13 65 / 0.12)',
        fontSize: 11, color: SA_DIM,
      }}>
        <div>© 2026 Fernando Oliveira · KCasa</div>
        <div>Intermediário de Crédito · BdP nº 4922</div>
      </div>
    </div>
  );
}

// ─── Light / inverted variant ────────────────────────────────────────────
function LightSurface() {
  return (
    <div style={{
      width: '100%', height: '100%', background: SA_CREAM,
      fontFamily: '"Space Grotesk", sans-serif',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 56px', boxSizing: 'border-box',
    }}>
      <Wordmark scale={1} inverted />
      <div style={{ display: 'flex', gap: 36, alignItems: 'center' }}>
        {['Serviços','Sobre','Testemunhos','Contacto'].map(m => (
          <span key={m} style={{ fontSize: 13, fontWeight: 500, color: 'oklch(0.3 0.01 250 / 0.7)' }}>{m}</span>
        ))}
        <button style={{
          background: SA_BG, color: SA_CREAM, border: 'none',
          padding: '10px 22px', borderRadius: 999, fontFamily: 'inherit',
          fontWeight: 600, fontSize: 13,
        }}>Contactar</button>
      </div>
    </div>
  );
}

// ─── Business card front ─────────────────────────────────────────────────
function BusinessCard() {
  return (
    <div style={{
      width: '100%', height: '100%', display: 'flex',
      alignItems: 'center', justifyContent: 'center',
      background: '#e8e4dc', padding: 40, boxSizing: 'border-box',
    }}>
      <div style={{
        width: 420, height: 240, background: SA_BG, borderRadius: 6,
        boxShadow: '0 20px 50px rgba(0,0,0,0.25), 0 4px 12px rgba(0,0,0,0.15)',
        padding: '34px 32px', boxSizing: 'border-box',
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        fontFamily: '"Space Grotesk", sans-serif', position: 'relative', overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', top: -40, right: -40, width: 140, height: 140,
          borderRadius: '50%', background: 'radial-gradient(circle, oklch(0.55 0.13 65 / 0.25), transparent 70%)',
        }} />
        <Wordmark scale={0.85} />
        <div style={{ position: 'relative' }}>
          <div style={{ fontSize: 14, color: SA_CREAM, fontWeight: 500, marginBottom: 2 }}>Fernando Oliveira</div>
          <div style={{ fontSize: 10, color: SA_GOLD, letterSpacing: '0.22em', textTransform: 'uppercase', marginBottom: 18 }}>Consultor Imobiliário · Porto</div>
          <div style={{ fontSize: 11, color: SA_DIM, lineHeight: 1.7 }}>
            (+351) 932 773 324<br/>
            foliveira.kcasa@gmail.com
          </div>
        </div>
      </div>
      <div style={{
        width: 420, height: 240, background: SA_CREAM, borderRadius: 6,
        boxShadow: '0 20px 50px rgba(0,0,0,0.18), 0 4px 12px rgba(0,0,0,0.1)',
        marginLeft: 24, padding: 32, boxSizing: 'border-box',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        position: 'relative',
      }}>
        <div style={{
          width: 6, height: 6, borderRadius: '50%', background: SA_GOLD,
        }} />
      </div>
    </div>
  );
}

// ─── Email signature ─────────────────────────────────────────────────────
function EmailSig() {
  return (
    <div style={{
      width: '100%', height: '100%', background: '#fafaf8',
      fontFamily: '"Space Grotesk", sans-serif', padding: 32, boxSizing: 'border-box',
      display: 'flex', flexDirection: 'column', justifyContent: 'center',
    }}>
      <div style={{
        fontSize: 11, color: 'oklch(0.4 0.01 250 / 0.6)', marginBottom: 16,
        fontStyle: 'italic',
      }}>Cumprimentos,</div>
      <Wordmark scale={0.9} inverted />
      <div style={{
        marginTop: 14, paddingTop: 14, borderTop: '1px solid oklch(0.5 0.01 250 / 0.2)',
        fontSize: 11, color: 'oklch(0.4 0.01 250 / 0.75)', lineHeight: 1.8,
        display: 'flex', gap: 22, alignItems: 'center', flexWrap: 'wrap',
      }}>
        <span style={{ fontWeight: 600, color: 'oklch(0.25 0.01 250)' }}>Fernando Oliveira</span>
        <span>Consultor Imobiliário · KCasa</span>
        <span>(+351) 932 773 324</span>
        <span>foliveira.kcasa@gmail.com</span>
      </div>
      <div style={{
        marginTop: 10, fontSize: 9, letterSpacing: '0.2em', textTransform: 'uppercase',
        color: 'oklch(0.5 0.01 250 / 0.45)',
      }}>Intermediário de Crédito · BdP nº 4922</div>
    </div>
  );
}

// ─── Favicon preview — shows the mark at real sizes ─────────────────────
function FaviconSet() {
  const Tile = ({ size, label, bg = SA_BG }) => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <div style={{
        width: size, height: size, borderRadius: size * 0.22, background: bg,
        display: 'flex', alignItems: 'baseline', justifyContent: 'center',
        fontFamily: '"Space Grotesk", sans-serif',
        boxShadow: '0 6px 18px rgba(0,0,0,0.18)',
      }}>
        <span style={{
          fontSize: size * 0.5, fontWeight: 300, color: SA_CREAM,
          letterSpacing: '-0.04em', lineHeight: 1,
        }}>f</span>
        <span style={{
          display: 'inline-block', width: size * 0.05, height: size * 0.05,
          borderRadius: '50%', background: SA_GOLD,
          margin: `0 ${size * 0.025}px ${size * 0.08}px`,
        }} />
        <span style={{
          fontSize: size * 0.5, fontWeight: 500, color: SA_CREAM,
          letterSpacing: '-0.04em', lineHeight: 1,
        }}>o</span>
      </div>
      <div style={{
        fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase',
        color: 'rgba(40,30,20,0.55)', fontFamily: '"Space Grotesk", sans-serif',
      }}>{label}</div>
    </div>
  );
  return (
    <div style={{
      width: '100%', height: '100%', background: '#e8e4dc',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      gap: 56, padding: 40, boxSizing: 'border-box',
    }}>
      <Tile size={128} label="App icon · 128" />
      <Tile size={64} label="Touch · 64" />
      <Tile size={32} label="Favicon · 32" />
      <Tile size={16} label="Tab · 16" />
      <div style={{ width: 1, height: 80, background: 'rgba(0,0,0,0.08)' }} />
      {/* Browser tab mockup */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '8px 14px', borderRadius: '8px 8px 0 0',
          background: '#fafaf8', boxShadow: '0 -2px 8px rgba(0,0,0,0.06)',
          fontFamily: '"Space Grotesk", sans-serif',
        }}>
          <div style={{
            width: 16, height: 16, borderRadius: 3.5, background: SA_BG,
            display: 'flex', alignItems: 'baseline', justifyContent: 'center',
            fontSize: 8, color: SA_CREAM,
          }}>
            <span style={{ fontWeight: 300 }}>f</span>
            <span style={{ display: 'inline-block', width: 1.5, height: 1.5, borderRadius: '50%', background: SA_GOLD, margin: '0 0.5px 1px' }} />
            <span style={{ fontWeight: 500 }}>o</span>
          </div>
          <span style={{ fontSize: 11, color: 'rgba(40,30,20,0.75)' }}>Fernando Oliveira — Consultoria Imobiliária</span>
          <span style={{ fontSize: 12, color: 'rgba(40,30,20,0.4)', marginLeft: 8 }}>×</span>
        </div>
        <div style={{
          fontSize: 10, letterSpacing: '0.2em', textTransform: 'uppercase',
          color: 'rgba(40,30,20,0.55)', fontFamily: '"Space Grotesk", sans-serif',
        }}>In a browser tab</div>
      </div>
    </div>
  );
}

Object.assign(window, {
  Wordmark, MobileHeader, Footer, LightSurface, BusinessCard, EmailSig, FaviconSet,
});
