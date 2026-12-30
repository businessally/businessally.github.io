import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';

type Depth = 'far' | 'mid' | 'near';

type Chapter = {
  id: string;
  navLabel: string;
  kicker: string;
  title: string;
  copy: string;
  far: string;
  mid: string;
  align: 'left' | 'right';
  nearVariant: 'cover' | 'arch' | 'right-fronds' | 'nocturne';
  accent: string;
};

const chapters: Chapter[] = [
  {
    id: 'cassowary-hero',
    navLabel: 'Inicio',
    kicker: 'Agencia Digital · Selva & Código',
    title: 'Cassowary\nDigital',
    copy: 'Webs 3D, automatización e IA desde el trópico.',
    far: '/manus-storage/public/s1-scene_658dde69.webp',
    mid: '/manus-storage/public/s1-mid_cc6de856.webp',
    align: 'left',
    nearVariant: 'cover',
    accent: '#1d63dc',
  },
  {
    id: 'webs-3d',
    navLabel: 'Webs 3D',
    kicker: '02 · Webs Corporativas & 3D',
    title: 'Profundidad\nque cautiva',
    copy: 'Creamos páginas web 3D para empresas que convierten cada visita en una experiencia viva.',
    far: '/manus-storage/public/s2-scene_188c7ffa.webp',
    mid: '/manus-storage/public/s2-mid_f9826104.webp',
    align: 'right',
    nearVariant: 'arch',
    accent: '#f2b949',
  },
  {
    id: 'automatizacion',
    navLabel: 'Flujos & Tiendas',
    kicker: '03 · Automatización & E-Commerce',
    title: 'Flujos\nsin fricción',
    copy: 'Automatizamos procesos empresariales y lanzamos tiendas online rápidas que escalan contigo.',
    far: '/manus-storage/public/s3-scene_bd14f482.webp',
    mid: '/manus-storage/public/s3-mid_9f1575bb.webp',
    align: 'left',
    nearVariant: 'right-fronds',
    accent: '#f05a42',
  },
  {
    id: 'agentes-ia',
    navLabel: 'Agentes IA',
    kicker: '04 · Agentes de IA & Voz',
    title: 'Inteligencia\nque responde',
    copy: 'Agentes de IA y asistentes telefónicos 24/7 integrados en tu negocio.',
    far: '/manus-storage/public/s4-scene_597d96ae.webp',
    mid: '/manus-storage/public/s4-mid_ffe42869.webp',
    align: 'right',
    nearVariant: 'nocturne',
    accent: '#2fd6b5',
  },
];

const SERVICES = [
  'Web Corporativa / 3D Parallax',
  'Automatización de Flujos de Trabajo',
  'Tienda Online / E-Commerce',
  'Agente de IA / Agente Telefónico',
];

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return diagonal ? (
    <svg aria-hidden="true" viewBox="0 0 18 18" fill="none">
      <path d="M4 14 14 4M5 4h9v9" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  ) : (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
      <path d="M3 10h13m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function CassowaryMark() {
  return (
    <svg className="cassowary-mark" viewBox="0 0 36 36" aria-hidden="true">
      <path d="M12 31 C11 23 14 16 19 12 C21 6 17 3 13 5 C17 7 17 10 15 13 C10 17 8 24 9 31 Z" fill="#1d63dc" />
      <path d="M18 12 C21 7 26 6 27 11 C24 13 21 13 19 15 Z" fill="#f2b949" />
      <path d="M16 20 C16 24 14 27 15 30 C17 27 18 24 18 20 Z" fill="#f05a42" />
      <circle cx="22" cy="14" r="1.4" fill="#fbf3e4" />
    </svg>
  );
}

