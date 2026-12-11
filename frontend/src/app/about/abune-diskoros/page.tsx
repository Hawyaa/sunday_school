'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { INITIAL_ABUNE_MEDIA, type AbunePhotoItem, type AbuneVideoItem } from '@/lib/cmsDefaults';
import {
  useCmsPage,
  getSection,
  getFieldVal,
  resolveMediaUrl,
} from '@/lib/cmsStore';
import './abune-diskoros.css';

function extractYouTubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

function pickCustomized(primary: string, fallback: string, defaultVal: string): string {
  const p = primary.trim();
  const f = fallback.trim();
  const d = defaultVal.trim();
  if (p && p !== d) return p;
  if (f && f !== d) return f;
  return p || f || defaultVal;
}

export default function AbuneDiskorosStoryPage() {
  const { locale } = useAppStore();
  const isAm = locale === 'am';

  const { page: abuneCms } = useCmsPage('abune-diskoros');
  const { page: aboutCms } = useCmsPage('about');

  const heroSec = getSection(abuneCms, 'hero');
  const storySec = getSection(abuneCms, 'story');
  const mediaSec = getSection(abuneCms, 'media');
  const lgSec = getSection(aboutCms, 'lg');

  const defaultPortrait = '/images/abune-diskoros-portrait.png';
  const portraitRaw = pickCustomized(
    getFieldVal(heroSec, 'Portrait photo', defaultPortrait, false),
    getFieldVal(lgSec, 'Portrait photo', defaultPortrait, false),
    defaultPortrait
  );
  const portraitUrl = resolveMediaUrl(portraitRaw) || defaultPortrait;

  const eyebrow = pickCustomized(
    getFieldVal(heroSec, 'Eyebrow', isAm ? 'ታሪካችንና ቅርሳችን' : 'Our Sacred Legacy', isAm),
    getFieldVal(lgSec, 'Eyebrow', isAm ? 'ታሪካችንና ቅርሳችን' : 'Our Sacred Legacy', isAm),
    isAm ? 'ታሪካችንና ቅርሳችን' : 'Our Sacred Legacy'
  );

  const heading = pickCustomized(
    getFieldVal(heroSec, 'Heading', isAm ? 'የብፁዕ አቡነ ዲዮስቆሮስ መንፈሳዊ ቅርስ' : 'The Legacy of Abune Diskoros', isAm),
    getFieldVal(lgSec, 'Heading', isAm ? 'የብፁዕ አቡነ ዲዮስቆሮስ መንፈሳዊ ቅርስ' : 'The Legacy of Abune Diskoros', isAm),
    isAm ? 'የብፁዕ አቡነ ዲዮስቆሮስ መንፈሳዊ ቅርስ' : 'The Legacy of Abune Diskoros'
  );

  const patronName = pickCustomized(
    getFieldVal(heroSec, 'Patron name', isAm ? 'ብፁዕ አቡነ ዲዮስቆሮስ' : 'His Grace Abune Diskoros', isAm),
    getFieldVal(lgSec, 'Patron name', isAm ? 'ብፁዕ አቡነ ዲዮስቆሮስ' : 'His Grace Abune Diskoros', isAm),
    isAm ? 'ብፁዕ አቡነ ዲዮስቆሮስ' : 'His Grace Abune Diskoros'
  );

  const yearsCaption = pickCustomized(
    getFieldVal(heroSec, 'Years caption', '1930 – 2008', false),
    getFieldVal(lgSec, 'Years caption', '1930 – 2008', false),
    '1930 – 2008'
  );

  const roleCaption = pickCustomized(
    getFieldVal(heroSec, 'Role caption', isAm ? 'እረኛና መምህር' : 'Shepherd & Teacher', isAm),
    getFieldVal(lgSec, 'Role caption', isAm ? 'እረኛና መምህር' : 'Shepherd & Teacher', isAm),
    isAm ? 'እረኛና መምህር' : 'Shepherd & Teacher'
  );

  const motto = pickCustomized(
    getFieldVal(heroSec, 'Motto', isAm ? 'በእምነት የጸና ዘመን ተሻጋሪ ቅርስ' : 'A timeless heritage grounded in faith', isAm),
    getFieldVal(lgSec, 'Motto', isAm ? 'በእምነት የጸና ዘመን ተሻጋሪ ቅርስ' : 'A timeless heritage grounded in faith', isAm),
    isAm ? 'በእምነት የጸና ዘመን ተሻጋሪ ቅርስ' : 'A timeless heritage grounded in faith'
  );

  const defaultLeadStory = isAm
    ? 'ብፁዕ አቡነ ዲዮስቆሮስ ጥልቅ እምነት ያላቸው፣ ራእይ የነበራቸውና የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተክርስቲያንን ያለመታከት ያገለገሉ አባት ነበሩ። ሕይወታቸውን ወንጌልን ለማዳረስ፣ ቤተክርስቲያንን ለማጽናት እና የምእመናንን መንፈሳዊና ማኅበራዊ ሕይወት ከፍ ለማድረግ ሰጥተዋል።'
    : 'Abune Diskoros was a visionary bishop, a man of deep faith, and a tireless servant of the Ethiopian Orthodox Tewahedo Church. He dedicated his life to spreading the Gospel, strengthening the Church, and uplifting the spiritual and societal life of the faithful.';

  // If the admin edited About -> Story paragraph or Abune Diskoros Story -> Lead summary, reflect the customized one
  const leadStory = pickCustomized(
    getFieldVal(storySec, 'Lead summary', defaultLeadStory, isAm),
    getFieldVal(lgSec, 'Story paragraph', defaultLeadStory, isAm),
    defaultLeadStory
  );

  const pageSubtitle = getFieldVal(
    storySec,
    'Page subtitle',
    isAm
      ? 'የብፁዕ አቡነ ዲዮስቆሮስ ሕይወት፣ አገልግሎትና ዘላቂ ቅርስ'
      : 'The Life, Ministry & Enduring Heritage of His Grace Abune Diskoros',
    isAm
  );

  const fullBio = getFieldVal(
    storySec,
    'Full biography',
    isAm
      ? 'ብፁዕ አቡነ ዲዮስቆሮስ በኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተክርስቲያን በነበራቸው ረጅምና ትጋት የተሞላበት አገልግሎት የጸሎት፣ የመንፈሳዊ ጥበብና የአባታዊ ፍቅር ምሳሌ ነበሩ።'
      : 'Throughout decades of devoted service in the Ethiopian Orthodox Tewahedo Church, His Grace Abune Diskoros became a beacon of prayer, theological wisdom, and fatherly care. He mentored priests, deacons, and Sunday school youth, teaching that living faith must shine in both worship and compassionate service to one’s neighbor.',
    isAm
  );

  const sacredQuote = getFieldVal(
    storySec,
    'Sacred quote',
    isAm
      ? 'በወንጌል ብርሃን በትሕትና ተመላለሱ፣ ሐዋርያዊ እምነትን ጠብቁ፣ የክርስቶስንም ታናናሾች በማያቋርጥ ፍቅር አገልግሉ።'
      : 'Walk humbly in the light of the Gospel, guard the Apostolic faith, and serve the little ones of Christ with unwavering love.',
    isAm
  );

  const quoteAttr = getFieldVal(
    storySec,
    'Quote attribution',
    isAm ? 'ከብፁዕ አቡነ ዲዮስቆሮስ መንፈሳዊ መመሪያ' : 'Pastoral Remembrance of His Grace Abune Diskoros',
    isAm
  );

  const dioceseLabel = getFieldVal(
    heroSec,
    'Diocese & Calling',
    isAm
      ? 'የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተክርስቲያን · መንፈሳዊ አባትና መምህር'
      : 'Ethiopian Orthodox Tewahedo Church · Spiritual Father & Educator',
    isAm
  );

  const pillars = lgSec?.sub?.items || [
    ['Gospel', 'Spread the faith'],
    ['Church', 'Strengthened the body'],
    ['Faithful', 'Uplifted the lives'],
  ];

  const chapters = storySec?.sub?.items || [];

  const abuneMedia = mediaSec?.abuneMedia || INITIAL_ABUNE_MEDIA;
  const photos: AbunePhotoItem[] =
    abuneMedia.photos && abuneMedia.photos.length > 0
      ? abuneMedia.photos
      : INITIAL_ABUNE_MEDIA.photos;

  const videos: AbuneVideoItem[] = (abuneMedia.videos || []).filter((v) => v.url && v.url.trim() !== '');

  // Lightbox state for photo archive
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') setLightboxIdx((prev) => (prev === null ? null : (prev + 1) % photos.length));
      if (e.key === 'ArrowLeft') setLightboxIdx((prev) => (prev === null ? null : (prev - 1 + photos.length) % photos.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, photos.length]);

  const bioParagraphs = fullBio
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const pillarGlyphs = ['†', '☗', '❖'];

  return (
    <div className="abune-story-page min-h-screen flex flex-col">
      <Header />

      <main className="flex-1">
        {/* ── 1. Tribute Hero Banner ── */}
        <section className="as-hero">
          <div className="as-wrap">
            <Link href="/about#legacy" className="as-back-link">
              <span aria-hidden="true">←</span>
              <span>{isAm ? 'ወደ ስለ እኛ ገጽ ተመለስ' : 'Back to About Us'}</span>
            </Link>

            <div className="as-hero-grid">
              <div className="as-portrait-card">
                <div className="as-portrait-frame">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={portraitUrl}
                    alt={patronName}
                    className="as-portrait-img"
                    onError={(e) => {
                      const img = e.currentTarget as HTMLImageElement;
                      if (!img.src.includes('abune-diskoros-portrait.png')) {
                        img.src = '/images/abune-diskoros-portrait.png';
                      }
                    }}
                  />
                </div>
                <div className="as-portrait-plaque">
                  <span className="as-years-badge">{yearsCaption}</span>
                  <h2 className="as-patron-name">{patronName}</h2>
                  <p className="as-patron-role">{roleCaption}</p>
                </div>
              </div>

              <div className="as-hero-copy">
                <span className="as-eyebrow">
                  <span>❖</span>
                  <span>{eyebrow}</span>
                </span>
                <h1 className="as-title">{heading}</h1>
                <p className="as-subtitle">{pageSubtitle}</p>
                <div className="as-diocese-pill">
                  <span>†</span>
                  <span>{dioceseLabel}</span>
                </div>
                <p className="as-motto">“{motto}”</p>

                <div className="as-jump-row">
                  <a href="#biography" className="as-jump-btn primary">
                    <span>{isAm ? 'ሙሉ ታሪካቸው' : 'Read Full Story'}</span>
                  </a>
                  <a href="#story-photos" className="as-jump-btn ghost">
                    <span>{isAm ? `ፎቶዎች (${photos.length})` : `Photos (${photos.length})`}</span>
                  </a>
                  <a href="#story-videos" className="as-jump-btn ghost">
                    <span>{isAm ? `ቪዲዮዎች (${videos.length})` : `Videos (${videos.length})`}</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 2. Full Story & Biography ── */}
        <section className="as-section" id="biography">
          <div className="as-wrap">
            <div className="as-sec-head">
              <p className="as-sec-kicker">{isAm ? 'የሕይወት ታሪክ' : 'Biography & Spiritual Legacy'}</p>
              <h2 className="as-sec-title">
                {isAm ? 'የብፁዕ አቡነ ዲዮስቆሮስ ሙሉ ታሪክ' : `The Story of ${patronName}`}
              </h2>
            </div>

            <div className="as-story-layout">
              <article className="as-story-article">
                <p className="as-lead-story">{leadStory}</p>
                <div className="as-bio-paragraphs">
                  {bioParagraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
              </article>

              <aside className="as-side-col">
                <div className="as-quote-card">
                  <span className="as-quote-mark" aria-hidden="true">“</span>
                  <blockquote className="as-quote-text">{sacredQuote}</blockquote>
                  <p className="as-quote-attr">— {quoteAttr}</p>
                </div>

                <div className="as-pillars-card">
                  <h3>{isAm ? 'የአገልግሎት ሦስቱ መሠረቶች' : 'Three Pillars of Ministry'}</h3>
                  {pillars.map((pil, idx) => (
                    <div key={idx} className="as-pillar-row">
                      <span className="as-pillar-glyph" aria-hidden="true">
                        {pillarGlyphs[idx % pillarGlyphs.length]}
                      </span>
                      <div>
                        <b>{pil[0] || ''}</b>
                        <span>{pil[1] || ''}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </aside>
            </div>
          </div>
        </section>

        {/* ── 3. Story Chapters / Life Milestones ── */}
        {chapters.length > 0 && (
          <section className="as-section alt" id="chapters">
            <div className="as-wrap">
              <div className="as-sec-head">
                <p className="as-sec-kicker">{isAm ? 'የሕይወት ምዕራፎች' : 'Chronicle of Service'}</p>
                <h2 className="as-sec-title">
                  {isAm ? 'ዋና ዋና የአገልግሎት ምዕራፎች' : 'Chapters of Faith & Calling'}
                </h2>
              </div>

              <div className="as-chapters-grid">
                {chapters.map((ch, idx) => (
                  <div key={idx} className="as-chapter-card">
                    {ch[0] && <span className="as-chapter-era">{ch[0]}</span>}
                    <h3>{ch[1] || `Chapter ${idx + 1}`}</h3>
                    <p>{ch[2] || ''}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ── 4. Story Photo Gallery ── */}
        <section className="as-section" id="story-photos">
          <div className="as-wrap">
            <div className="as-sec-head">
              <p className="as-sec-kicker">{isAm ? 'የታሪክ ፎቶዎች' : 'Archival Photo Gallery'}</p>
              <h2 className="as-sec-title">
                {isAm ? 'የቅርስና የአገልግሎት ፎቶዎች' : 'Images from Their Story & Ministry'}
              </h2>
            </div>

            <div className="as-photos-grid">
              {photos.map((photo, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="as-photo-card"
                  onClick={() => setLightboxIdx(idx)}
                >
                  <div className="as-photo-media">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveMediaUrl(photo.src)}
                      alt={photo.caption || patronName}
                      loading="lazy"
                    />
                    {photo.year && <span className="as-photo-year">{photo.year}</span>}
                  </div>
                  <div className="as-photo-body">
                    <h3>{photo.caption || `Archival Photo #${idx + 1}`}</h3>
                    {photo.description && <p>{photo.description}</p>}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ── 5. Video Stories & Tributes ── */}
        <section className="as-section alt" id="story-videos">
          <div className="as-wrap">
            <div className="as-sec-head">
              <p className="as-sec-kicker">{isAm ? 'የታሪክ ቪዲዮዎች' : 'Video Stories & Tributes'}</p>
              <h2 className="as-sec-title">
                {isAm ? 'ስለ ታሪካቸው የሚተርኩ ቪዲዮዎች' : 'Videos Telling the Story'}
              </h2>
            </div>

            {videos.length === 0 ? (
              <div className="as-empty-videos">
                <p style={{ margin: 0, fontSize: 15.5, fontWeight: 600, color: 'var(--navy)' }}>
                  {isAm
                    ? 'ቪዲዮዎች በአስተዳዳሪው ሲጨመሩ እዚህ ይታያሉ።'
                    : 'Video documentaries and tributes will appear here once uploaded by an Admin or Super Admin under Website → Abune Diskoros Story.'}
                </p>
              </div>
            ) : (
              <div className="as-videos-grid">
                {videos.map((vid, idx) => {
                  const rawUrl = resolveMediaUrl(vid.url);
                  const ytId = extractYouTubeId(rawUrl);
                  return (
                    <article key={idx} className="as-video-card">
                      <div className="as-video-player-wrap">
                        {ytId ? (
                          <iframe
                            src={`https://www.youtube.com/embed/${ytId}`}
                            title={vid.title || `Abune Diskoros Video ${idx + 1}`}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        ) : (
                          <video
                            src={rawUrl}
                            poster={vid.poster ? resolveMediaUrl(vid.poster) : undefined}
                            controls
                            playsInline
                            preload="metadata"
                          />
                        )}
                      </div>
                      <div className="as-video-meta">
                        {vid.duration && <span className="as-video-duration">{vid.duration}</span>}
                        <h3>{vid.title || `Video Story #${idx + 1}`}</h3>
                        {vid.description && <p>{vid.description}</p>}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* ── Photo Lightbox Modal ── */}
      {lightboxIdx !== null && photos[lightboxIdx] && (
        <div
          className="as-lightbox"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxIdx(null)}
        >
          <div className="as-lightbox-card" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={resolveMediaUrl(photos[lightboxIdx].src)}
              alt={photos[lightboxIdx].caption || patronName}
              className="as-lightbox-img"
            />
            <div className="as-lightbox-caption">
              <div>
                <strong style={{ fontSize: 18, display: 'block', fontFamily: 'Cormorant Garamond, serif' }}>
                  {photos[lightboxIdx].caption}
                </strong>
                {photos[lightboxIdx].description && (
                  <small style={{ color: 'rgba(227,238,248,0.85)', fontSize: 13 }}>
                    {photos[lightboxIdx].description}
                  </small>
                )}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="as-lightbox-btn"
                      onClick={() => setLightboxIdx((lightboxIdx - 1 + photos.length) % photos.length)}
                    >
                      ← Prev
                    </button>
                    <button
                      type="button"
                      className="as-lightbox-btn"
                      onClick={() => setLightboxIdx((lightboxIdx + 1) % photos.length)}
                    >
                      Next →
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="as-lightbox-btn"
                  onClick={() => setLightboxIdx(null)}
                >
                  Close ✕
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer compact={false} />
    </div>
  );
}
