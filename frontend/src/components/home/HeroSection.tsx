// src/components/home/HeroSection.tsx
'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAppStore } from '@/lib/store';
import { Parallax } from '@/components/motion/Parallax';
import { YouTubeBackground } from '@/components/motion/YouTubeBackground';
import { HERO_SLIDES, HERO_INTERVAL_MS, type HeroSlide } from '@/lib/heroSlides';
import {
  useCmsPage,
  getSection,
  getFieldVal,
  resolveMediaUrl,
} from '@/lib/cmsStore';

interface Props {
  slides?: HeroSlide[];
  intervalMs?: number;
}

function extractYouTubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

export function HeroSection({ slides: propSlides = HERO_SLIDES, intervalMs: propInterval = HERO_INTERVAL_MS }: Props) {
  const { locale } = useAppStore();
  const isAm = locale === 'am';
  const pathname = usePathname();
  const sectionRef = useRef<HTMLElement>(null);
  const prevPath = useRef(pathname);

  const { page } = useCmsPage('home');
  const heroBgSec = getSection(page, 'hero_bg');
  const heroTextSec = getSection(page, 'h');
  const heroMedia = heroBgSec?.heroMedia;

  const bgType = heroMedia?.bgType ?? 'images';
  const videoUrl = heroMedia?.videoUrl ? resolveMediaUrl(heroMedia.videoUrl) : '';
  const videoPoster = heroMedia?.videoPoster ? resolveMediaUrl(heroMedia.videoPoster) : '/images/hero/hero-1.jpg';
  const ytId = bgType === 'video' && videoUrl ? extractYouTubeId(videoUrl) : null;

  const slides: HeroSlide[] =
    heroMedia?.slides && heroMedia.slides.length > 0
      ? heroMedia.slides.map((s) => ({ ...s, src: resolveMediaUrl(s.src) }))
      : propSlides;

  const intervalMs = heroMedia?.intervalSeconds
    ? Math.max(2000, heroMedia.intervalSeconds * 1000)
    : propInterval;

  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [playKey, setPlayKey] = useState(0);

  const count = slides.length;
  const current = count ? active % count : 0;

  const replay = useCallback(() => {
    setReady(false);
    setActive(0);
    setPlayKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (prevPath.current !== pathname) {
      prevPath.current = pathname;
      if (pathname === '/') replay();
    }
  }, [pathname, replay]);

  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) replay();
    };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, [replay]);

  useEffect(() => {
    const id = window.setTimeout(() => setReady(true), 60);
    return () => window.clearTimeout(id);
  }, [playKey]);

  // Slide autoplay (when in images mode with 2+ slides)
  useEffect(() => {
    if (bgType === 'video' || count < 2 || paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => setActive((i) => (i + 1) % count), intervalMs);
    return () => window.clearInterval(id);
  }, [bgType, count, paused, intervalMs]);

  const scrollDown = () => {
    const next = sectionRef.current?.nextElementSibling;
    if (next) next.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else window.scrollTo({ top: window.innerHeight * 0.75, behavior: 'smooth' });
  };

  const line1 = getFieldVal(heroTextSec, 'Heading line 1', isAm ? 'እምነት። ባህል።' : 'Faith. Culture.', isAm);
  const line2 = getFieldVal(heroTextSec, 'Heading line 2 (gold)', isAm ? 'ሕብረት።' : 'Community.', isAm);
  const subtitle = getFieldVal(
    heroTextSec,
    'Subtitle',
    isAm ? 'አቡነ ሚዲያ · የሰንበት ትምህርት ቤት' : 'Abune Media · Sunday School Platform',
    isAm
  );
  const description = getFieldVal(
    heroTextSec,
    'Description',
    isAm
      ? 'የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ እምነት፣ ሥርዓትና ትውፊት ማስተማሪያ ይፋዊ የሰንበት ትምህርት ቤት መድረክ።'
      : 'A digital platform dedicated to sharing the teachings, spirituality, and rich heritage of the Ethiopian Orthodox Tewahedo Church.',
    isAm
  );
  const cta1Label = getFieldVal(heroTextSec, 'Primary button label', isAm ? 'ትምህርቶችን ይመልከቱ' : 'Explore Our Content', isAm);
  const cta1Link = getFieldVal(heroTextSec, 'Primary button link', '/teachings', false);
  const cta2Label = getFieldVal(heroTextSec, 'Secondary button label', isAm ? 'መርሐ ግብር ይመልከቱ' : 'View Schedule', isAm);
  const cta2Link = getFieldVal(heroTextSec, 'Secondary button link', '/schedule', false);

  return (
    <section
      ref={sectionRef}
      aria-label="Hero banner"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="hero-banner relative flex flex-col min-h-[480px] sm:min-h-[540px] md:min-h-[580px] justify-between overflow-hidden bg-black text-white"
    >
      {/* Background: Video OR Multi-Image Slideshow */}
      <div className="absolute inset-0 z-0">
        {bgType === 'video' && videoUrl ? (
          ytId ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={videoPoster}
                alt="Hero background"
                className="absolute inset-0 h-full w-full object-cover saturate-[0.6]"
              />
              <YouTubeBackground videoId={ytId} />
            </>
          ) : (
            <video
              key={videoUrl}
              src={videoUrl}
              poster={videoPoster}
              autoPlay
              muted
              loop
              playsInline
              className="absolute inset-0 h-full w-full object-cover saturate-[0.75]"
            />
          )
        ) : (
          <Parallax key={`bg-${playKey}`} speed={0.1} className="absolute inset-x-0 -top-[15%] h-[130%]">
            {slides.map((s, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${s.src}-${i}`}
                src={s.src}
                alt={i === current ? s.alt : ''}
                aria-hidden={i !== current}
                loading={i === 0 ? 'eager' : 'lazy'}
                style={{ objectPosition: s.position ?? 'center 35%' }}
                className={`hero-slide absolute inset-0 h-full w-full object-cover saturate-[0.6] ${
                  i === current ? 'is-active' : ''
                } ${ready ? 'is-ready' : ''}`}
              />
            ))}
          </Parallax>
        )}

        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/40 to-black/75"
        />
      </div>

      {/* Hero content */}
      <div
        key={`content-${playKey}`}
        className="relative z-10 mx-auto flex w-full max-w-[920px] flex-col items-center px-6 py-20 sm:py-24 md:py-28 text-center my-auto"
      >
        <div className="hero-float flex flex-col items-center">
          <h1 className="text-4xl sm:text-6xl md:text-7xl font-serif font-bold text-white tracking-tight leading-[1.1] sm:leading-[1.12]">
            <span className="block overflow-hidden py-[0.12em] -my-[0.12em]">
              <span className="word-rise block" style={{ animationDelay: '200ms' }}>
                {line1}
              </span>
            </span>
            <span className="block overflow-hidden py-[0.12em] -my-[0.12em]">
              <span
                className="word-rise block text-[#D4AF37] italic font-serif"
                style={{ animationDelay: '400ms' }}
              >
                {line2}
              </span>
            </span>
          </h1>

          <p
            className="anim-fade-up mt-5 text-xs sm:text-sm font-semibold uppercase tracking-[0.25em] text-[#D4AF37]"
            style={{ animationDelay: '750ms' }}
          >
            {subtitle}
          </p>

          <p
            className="anim-fade-up mt-4 max-w-[620px] text-sm sm:text-base md:text-lg text-white/85 leading-relaxed font-normal"
            style={{ animationDelay: '950ms' }}
          >
            {description}
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center gap-3.5 sm:gap-4 w-full sm:w-auto">
            <div className="anim-scale-in w-full sm:w-auto" style={{ animationDelay: '1150ms' }}>
              <Link
                href={cta1Link}
                className="block w-full sm:w-auto px-8 py-3 rounded-full bg-[#C99A3B] hover:bg-[#d8a846] text-[#082052] font-bold text-sm shadow-xl transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer text-center"
              >
                {cta1Label}
              </Link>
            </div>
            <div className="anim-scale-in w-full sm:w-auto" style={{ animationDelay: '1280ms' }}>
              <Link
                href={cta2Link}
                className="block w-full sm:w-auto px-8 py-3 rounded-full border border-white/40 hover:bg-white/10 text-white font-medium text-sm backdrop-blur-xs transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer text-center"
              >
                {cta2Label}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Slide dots + scroll arrow */}
      <div
        key={`dots-${playKey}`}
        className="anim-fade-in relative z-10 flex flex-col items-center gap-2 pb-6"
        style={{ animationDelay: '1500ms' }}
      >
        {bgType !== 'video' && count > 1 && (
          <div className="flex items-center gap-2" role="tablist" aria-label="Hero slides">
            {slides.map((s, i) => (
              <button
                key={`${s.src}-${i}`}
                type="button"
                role="tab"
                aria-selected={i === current}
                aria-label={`Go to slide ${i + 1}`}
                onClick={() => setActive(i)}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  i === current ? 'w-6 bg-[#D4AF37]' : 'w-2 bg-white/50 hover:bg-white/80'
                }`}
              />
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={scrollDown}
          aria-label="Scroll to ministries"
          className="text-white/50 hover:text-[#D4AF37] transition cursor-pointer"
        >
          <span className="text-xl inline-block animate-bounce">⌄</span>
        </button>
      </div>
    </section>
  );
}