function NearFoliage({ variant }: { variant: Chapter['nearVariant'] }) {
  if (variant === 'cover') {
    return (
      <svg className="near-svg near-cover" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="leafDark" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0a2822" />
            <stop offset="100%" stopColor="#04120f" />
          </linearGradient>
          <linearGradient id="leafEmerald" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor="#0e3b2e" />
            <stop offset="100%" stopColor="#1b5e43" />
          </linearGradient>
        </defs>
        {/* Bottom-left monstera & fern fronds that overlap the lower-left cover title for real Z-sandwich */}
        <g className="sway-slow">
          <path d="M-40 940 C20 740 120 620 280 545 C255 615 215 670 165 715 C235 680 305 675 355 695 C270 740 200 795 160 855 C235 815 305 810 385 835 C295 885 210 925 140 945 Z" fill="url(#leafDark)" opacity="0.94" />
          <path d="M-20 920 C60 810 155 745 265 715 C215 765 180 815 155 865 C225 835 280 835 335 860 C255 895 185 925 120 945 Z" fill="url(#leafEmerald)" opacity="0.88" />
        </g>
        {/* Top-right hanging lianas & palm tips */}
        <g className="sway-alt">
          <path d="M1260 -20 C1340 85 1435 160 1640 215 L1640 -20 Z" fill="url(#leafDark)" opacity="0.9" />
          <path d="M1380 -10 C1370 120 1395 220 1445 295" stroke="#184e3b" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M1480 -10 C1465 95 1485 190 1520 265" stroke="#11382b" strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      </svg>
    );
  }
  if (variant === 'arch') {
    return (
      <svg className="near-svg near-arch" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="archGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#071f1b" />
            <stop offset="100%" stopColor="#0e3a2f" />
          </linearGradient>
        </defs>
        <g className="sway-slow">
          <path d="M-40 -20 L420 -20 C310 90 210 175 150 280 C215 245 275 235 320 250 C215 315 145 415 120 540 C175 495 230 480 280 495 C185 570 135 675 145 795 C200 745 255 735 310 760 C225 815 180 870 165 925 L-40 925 Z" fill="url(#archGrad)" opacity="0.9" />
        </g>
      </svg>
    );
  }
  if (variant === 'right-fronds') {
    return (
      <svg className="near-svg near-right" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
        <g className="sway-alt">
          <path d="M1640 930 L1220 930 C1285 830 1355 765 1435 725 C1365 730 1305 745 1255 775 C1315 675 1395 605 1485 570 C1410 570 1345 585 1295 615 C1365 505 1465 425 1640 375 Z" fill="#09271f" opacity="0.92" />
          <path d="M1620 -20 L1320 -20 C1395 65 1475 135 1620 190 Z" fill="#0d3528" opacity="0.86" />
        </g>
      </svg>
    );
  }
  return (
    <svg className="near-svg near-nocturne" viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">
      <g className="sway-slow">
        <path d="M-30 930 L340 930 C275 830 215 765 145 720 C210 725 265 745 315 775 C265 675 190 605 105 565 C175 565 235 585 280 615 C220 515 135 450 -30 410 Z" fill="#05101b" opacity="0.92" />
        <path d="M-20 -20 L260 -20 C190 65 110 130 -20 185 Z" fill="#081726" opacity="0.88" />
      </g>
    </svg>
  );
}

