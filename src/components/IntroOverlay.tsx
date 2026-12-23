import { useEffect, useRef, useState } from 'react';
import { IntroSettings, IntroTile } from '../types';

interface IntroOverlayProps {
  intro: IntroSettings;
}

function getGreeting(prefix: string): string {
  const h = new Date().getHours();
  const timeWord =
    h < 4 ? 'नमस्कार' : h < 12 ? 'सुप्रभात' : h < 17 ? 'नमस्कार' : 'शुभ संध्याकाळ';
  return `${timeWord} ${prefix}`.trim();
}

export function IntroOverlay({ intro }: IntroOverlayProps) {
  const [isOpen, setIsOpen] = useState<boolean>(() => {
    if (!intro.isEnabled) return false;
    try {
      const seen = window.sessionStorage.getItem('tsShort') === '1';
      const force = /[?&]intro=1/.test(window.location.search);
      return !seen || force;
    } catch {
      return true;
    }
  });
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [showAgain, setShowAgain] = useState<boolean>(() => {
    if (!intro.isEnabled) return false;
    try {
      const seen = window.sessionStorage.getItem('tsShort') === '1';
      const force = /[?&]intro=1/.test(window.location.search);
      return seen && !force;
    } catch {
      return false;
    }
  });
  const [lightboxTile, setLightboxTile] = useState<IntroTile | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fillRef = useRef<HTMLSpanElement | null>(null);
  const logoRef = useRef<HTMLDivElement | null>(null);
  const holdRef = useRef(false);
  const usedRef = useRef(0);

  useEffect(() => {
    if (!intro.isEnabled) {
      setIsOpen(false);
      setShowAgain(false);
    }
  }, [intro.isEnabled]);

  const closeIntro = () => {
    if (!isOpen || isFadingOut) return;
    try {
      window.sessionStorage.setItem('tsShort', '1');
    } catch {
      // Ignore storage errors
    }
    setIsFadingOut(true);
    window.setTimeout(() => {
      setIsOpen(false);
      setIsFadingOut(false);
      setShowAgain(true);
    }, 600);
  };

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    const canvas = canvasRef.current;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const autoMs = Math.max(1000, intro.autoCloseMs || 6000);
    usedRef.current = 0;
    let last = 0;
    let raf = 0;
    let particles: Array<{
      x: number;
      y: number;
      dx: number;
      dy: number;
      r: number;
      life: number;
    }> = [];

    const resize = () => {
      if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const burstTimer = !still
      ? window.setTimeout(() => {
          const box = logoRef.current?.getBoundingClientRect();
          if (!box) return;
          const px = box.left + box.width / 2;
          const py = box.top + box.height / 2;
          for (let i = 0; i < 70; i++) {
            const a = Math.random() * 6.3;
            const s = Math.random() * 7 + 2;
            particles.push({
              x: px,
              y: py,
              dx: Math.cos(a) * s,
              dy: Math.sin(a) * s,
              r: Math.random() * 3 + 1,
              life: 1,
            });
          }
        }, 800)
      : 0;

    const frame = (now: number) => {
      const dt = last ? Math.min(now - last, 50) : 0;
      last = now;
      if (!holdRef.current && !still) {
        usedRef.current += dt;
        if (fillRef.current) {
          fillRef.current.style.transform = `scaleX(${Math.min(
            usedRef.current / autoMs,
            1
          )})`;
        }
        if (usedRef.current >= autoMs) {
          closeIntro();
          return;
        }
      }
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          particles = particles.filter((p) => {
            p.x += p.dx;
            p.y += p.dy;
            p.dy += 0.12;
            p.dx *= 0.97;
            p.life -= 0.012;
            if (p.life <= 0) return false;
            ctx.globalAlpha = p.life;
            ctx.fillStyle = '#ffb81c';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, 6.3);
            ctx.fill();
            return true;
          });
        }
      }
      raf = window.requestAnimationFrame(frame);
    };

    raf = window.requestAnimationFrame(frame);

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (lightboxTile) {
        setLightboxTile(null);
        holdRef.current = false;
      } else {
        closeIntro();
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      document.documentElement.style.overflow = prevOverflow;
      window.clearTimeout(burstTimer);
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, intro.autoCloseMs, lightboxTile]);

  if (!intro.isEnabled) return null;

  const tiles = intro.tiles.slice(0, 6);
  const topTiles = tiles.slice(0, 3);
  const bottomTiles = tiles.slice(3, 6);

  return (
    <>
      <style>{`
        #ts-intro{position:fixed;inset:0;z-index:2147483000;background:radial-gradient(circle at 50% 45%,#4a0d16,#0b0606 65%);color:#fff;font-family:'Hind',sans-serif;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:minmax(90px,1fr) auto minmax(90px,1fr);gap:6px;padding:6px;height:100vh;height:100dvh;overflow:auto;transition:opacity .6s,transform .6s}
        #ts-intro.ts-out{opacity:0;transform:scale(1.08);pointer-events:none}
        #ts-intro .ts-tile{position:relative;overflow:hidden;border:1px solid rgba(255,196,61,.45);border-radius:14px;cursor:pointer;background:linear-gradient(135deg,#2c0a10,#1a0d0d);color:#fff;font-weight:700;font-size:clamp(.75rem,1.8vw,1.15rem);animation:ts-in .7s var(--d) cubic-bezier(.2,.9,.3,1) both}
        @keyframes ts-in{from{opacity:0;transform:var(--f) scale(.9)}to{opacity:1;transform:none}}
        .ts-tile img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .5s;animation:ts-zoom 7s ease-out both}
        @keyframes ts-zoom{from{scale:1.18}to{scale:1}}
        .ts-tile:hover img{transform:scale(1.1)}
        .ts-tile span{position:absolute;left:0;right:0;bottom:0;padding:22px 6px 8px;background:linear-gradient(transparent,rgba(0,0,0,.85));text-shadow:0 1px 6px #000}
        #ts-mid{grid-column:1/-1;display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;padding:10px 8px;position:relative}
        #ts-mid:before,#ts-mid:after{content:'';width:min(420px,80%);height:1px;flex:none;background:linear-gradient(90deg,transparent,#ffc43d,transparent)}
        #ts-hi{color:#ffc43d;font-size:clamp(.95rem,2vw,1.2rem);font-weight:500;animation:ts-up .6s .3s both}
        #ts-logo{background:#fff;border-radius:20px;padding:10px 18px;position:relative;overflow:hidden;box-shadow:0 0 50px rgba(255,184,28,.5);animation:ts-pop .8s .6s cubic-bezier(.2,1.4,.4,1) both}
        #ts-logo img{display:block;width:min(270px,58vw,34vh);height:auto}
        #ts-logo:after{content:'';position:absolute;top:0;bottom:0;width:40%;left:-60%;background:linear-gradient(100deg,transparent,rgba(255,200,60,.65),transparent);animation:ts-shine 1s 1.5s ease-in-out}
        @keyframes ts-shine{to{left:130%}}
        @keyframes ts-pop{from{opacity:0;transform:scale(.4) rotate(-6deg)}to{opacity:1;transform:none}}
        #ts-tag{font-size:clamp(1.05rem,2.8vw,1.8rem);line-height:1.6;background:linear-gradient(90deg,#fff 0%,#ffd36b 50%,#fff 100%);-webkit-background-clip:text;background-clip:text;color:transparent;padding:0 6px;animation:ts-up .6s 1s both}
        @keyframes ts-up{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
        #ts-btns{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;animation:ts-up .6s 1.3s both}
        #ts-intro .ts-btn{position:relative;overflow:hidden;display:inline-flex;align-items:center;padding:10px 22px;border-radius:99px;border:1px solid rgba(255,255,255,.45);background:rgba(255,255,255,.08);color:#fff;font-weight:700;font-size:1rem;text-decoration:none;cursor:pointer}
        #ts-intro .ts-insta{border:0;background:linear-gradient(45deg,#f58529,#dd2a7b 55%,#8134af)}
        #ts-fill{position:absolute;inset:0;background:rgba(255,184,28,.55);transform-origin:left;transform:scaleX(0)}
        #ts-label{position:relative}
        #ts-dust{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:3}
        #ts-view{position:fixed;inset:0;z-index:4;background:rgba(0,0,0,.93);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:20px;cursor:pointer;animation:ts-up .3s both}
        #ts-view img{max-width:100%;max-height:78vh;border-radius:14px}
        #ts-view p{font-size:1.6rem;line-height:1.5;text-align:center}
        #ts-again{position:fixed;left:14px;bottom:14px;z-index:40;padding:8px 16px;border-radius:99px;border:0;background:#a3152a;color:#fff;font-weight:700;font-size:.9rem;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.3)}
        @media(orientation:portrait) and (max-width:700px){
          #ts-intro{grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:minmax(100px,1fr) auto minmax(100px,1fr) minmax(100px,1fr)}
          #ts-intro .ts-tile{order:2;font-size:.95rem}
          #ts-intro .ts-tile:nth-child(-n+2){order:0}
          #ts-mid{order:1;gap:6px;padding:4px}
          #ts-logo img{width:min(230px,60vw,24vh)}
          #ts-tag{font-size:1.1rem}
        }
      `}</style>

      {isOpen && (
        <div
          id="ts-intro"
          lang="mr"
          role="dialog"
          aria-label="थिंक सांगलीकर प्रस्तावना"
          className={isFadingOut ? 'ts-out' : ''}
        >
          {topTiles.map((tile, idx) => (
            <button
              key={tile.id || idx}
              type="button"
              className="ts-tile"
              style={
                {
                  '--f': tile.fromTransform || 'translate(0,-60px)',
                  '--d': tile.delay || `${idx * 0.09}s`,
                } as React.CSSProperties
              }
              onClick={() => {
                if (!tile.imageUrl) return;
                setLightboxTile(tile);
                holdRef.current = true;
              }}
            >
              {tile.imageUrl && (
                <img
                  src={tile.imageUrl}
                  alt={tile.alt || tile.caption}
                  style={{ objectPosition: tile.objectPosition || '50% 50%' }}
                />
              )}
              <span>{tile.caption}</span>
            </button>
          ))}

          <div id="ts-mid">
            <div id="ts-hi">{getGreeting(intro.greetingPrefix)}</div>
            <div id="ts-logo" ref={logoRef}>
              {intro.logoUrl ? (
                <img src={intro.logoUrl} alt="Think सांगलीकर" />
              ) : (
                <span className="text-primary font-bold text-2xl px-4 py-1 inline-block">
                  Think सांगलीकर
                </span>
              )}
            </div>
            <p id="ts-tag">{intro.tagline}</p>
            <div
              id="ts-btns"
              onMouseEnter={() => {
                holdRef.current = true;
              }}
              onMouseLeave={() => {
                holdRef.current = false;
              }}
            >
              {intro.instagramUrl && (
                <a
                  className="ts-btn ts-insta"
                  href={intro.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    usedRef.current = 0;
                  }}
                >
                  {intro.instagramLabel}
                </a>
              )}
              <button
                type="button"
                className="ts-btn"
                id="ts-enter"
                onClick={closeIntro}
              >
                <span id="ts-fill" ref={fillRef} />
                <span id="ts-label">{intro.enterLabel}</span>
              </button>
            </div>
          </div>

          {bottomTiles.map((tile, idx) => (
            <button
              key={tile.id || idx + 3}
              type="button"
              className="ts-tile"
              style={
                {
                  '--f': tile.fromTransform || 'translate(0,60px)',
                  '--d': tile.delay || `${(idx + 3) * 0.09}s`,
                } as React.CSSProperties
              }
              onClick={() => {
                if (!tile.imageUrl) return;
                setLightboxTile(tile);
                holdRef.current = true;
              }}
            >
              {tile.imageUrl && (
                <img
                  src={tile.imageUrl}
                  alt={tile.alt || tile.caption}
                  style={{ objectPosition: tile.objectPosition || '50% 50%' }}
                />
              )}
              <span>{tile.caption}</span>
            </button>
          ))}

          <canvas id="ts-dust" ref={canvasRef} />

          {lightboxTile && (
            <div
              id="ts-view"
              title="बंद करण्यासाठी स्पर्श करा"
              onClick={() => {
                setLightboxTile(null);
                holdRef.current = false;
              }}
            >
              <img src={lightboxTile.imageUrl} alt={lightboxTile.alt} />
              <p>{lightboxTile.caption}</p>
            </div>
          )}
        </div>
      )}

      {!isOpen && showAgain && (
        <button
          id="ts-again"
          type="button"
          lang="mr"
          onClick={() => {
            setShowAgain(false);
            setIsOpen(true);
          }}
        >
          {intro.replayLabel || '↻ पुन्हा पाहा'}
        </button>
      )}
    </>
  );
}
