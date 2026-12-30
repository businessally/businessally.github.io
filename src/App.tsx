import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import eventConfig from '../shared/event-config.json';

type Depth = 'far' | 'mid' | 'near';
type Chapter = {
  id: string;
  title: string;
  kicker: string;
  copy: string;
  far: string;
  mid: string;
  near: string;
  align: 'left' | 'right';
};
type ExhibitDate = {
  iso: string;
  weekday: string;
  day: string;
  label: string;
  note: string;
};
type AvailableSlot = { date: string; time: string; capacity: number; remaining: number };
type BookingMode = 'preview' | 'live';
type BookingChallenge = {
  bookingMode: BookingMode;
  challengeId: string;
  salt: string;
  difficulty: number;
  expiresAtMs: number;
  signature: string;
};
type BookingConfirmation = {
  date: ExhibitDate;
  time: string;
  party: number;
  reference: string;
  previewOnly: boolean;
  expiresAt: string | null;
};

const chapters: Chapter[] = [
  {
    id: 'last-stop',
    title: 'The Nocturne\nTramway',
    kicker: 'A midnight exhibition · Hong Kong, 1970s',
    copy: 'Take the long way home through a city that glows after dark. One little tram, a thousand lit windows, and nowhere else to be.',
    far: '/manus-storage/public/s1-scene_8b7c51e6.webp',
    mid: '/manus-storage/public/s1-mid_6a56454a.webp',
    near: '/manus-storage/public/s1-near_b69cc4c1.webp',
    align: 'left',
  },
  {
    id: 'city-in-window',
    title: 'A city in\na window',
    kicker: 'Chapter 02 · A little closer',
    copy: 'The brass bell rings once. Through the carved wooden frame, balconies stack like storybooks and the night takes its seat beside you.',
    far: '/manus-storage/public/s2-scene_cd124c17.webp',
    mid: '/manus-storage/public/s2-mid_64f70176.webp',
    near: '/manus-storage/public/s2-near_dfffada8.webp',
    align: 'right',
  },
  {
    id: 'small-suns',
    title: 'A hundred\nsmall suns',
    kicker: 'Chapter 03 · The sign makers',
    copy: 'Hand-painted letters once made every lane a constellation. Here, each sign is a tiny stage — still warm with someone’s story.',
    far: '/manus-storage/public/s3-scene_b4d292f3.webp',
    mid: '/manus-storage/public/s3-mid_1e1c3a66.webp',
    near: '/manus-storage/public/s3-near_be5fa6b2.webp',
    align: 'left',
  },
  {
    id: 'last-lantern',
    title: 'When the line\ngoes quiet',
    kicker: 'Chapter 04 · The last lantern home',
    copy: 'At the final stop, the harbor turns to paper and the sky softens at its edges. Keep one glowing window for the walk back.',
    far: '/manus-storage/public/s4-scene_4e45074c.webp',
    mid: '/manus-storage/public/s4-mid_028fa214.webp',
    near: '/manus-storage/public/s4-near_ab3ef6a9.webp',
    align: 'right',
  },
];

const dates: ExhibitDate[] = eventConfig.dates;
const times = eventConfig.times;
const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

function hasLeadingZeroBits(bytes: Uint8Array, bits: number) {
  const fullBytes = Math.floor(bits / 8);
  const remainder = bits % 8;
  for (let i = 0; i < fullBytes; i += 1) {
    if (bytes[i] !== 0) return false;
  }
  if (remainder === 0) return true;
  const mask = (0xff << (8 - remainder)) & 0xff;
  return (bytes[fullBytes] & mask) === 0;
}