function TropicalBirdsOverlay({ activeChapter }: { activeChapter: number }) {
  return (
    <div className="living-birds" aria-hidden="true">
      {/* Scarlet & Gold Macaw gliding across the canopy */}
      <svg className="bird-actor bird-macaw" viewBox="0 0 140 90">
        <g className="wing-flap">
          <path d="M62 42 C42 12 18 6 6 20 C24 28 38 38 54 46 Z" fill="#f05a42" />
          <path d="M56 44 C40 22 24 20 14 28 C28 33 42 40 52 46 Z" fill="#f2b949" />
        </g>
        <path d="M52 46 C68 38 88 38 102 45 C88 52 72 54 56 50 Z" fill="#d93b2b" />
        <path d="M54 48 L10 68 L22 72 L58 51 Z" fill="#1d63dc" />
        <path d="M98 42 C108 40 116 44 114 52 C108 50 104 49 100 50 Z" fill="#fbf3e4" />
        <path d="M111 44 C118 45 121 50 117 55 C113 52 111 49 111 44 Z" fill="#23282e" />
        <circle cx="105" cy="45" r="1.4" fill="#101818" />
      </svg>

      {/* Iridescent Hummingbird hovering & darting */}
      <svg className={`bird-actor bird-hummingbird ${activeChapter >= 2 ? 'is-luminous' : ''}`} viewBox="0 0 90 70">
        <g className="wing-flutter">
          <path d="M40 34 C28 10 12 8 6 18 C18 25 28 30 37 36 Z" fill="#2fd6b5" opacity="0.88" />
          <path d="M44 33 C36 14 24 12 18 20 C27 26 35 30 41 35 Z" fill="#1d63dc" opacity="0.85" />
        </g>
        <path d="M36 37 C46 31 58 32 64 38 C56 44 46 45 38 41 Z" fill="#169873" />
        <path d="M37 39 L16 52 L24 54 L41 41 Z" fill="#0d5247" />
        <path d="M63 36 L82 32 L64 39 Z" fill="#f2b949" />
        <circle cx="58" cy="36" r="1.2" fill="#fbf3e4" />
      </svg>

      {/* Blue Morpho Butterflies */}
      <svg className="bird-actor bird-morpho-1" viewBox="0 0 60 50">
        <g className="butterfly-wings">
          <path d="M30 26 C18 6 4 8 6 22 C10 30 22 30 30 27 Z" fill="#1d63dc" />
          <path d="M30 26 C42 6 56 8 54 22 C50 30 38 30 30 27 Z" fill="#3b8cff" />
          <path d="M30 27 C20 28 10 36 16 42 C22 44 28 36 30 28 Z" fill="#184fb8" />
          <path d="M30 27 C40 28 50 36 44 42 C38 44 32 36 30 28 Z" fill="#2673eb" />
        </g>
        <line x1="30" y1="18" x2="30" y2="36" stroke="#081816" strokeWidth="2" strokeLinecap="round" />
      </svg>

      <svg className="bird-actor bird-morpho-2" viewBox="0 0 60 50">
        <g className="butterfly-wings">
          <path d="M30 26 C18 6 4 8 6 22 C10 30 22 30 30 27 Z" fill="#2fd6b5" />
          <path d="M30 26 C42 6 56 8 54 22 C50 30 38 30 30 27 Z" fill="#5ce8cc" />
        </g>
        <line x1="30" y1="18" x2="30" y2="35" stroke="#081816" strokeWidth="2" strokeLinecap="round" />
      </svg>

      {/* Tropical Canopy Fireflies / Golden Pollen */}
      <span className="firefly f1" />
      <span className="firefly f2" />
      <span className="firefly f3" />
      <span className="firefly f4" />
      <span className="firefly f5" />
      <span className="firefly f6" />
    </div>
  );
}