async function solveBookingChallenge(challenge: BookingChallenge) {
  if (!window.crypto?.subtle) {
    throw new Error('Secure browser verification is required to complete a live reservation.');
  }
  const encoder = new TextEncoder();
  for (let attempt = 0; attempt < 250_000; attempt += 1) {
    const nonce = attempt.toString(36);
    const digest = await window.crypto.subtle.digest(
      'SHA-256',
      encoder.encode(`${challenge.challengeId}:${challenge.salt}:${nonce}`),
    );
    if (hasLeadingZeroBits(new Uint8Array(digest), challenge.difficulty)) {
      return { ...challenge, nonce };
    }
  }
  throw new Error('Verification timed out. Please try submitting again.');
}

function formatHoldExpiry(iso: string | null) {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat('en-HK', {
    timeZone: eventConfig.timezone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(parsed);
}

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return diagonal ? (
    <svg aria-hidden="true" viewBox="0 0 18 18" fill="none"><path d="M4 14 14 4M5 4h9v9" stroke="currentColor" strokeWidth="1.4" /></svg>
  ) : (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="M3 10h13m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.4" /></svg>
  );
}

function RouteMark() {
  return <span className="route-mark" aria-hidden="true"><i /><i /><i /></span>;
}

export default function App() {
  const storyRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [progress, setProgress] = useState(0);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [selectedDate, setSelectedDate] = useState(dates[0]);
  const [selectedTime, setSelectedTime] = useState(times[1]);
  const [partySize, setPartySize] = useState(2);
  const [bookingComplete, setBookingComplete] = useState(false);
  const [booking, setBooking] = useState<BookingConfirmation | null>(null);
  const [bookingMode, setBookingMode] = useState<BookingMode>(eventConfig.bookingMode === 'live' ? 'live' : 'preview');
  const [holdMinutes, setHoldMinutes] = useState(eventConfig.holdDurationMinutes ?? 15);
  const [availableSlots, setAvailableSlots] = useState<AvailableSlot[]>([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(true);
  const [availabilityError, setAvailabilityError] = useState(false);
  const [bookingName, setBookingName] = useState('');
  const [bookingEmail, setBookingEmail] = useState('');
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [reducedMotion, setReducedMotion] = useState(false);
  const [coverReady, setCoverReady] = useState(false);
  const idempotencyKey = useRef<string | null>(null);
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
    let active = true;
    const load = async () => {
      setAvailabilityLoading(true);
      try {
        const response = await fetch('/api/availability', { cache: 'no-store' });
        if (!response.ok) throw new Error('availability_unavailable');
        const result = await response.json() as {
          slots: AvailableSlot[];
          bookingMode?: BookingMode;
          holdDurationMinutes?: number;
        };
        if (active) {
          setAvailableSlots(result.slots);
          if (result.bookingMode === 'live' || result.bookingMode === 'preview') setBookingMode(result.bookingMode);
          if (typeof result.holdDurationMinutes === 'number') setHoldMinutes(result.holdDurationMinutes);
          setAvailabilityError(false);
        }
      } catch {
        if (active) setAvailabilityError(true);
      } finally {
        if (active) setAvailabilityLoading(false);
      }
    };
    void load();
    return () => { active = false; };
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
    const timeout = window.setTimeout(finish, 6000);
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
        const maxStoryScroll = story?.offsetHeight ?? window.innerHeight * chapters.length;
        const next = forcedProgress.current ?? clamp(window.scrollY / Math.max(1, maxStoryScroll));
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

  const openBooking = (date = selectedDate) => {
    setSelectedDate(date);
    setBookingComplete(false);
    setBookingError('');
    setPrivacyConsent(false);
    const currentTimeAvailable = availableSlots.some((slot) => slot.date === date.iso && slot.time === selectedTime && slot.remaining > 0);
    if (!currentTimeAvailable) {
      const nextSlot = availableSlots.find((slot) => slot.date === date.iso && slot.remaining > 0);
      if (nextSlot) setSelectedTime(nextSlot.time);
    }
    dialogRef.current?.showModal();
  };
  const jumpToDates = () => document.getElementById('dates')?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' });
  const jumpToChapter = (index: number) => {
    const track = storyRef.current;
    if (!track) return;
    const destination = track.offsetTop + track.offsetHeight * (index / chapters.length);
    window.scrollTo({ top: destination, behavior: reducedMotion ? 'instant' : 'smooth' });
  };
  const confirmBooking = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setBookingError('');
    idempotencyKey.current ??= crypto.randomUUID();
    void (async () => {
      let solvedChallenge: (BookingChallenge & { nonce: string }) | undefined;
      if (bookingMode === 'live') {
        const challengeResponse = await fetch('/api/bookings/challenge', { cache: 'no-store' });
        const challengePayload = await challengeResponse.json().catch(() => ({})) as Partial<BookingChallenge> & { error?: string; message?: string };
        if (!challengeResponse.ok || !challengePayload.challengeId) {
          throw new Error(challengePayload.message ?? 'We could not verify this request right now. Please try again shortly.');
        }
        solvedChallenge = await solveBookingChallenge(challengePayload as BookingChallenge);
      }

      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: bookingName,
          email: bookingEmail,
          date: selectedDate.iso,
          time: selectedTime,
          partySize,
          consent: privacyConsent,
          idempotencyKey: idempotencyKey.current,
          challenge: solvedChallenge,
        }),
      });
      const result = await response.json().catch(() => ({})) as {
        booking?: { reference: string; expiresAt?: string | null };
        previewOnly?: boolean;
        error?: string;
        message?: string;
      };
      if (!response.ok || !result.booking) {
        if (result.error === 'hold_expired' || result.error === 'idempotency_conflict' || result.error === 'challenge_expired') {
          idempotencyKey.current = null;
        }
        throw new Error(result.message ?? result.error ?? 'We could not save your reservation. Please try again.');
      }
      setBooking({
        date: selectedDate,
        time: selectedTime,
        party: partySize,
        reference: result.booking.reference,
        previewOnly: Boolean(result.previewOnly),
        expiresAt: result.booking.expiresAt ?? null,
      });
      idempotencyKey.current = null;
      setBookingComplete(true);
      if (!result.previewOnly) {
        void fetch('/api/availability', { cache: 'no-store' }).then((availability) => availability.ok ? availability.json() as Promise<{ slots: AvailableSlot[] }> : null).then((availability) => {
          if (availability) setAvailableSlots(availability.slots);
        }).catch(() => undefined);
      }
    })().catch((error: unknown) => {
      setBookingError(error instanceof Error ? error.message : 'We could not save your reservation. Please try again.');
    }).finally(() => setSubmitting(false));
  };

  const remainingOnDate = (date: ExhibitDate) => availableSlots
    .filter((slot) => slot.date === date.iso)
    .reduce((sum, slot) => sum + slot.remaining, 0);
  const slotRemaining = (date: string, time: string) => availableSlots
    .find((slot) => slot.date === date && slot.time === time)?.remaining ?? null;

  const stageOpacity = 1 - smoothstep(window.innerHeight * (chapters.length - 0.3), window.innerHeight * (chapters.length + 0.12), window.scrollY);

  const planeStyle = (depth: Depth, index: number): CSSProperties => {
    const local = clamp((progress - index / chapters.length) * chapters.length);
    const scale = depth === 'far' ? 1.06 + local * 0.08 : depth === 'mid' ? 1 + local * 0.23 : 1 + local * 0.5;
    const spread = depth === 'far' ? 0.5 : depth === 'mid' ? 1.25 : 3.15;
    const drift = depth === 'far' ? -0.7 : depth === 'mid' ? 1.15 : 2.35;
    const x = pointer.x * spread;
    const y = pointer.y * spread * 0.7 - local * drift;
    const nearOrigins = ['100% 0%', '0% 100%', '100% 0%', '0% 0%'];
    const groundedOffset = depth === 'mid' && index === 0 ? 6.5 : 0;
    const origin = depth === 'far' ? '50% 50%' : depth === 'mid' ? '50% 100%' : nearOrigins[index];
    return {
      transform: `translate3d(${x}%, ${y + groundedOffset}%, 0) scale(${scale})`,
      transformOrigin: origin,
      willChange: screenshotMode.current || reducedMotion ? 'auto' : 'transform',
    };
  };

  return (
    <>
      {!coverReady && <div className="boot-screen" role="status"><RouteMark /><span>Warming the last lantern</span></div>}
      <div className="experience" style={{ '--stage-opacity': stageOpacity } as CSSProperties}>
        <div className="parallax-stage" aria-label="Illustrated journey through the Nocturne Tramway exhibition">
          <div className="scene-stack">
            {chapters.map((chapter, index) => {
              const start = index / chapters.length;
              const end = (index + 1) / chapters.length;
              const fadeIn = index === 0 ? 1 : smoothstep(start - 0.025, start + 0.045, progress);
              const fadeOut = index === chapters.length - 1 ? 1 : 1 - smoothstep(end - 0.045, end + 0.025, progress);
              const opacity = fadeIn * fadeOut;
              const cover = index === 0;
              return (
                <div className={`parallax-scene ${cover ? 'is-cover' : ''}`} key={chapter.id} style={{ opacity, visibility: opacity > 0.002 ? 'visible' : 'hidden' }}>
                  <img className="depth-plane plane-far" src={chapter.far} style={planeStyle('far', index)} alt="" fetchPriority={index === 0 ? 'high' : 'auto'} />
                  <img className="depth-plane plane-mid" src={chapter.mid} style={planeStyle('mid', index)} alt="" />
                  <img className="depth-plane plane-near" src={chapter.near} style={planeStyle('near', index)} alt="" />
                </div>
              );
            })}
          </div>

          <div className="copy-overlay">
            {chapters.map((chapter, index) => {
              const start = index / chapters.length;
              const end = (index + 1) / chapters.length;
              const cover = index === 0;
              const copyOpacity = cover
                ? (smoothstep(0.035, 0.1, progress) === 0 ? 1 : 1 - smoothstep(0.2, 0.26, progress))
                : smoothstep(start - 0.005, start + 0.055, progress) * (1 - smoothstep(end - 0.07, end, progress));
              const visible = copyOpacity > 0.002;
              if (cover) {
                return (
                  <div
                    className="cover-copy"
                    key={`copy-${chapter.id}`}
                    style={{ opacity: copyOpacity, visibility: visible ? 'visible' : 'hidden', pointerEvents: visible ? 'auto' : 'none' }}
                  >
                    <span className="cover-kicker">{chapter.kicker}</span>
                    <h1>{chapter.title.split('\n').map((line) => <span key={line}>{line}</span>)}</h1>
                    <p className="cover-deck">A handmade night ride through old Hong Kong.</p>
                    <button className="text-link cover-link" onClick={() => jumpToChapter(1)}>Take the first ride <Arrow /></button>
                  </div>
                );
              }
              return (
                <article
                  className={`chapter-copy chapter-copy-${chapter.align}`}
                  key={`copy-${chapter.id}`}
                  style={{ opacity: copyOpacity, visibility: visible ? 'visible' : 'hidden', pointerEvents: visible ? 'auto' : 'none' }}
                >
                  <span className="eyebrow"><i />{chapter.kicker}</span>
                  <h2>{chapter.title.split('\n').map((line) => <span key={line}>{line}</span>)}</h2>
                  <p>{chapter.copy}</p>
                  {index === chapters.length - 1 && <button className="ticket-cta" onClick={jumpToDates}>Find your departure <Arrow /></button>}
                </article>
              );
            })}
          </div>

          <header className="site-header" style={{ opacity: smoothstep(0.018, 0.095, progress), visibility: progress > 0.04 || window.innerWidth <= 767 ? 'visible' : 'hidden', pointerEvents: progress > 0.04 || window.innerWidth <= 767 ? 'auto' : 'none' }}>
            <a className="wordmark" href="#top" onClick={(event) => { event.preventDefault(); window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' }); }} aria-label="The Nocturne Tramway, home">
              <RouteMark /><span>NOCTURNE <em>TRAMWAY</em></span>
            </a>
            <nav aria-label="Main navigation">
              <button onClick={() => jumpToChapter(0)}>The ride</button>
              <button onClick={jumpToDates}>Dates & times</button>
              <button className="header-reserve" onClick={() => openBooking()}><span>Reserve a seat</span><Arrow diagonal /></button>
            </nav>
          </header>

          <div className="chapter-indicator" style={{ opacity: smoothstep(0.02, 0.1, progress) }} aria-live="polite">
            <span>0{Math.min(chapters.length, Math.floor(progress * chapters.length) + 1)}</span>
            <span className="indicator-line"><i style={{ transform: `scaleX(${Math.max(0.03, progress)})` }} /></span>
            <span>0{chapters.length}</span>
          </div>
          {progress < 0.045 && <button className="scroll-cue" onClick={() => jumpToChapter(1)} aria-label="Scroll to the next exhibition chapter"><span>SCROLL TO BOARD</span><i><b /></i></button>}
        </div>
      </div>

      <section className="mobile-chapters" aria-label="The exhibition story">
        {chapters.slice(1).map((chapter, index) => (
          <article className="mobile-story" key={chapter.id} style={{ backgroundImage: `linear-gradient(180deg, rgba(15,22,31,.08) 2%, rgba(15,22,31,.88) 100%), url("${chapter.far}")` }}>
            <span className="eyebrow"><i />{chapter.kicker}</span>
            <h2>{chapter.title.split('\n').map((line) => <span key={line}>{line}</span>)}</h2>
            <p>{chapter.copy}</p>
            {index === 2 && <button className="ticket-cta" onClick={jumpToDates}>Find your departure <Arrow /></button>}
          </article>
        ))}
      </section>

      <div id="top" className="story-track" ref={storyRef} aria-label="Four chapters of the exhibition story">
        {chapters.map((chapter) => <section className="story-beat" key={chapter.id} aria-label={chapter.title.replace('\n', ' ')} />)}
      </div>

      <main className="ticket-world" id="dates">
        <section className="date-section" aria-labelledby="dates-title">
          <div className="date-intro">
            <span className="paper-stamp"><RouteMark /> TICKET WINDOW · DECEMBER 2026</span>
            <p className="date-overline">The lamps are lit from 7 pm</p>
            <h2 id="dates-title">Choose your<br /><em>night ride.</em></h2>
            <p className="date-description">A slow walk through hand-painted streets, old shop signs, and one last tram before the harbor wakes.</p>
            <div className="visit-note"><span className="note-icon">✳</span><span><strong>Allow 60–75 minutes</strong><small>Small groups depart every half hour.</small></span></div>
          </div>
          <div className="date-browser">
            <div className="date-browser-heading"><span>UPCOMING DEPARTURES</span><span>HONG KONG TIME (HKT)</span></div>
            <div className="date-list">
              {dates.map((date, index) => (
                <article className="date-row" key={date.iso}>
                  <button className="date-select" onClick={() => setSelectedDate(date)} aria-pressed={selectedDate.iso === date.iso}>
                    <span className="date-number"><small>{date.weekday.slice(0, 3)}</small>{date.day}<i>DEC</i></span>
                    <span className="date-details"><strong>{date.label}</strong><small>{date.note}</small></span>
                    <span className={`availability ${!availabilityLoading && !availabilityError && remainingOnDate(date) === 0 ? 'is-sold-out' : ''}`}><i />{availabilityLoading ? 'Checking seats' : availabilityError ? 'Unavailable' : remainingOnDate(date) === 0 ? 'Fully booked' : `${remainingOnDate(date)} seats left`}</span>
                  </button>
                  <button className="date-book" onClick={() => openBooking(date)} aria-label={`Choose a timed entry for ${date.label}`}><Arrow diagonal /></button>
                </article>
              ))}
            </div>
            <div className="date-footnote">
              <span>✦</span>
              <span>
                {bookingMode === 'preview'
                  ? 'Preview schedule · Hong Kong time. Interactive bookings run in preview mode without writing to the shared template database.'
                  : `Live remaining seats · Hong Kong time. Each request creates a ${holdMinutes}-minute reservation hold in the event database.`}
              </span>
            </div>
          </div>
        </section>

        <section className="closing-note" aria-label="Exhibition information">
          <span className="closing-route"><RouteMark /> LAST STOP</span>
          <p>Some cities are best remembered<br />one glowing window at a time.</p>
          <button onClick={() => openBooking()} className="closing-book">Save a place on the tram <Arrow /></button>
          <footer><span>THE NOCTURNE TRAMWAY</span><span>AN IMAGINED EXHIBITION · HONG KONG</span><a href="#top" onClick={(event) => { event.preventDefault(); window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' }); }}>Back to the beginning ↑</a></footer>
        </section>
      </main>

      <dialog className="booking-dialog" ref={dialogRef} onClose={() => { setBookingComplete(false); setBookingError(''); }} aria-labelledby="booking-title">
        {!bookingComplete ? (
          <form onSubmit={confirmBooking}>
            <div className="dialog-topline"><span><RouteMark /> TIMED ENTRY</span><button type="button" className="dialog-close" onClick={() => dialogRef.current?.close()} aria-label="Close reservation window">×</button></div>
            <p className="dialog-eyebrow">Your little night out</p>
            <h2 id="booking-title">Save a seat<br /><em>on the tram.</em></h2>
            {bookingMode === 'preview' && (
              <p className="preview-banner">Template preview mode: try the full timed-entry booking flow without storing personal data or changing shared seat counts.</p>
            )}
            <label className="field-label" htmlFor="entry-date">Choose a date</label>
            <select id="entry-date" value={selectedDate.iso} onChange={(event) => setSelectedDate(dates.find((date) => date.iso === event.target.value) ?? dates[0])}>
              {dates.map((date) => <option key={date.iso} value={date.iso} disabled={!availabilityLoading && !availabilityError && remainingOnDate(date) === 0}>{date.label} — {date.note}{!availabilityLoading && !availabilityError && remainingOnDate(date) === 0 ? ' · Fully booked' : ''}</option>)}
            </select>
            <fieldset className="time-fieldset">
              <legend className="field-label">Entry time · HKT</legend>
              <div className="time-grid">{times.map((time) => {
                const remaining = slotRemaining(selectedDate.iso, time);
                const disabled = availabilityLoading || availabilityError || remaining === null || remaining === 0;
                const seatLabel = availabilityLoading ? 'CHECKING' : remaining === null ? 'UNAVAILABLE' : remaining === 0 ? 'SOLD OUT' : remaining <= 3 ? `${remaining} LEFT` : 'SEATS AVAILABLE';
                return <label className={`time-option ${disabled ? 'is-disabled' : ''}`} key={time}><input type="radio" name="time" value={time} checked={selectedTime === time} disabled={disabled} onChange={() => setSelectedTime(time)} /><span>{time}<small>{seatLabel}</small></span></label>;
              })}</div>
            </fieldset>
            <p className="availability-note" aria-live="polite">{availabilityLoading ? 'Checking live availability…' : availabilityError ? 'Live availability is unavailable right now. Please try again shortly.' : slotRemaining(selectedDate.iso, selectedTime) === 0 ? 'This departure is full. Choose another time.' : `${slotRemaining(selectedDate.iso, selectedTime)} seats remain at this departure · HKT`}</p>
            <label className="field-label" htmlFor="party-size">Number of guests</label>
            <div className="guest-stepper"><button type="button" aria-label="Remove one guest" onClick={() => setPartySize((n) => Math.max(1, n - 1))}>−</button><output id="party-size" aria-live="polite">{partySize} {partySize === 1 ? 'guest' : 'guests'}</output><button type="button" aria-label="Add one guest" disabled={partySize >= eventConfig.maxPartySize} onClick={() => setPartySize((n) => Math.min(eventConfig.maxPartySize, n + 1))}>+</button></div>
            <label className="field-label" htmlFor="booking-name">Your name</label>
            <input className="booking-input" id="booking-name" name="name" type="text" autoComplete="name" minLength={2} maxLength={100} required value={bookingName} onChange={(event) => setBookingName(event.target.value)} />
            <label className="field-label" htmlFor="booking-email">Email address</label>
            <input className="booking-input" id="booking-email" name="email" type="email" autoComplete="email" maxLength={254} required value={bookingEmail} onChange={(event) => setBookingEmail(event.target.value)} />
            <label className="consent-check"><input type="checkbox" checked={privacyConsent} onChange={(event) => setPrivacyConsent(event.target.checked)} required /><span>I agree my contact details may be stored and used to manage this reservation. No marketing email will be sent.</span></label>
            {bookingError && <p className="booking-error" role="alert">{bookingError}</p>}
            <button className="confirm-button" type="submit" disabled={submitting || availabilityLoading || availabilityError || slotRemaining(selectedDate.iso, selectedTime) === null || (slotRemaining(selectedDate.iso, selectedTime) ?? 0) < partySize}>{submitting ? (bookingMode === 'preview' ? 'Generating preview…' : 'Verifying & holding…') : (bookingMode === 'preview' ? 'Preview reservation' : 'Hold reservation')} <Arrow /></button>
            <p className="demo-disclaimer">
              {bookingMode === 'preview'
                ? 'Preview mode: no contact details are saved to the database. Remix owners can enable live MySQL holds in shared/event-config.json.'
                : `Creates a ${holdMinutes}-minute database hold (up to ${eventConfig.maxActiveSeatsPerGuest ?? eventConfig.maxPartySize} active seats per guest). No payment or email confirmation is configured.`}
            </p>
          </form>
        ) : (
          <div className="confirmation-view">
            <button type="button" className="dialog-close" onClick={() => dialogRef.current?.close()} aria-label="Close confirmation">×</button>
            <span className="confirmation-seal"><RouteMark /></span>
            <p className="dialog-eyebrow">A place on the tram</p>
            <h2 id="booking-title">
              {booking?.previewOnly ? <>Preview pass<br /><em>ready to inspect.</em></> : <>Your seats<br /><em>are held.</em></>}
            </h2>
            {booking && (
              <div className="confirmation-ticket">
                <span>{booking.previewOnly ? 'PREVIEW REFERENCE' : 'RESERVATION HOLD REFERENCE'}</span>
                <strong>{booking.reference}</strong>
                <small>{booking.date.label} · {booking.time} HKT</small>
                <small>{booking.party} {booking.party === 1 ? 'guest' : 'guests'}</small>
                {!booking.previewOnly && formatHoldExpiry(booking.expiresAt) && (
                  <small>Held until {formatHoldExpiry(booking.expiresAt)} HKT</small>
                )}
              </div>
            )}
            <p className="confirmation-note">
              {booking?.previewOnly
                ? 'This template is running in safe preview mode, so no personal information was written to the database. Remix this project and switch bookingMode to "live" in shared/event-config.json to store real timed-entry holds.'
                : `Keep this reference for your visit. Unconfirmed holds release automatically after ${holdMinutes} minutes. No payment or email confirmation is configured; the organizer should add admission confirmation and contact details before welcoming guests.`}
            </p>
            <button className="confirm-button" onClick={() => dialogRef.current?.close()}>Back to the night <Arrow /></button>
          </div>
        )}
      </dialog>
    </>
  );
}