export default function App() {
  const storyRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [progress, setProgress] = useState(0);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);
  const [coverReady, setCoverReady] = useState(false);

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactService, setContactService] = useState(SERVICES[0]);
  const [contactMessage, setContactMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [contactError, setContactError] = useState('');
  const [contactRef, setContactRef] = useState<string | null>(null);

  const forcedProgress = useRef<number | null>(null);
  const screenshotMode = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rawProgress = params.get('p');
    const parsed = rawProgress === null ? null : Number(rawProgress);
    forcedProgress.current = parsed !== null && Number.isFinite(parsed) ? clamp(parsed) : null;
    screenshotMode.current = params.get('screenshot') === '1';
    const forcedReduced = params.get('reducedMotion') === '1';
    document.body.classList.toggle('screenshot-mode', screenshotMode.current);
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setReducedMotion(forcedReduced || media.matches);
    updateMotion();
    media.addEventListener('change', updateMotion);
    return () => media.removeEventListener('change', updateMotion);
  }, []);

  useEffect(() => {
    const images = Array.from(document.querySelectorAll<HTMLImageElement>('.parallax-scene.is-cover img'));
    let active = true;
    const finish = () => { if (active) setCoverReady(true); };
    const check = () => {
      if (images.length > 0 && images.every((image) => image.complete && image.naturalWidth > 0)) finish();
    };
    images.forEach((image) => {
      image.addEventListener('load', check);
      image.addEventListener('error', finish);
    });
    check();
    const timeout = window.setTimeout(finish, 4500);
    return () => {
      active = false;
      window.clearTimeout(timeout);
      images.forEach((image) => {
        image.removeEventListener('load', check);
        image.removeEventListener('error', finish);
      });
    };
  }, []);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const story = storyRef.current;
        const maxScroll = Math.max(1, (story?.offsetHeight ?? window.innerHeight * chapters.length) - window.innerHeight);
        const next = forcedProgress.current ?? clamp(window.scrollY / maxScroll);
        setProgress(next);
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  useEffect(() => {
    if (reducedMotion || screenshotMode.current || !window.matchMedia('(pointer: fine)').matches) return;
    const onMove = (event: PointerEvent) => {
      setPointer({
        x: clamp((event.clientX / window.innerWidth - 0.5) * 2, -1, 1),
        y: clamp((event.clientY / window.innerHeight - 0.5) * 2, -1, 1),
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reducedMotion]);

  const jumpToChapter = (index: number) => {
    const track = storyRef.current;
    if (!track) return;
    const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
    const targetProgress = index === 0 ? 0 : Math.min(1, (index + 0.12) / chapters.length);
    window.scrollTo({
      top: maxScroll * targetProgress,
      behavior: reducedMotion ? 'instant' : 'smooth',
    });
  };

  const openContact = () => {
    setContactError('');
    setContactRef(null);
    dialogRef.current?.showModal();
  };

  const submitContact = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setContactError('');
    void (async () => {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName,
          email: contactEmail,
          service: contactService,
          message: contactMessage,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        reference?: string;
        message?: string;
      };
      if (!response.ok || !payload.ok || !payload.reference) {
        throw new Error(payload.message ?? 'No pudimos enviar tu solicitud. Inténtalo de nuevo.');
      }
      setContactRef(payload.reference);
    })()
      .catch((error: unknown) => {
        setContactError(error instanceof Error ? error.message : 'Error al enviar la solicitud.');
      })
      .finally(() => setSubmitting(false));
  };

  const activeChapterIndex = Math.min(chapters.length - 1, Math.floor(progress * chapters.length));

  const planeStyle = (depth: Depth, index: number): CSSProperties => {
    const local = clamp((progress - index / chapters.length) * chapters.length);
    const scale =
      depth === 'far'
        ? 1.06 + local * 0.08
        : depth === 'mid'
          ? 1.0 + local * 0.24
          : 1.0 + local * 0.52;
    const spread = depth === 'far' ? 0.5 : depth === 'mid' ? 1.3 : 3.2;
    const drift = depth === 'far' ? -0.6 : depth === 'mid' ? 1.2 : 2.5;
    const x = pointer.x * spread;
    const y = pointer.y * spread * 0.7 - local * drift;
    const nearOrigins = ['0% 100%', '0% 50%', '100% 100%', '0% 100%'];
    const midOrigins = ['75% 100%', '25% 100%', '85% 60%', '25% 100%'];
    const origin = depth === 'far' ? '50% 50%' : depth === 'mid' ? midOrigins[index] : nearOrigins[index];
    return {
      transform: `translate3d(${x}%, ${y}%, 0) scale(${scale})`,
      transformOrigin: origin,
      willChange: screenshotMode.current || reducedMotion ? 'auto' : 'transform',
    };
  };

  const coverCopyOpacity =
    smoothstep(0.035, 0.1, progress) === 0 ? 1 : 1 - smoothstep(0.18, 0.24, progress);

  return (
    <>
      {!coverReady && (
        <div className="boot-screen" role="status">
          <CassowaryMark />
          <span>Despertando la selva</span>
        </div>
      )}

      <div className="experience">
        <div className="parallax-stage" aria-label="Experiencia interactiva de selva tropical Cassowary">
          <div className="scene-stack">
            {chapters.map((chapter, index) => {
              const start = index / chapters.length;
              const end = (index + 1) / chapters.length;
              const fadeIn = index === 0 ? 1 : smoothstep(start - 0.035, start + 0.045, progress);
              const fadeOut =
                index === chapters.length - 1 ? 1 : 1 - smoothstep(end - 0.045, end + 0.035, progress);
              const opacity = fadeIn * fadeOut;
              const cover = index === 0;
              const visible = opacity > 0.002;
              return (
                <div
                  className={`parallax-scene ${cover ? 'is-cover' : ''}`}
                  key={chapter.id}
                  style={{ opacity, visibility: visible ? 'visible' : 'hidden' }}
                >
                  <img
                    className="depth-plane plane-far"
                    src={chapter.far}
                    style={planeStyle('far', index)}
                    alt=""
                    fetchPriority={index === 0 ? 'high' : 'auto'}
                  />
                  {cover && (
                    <div
                      className="cover-copy cover-sandwiched"
                      style={{
                        opacity: coverCopyOpacity,
                        visibility: coverCopyOpacity > 0.002 ? 'visible' : 'hidden',
                        pointerEvents: coverCopyOpacity > 0.002 ? 'auto' : 'none',
                      }}
                    >
                      <span className="cover-kicker">{chapter.kicker}</span>
                      <h1>
                        {chapter.title.split('\n').map((line) => (
                          <span key={line}>{line}</span>
                        ))}
                      </h1>
                      <p className="cover-deck">{chapter.copy}</p>
                      <button className="text-link cover-link" onClick={() => jumpToChapter(1)}>
                        Explorar la selva <Arrow />
                      </button>
                    </div>
                  )}
                  <img
                    className="depth-plane plane-mid"
                    src={chapter.mid}
                    style={planeStyle('mid', index)}
                    alt=""
                  />
                  <div className="depth-plane plane-near" style={planeStyle('near', index)}>
                    <NearFoliage variant={chapter.nearVariant} />
                  </div>
                </div>
              );
            })}
            <TropicalBirdsOverlay activeChapter={activeChapterIndex} />
          </div>

          <div className="copy-overlay">
            {chapters.slice(1).map((chapter, idx) => {
              const index = idx + 1;
              const start = index / chapters.length;
              const end = (index + 1) / chapters.length;
              const fadeIn = smoothstep(start - 0.01, start + 0.05, progress);
              const fadeOut = index === chapters.length - 1 ? 1 : 1 - smoothstep(end - 0.06, end, progress);
              const copyOpacity = fadeIn * fadeOut;
              const visible = copyOpacity > 0.002;
              return (
                <article
                  className={`chapter-copy chapter-copy-${chapter.align}`}
                  key={`copy-${chapter.id}`}
                  style={{
                    opacity: copyOpacity,
                    visibility: visible ? 'visible' : 'hidden',
                    pointerEvents: visible ? 'auto' : 'none',
                  }}
                >
                  <span className="eyebrow">
                    <i />
                    {chapter.kicker}
                  </span>
                  <h2>
                    {chapter.title.split('\n').map((line) => (
                      <span key={line}>{line}</span>
                    ))}
                  </h2>
                  <p>{chapter.copy}</p>
                  {index === chapters.length - 1 && (
                    <button className="ticket-cta" onClick={openContact}>
                      Iniciar proyecto <Arrow />
                    </button>
                  )}
                </article>
              );
            })}
          </div>

          <header
            className="site-header"
            style={{
              opacity: smoothstep(0.02, 0.09, progress),
              visibility: progress > 0.04 ? 'visible' : 'hidden',
              pointerEvents: progress > 0.04 ? 'auto' : 'none',
            }}
          >
            <a
              className="wordmark"
              href="#top"
              onClick={(event) => {
                event.preventDefault();
                jumpToChapter(0);
              }}
              aria-label="Cassowary, volver al inicio"
            >
              <CassowaryMark />
              <span>
                CASSOWARY <em>STUDIO</em>
              </span>
            </a>
            <nav aria-label="Navegación principal">
              {chapters.map((chapter, index) => (
                <button
                  key={chapter.id}
                  className={activeChapterIndex === index ? 'is-active' : ''}
                  onClick={() => jumpToChapter(index)}
                >
                  {chapter.navLabel}
                </button>
              ))}
              <button className="header-reserve" onClick={openContact}>
                <span>Hablemos</span>
                <Arrow diagonal />
              </button>
            </nav>
          </header>

          <div
            className="chapter-indicator"
            style={{ opacity: smoothstep(0.02, 0.09, progress) }}
            aria-live="polite"
          >
            <span>0{activeChapterIndex + 1}</span>
            <span className="indicator-line">
              <i style={{ transform: `scaleX(${Math.max(0.04, progress)})` }} />
            </span>
            <span>0{chapters.length}</span>
          </div>

          {progress < 0.045 && (
            <button
              className="scroll-cue"
              onClick={() => jumpToChapter(1)}
              aria-label="Desliza para explorar la selva"
            >
              <span>DESLIZA</span>
              <i>
                <b />
              </i>
            </button>
          )}
        </div>
      </div>

      {/* Mobile tropical vertical experience */}
      <section className="mobile-chapters" aria-label="Servicios de Cassowary">
        {chapters.slice(1).map((chapter, index) => (
          <article
            className="mobile-story"
            key={chapter.id}
            style={{
              backgroundImage: `linear-gradient(180deg, rgba(6,20,18,.15) 0%, rgba(6,20,18,.9) 100%), url("${chapter.far}")`,
            }}
          >
            <img className="mobile-mid-bird" src={chapter.mid} alt="" />
            <div className="mobile-story-content">
              <span className="eyebrow">
                <i />
                {chapter.kicker}
              </span>
              <h2>
                {chapter.title.split('\n').map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </h2>
              <p>{chapter.copy}</p>
              {index === chapters.length - 2 && (
                <button className="ticket-cta" onClick={openContact}>
                  Iniciar proyecto <Arrow />
                </button>
              )}
            </div>
          </article>
        ))}
      </section>

      <div id="top" className="story-track" ref={storyRef} aria-label="Recorrido interactivo Cassowary">
        {chapters.map((chapter) => (
          <section className="story-beat" key={chapter.id} aria-label={chapter.title.replace('\n', ' ')} />
        ))}
      </div>

      <dialog
        className="contact-dialog"
        ref={dialogRef}
        onClose={() => {
          setContactError('');
          setContactRef(null);
        }}
        aria-labelledby="contact-title"
      >
        {!contactRef ? (
          <form onSubmit={submitContact}>
            <div className="dialog-topline">
              <span>
                <CassowaryMark /> CASSOWARY · NUEVO PROYECTO
              </span>
              <button
                type="button"
                className="dialog-close"
                onClick={() => dialogRef.current?.close()}
                aria-label="Cerrar ventana de contacto"
              >
                ×
              </button>
            </div>
            <h2 id="contact-title">
              Da vida a tu<br />
              <em>próximo proyecto.</em>
            </h2>
            <label className="field-label" htmlFor="contact-service">
              ¿Qué construimos juntos?
            </label>
            <select
              id="contact-service"
              value={contactService}
              onChange={(event) => setContactService(event.target.value)}
            >
              {SERVICES.map((service) => (
                <option key={service} value={service}>
                  {service}
                </option>
              ))}
            </select>

            <label className="field-label" htmlFor="contact-name">
              Tu nombre
            </label>
            <input
              className="contact-input"
              id="contact-name"
              type="text"
              required
              minLength={2}
              placeholder="Ej. Laura Méndez"
              value={contactName}
              onChange={(event) => setContactName(event.target.value)}
            />

            <label className="field-label" htmlFor="contact-email">
              Correo electrónico
            </label>
            <input
              className="contact-input"
              id="contact-email"
              type="email"
              required
              placeholder="tu@empresa.com"
              value={contactEmail}
              onChange={(event) => setContactEmail(event.target.value)}
            />

            <label className="field-label" htmlFor="contact-message">
              Cuéntanos brevemente
            </label>
            <textarea
              className="contact-textarea"
              id="contact-message"
              rows={3}
              placeholder="Web 3D, automatización, tienda online o agente de IA..."
              value={contactMessage}
              onChange={(event) => setContactMessage(event.target.value)}
            />

            {contactError && (
              <p className="contact-error" role="alert">
                {contactError}
              </p>
            )}

            <button className="confirm-button" type="submit" disabled={submitting}>
              {submitting ? 'Enviando...' : 'Enviar solicitud'} <Arrow />
            </button>
          </form>
        ) : (
          <div className="confirmation-view">
            <button
              type="button"
              className="dialog-close"
              onClick={() => dialogRef.current?.close()}
              aria-label="Cerrar confirmación"
            >
              ×
            </button>
            <div className="confirmation-seal">
              <CassowaryMark />
            </div>
            <h2 id="contact-title">
              Mensaje<br />
              <em>recibido.</em>
            </h2>
            <div className="confirmation-ticket">
              <span>REFERENCIA DE PROYECTO</span>
              <strong>{contactRef}</strong>
              <small>{contactService}</small>
            </div>
            <p className="confirmation-note">
              Gracias, {contactName}. Nuestro equipo revisará tu idea y te contactará muy pronto.
            </p>
            <button className="confirm-button" onClick={() => dialogRef.current?.close()}>
              Volver a la selva <Arrow />
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
