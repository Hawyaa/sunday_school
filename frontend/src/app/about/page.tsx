'use client';

import React from 'react';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import { useHomeReveal } from '@/app/useHomeReveal';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import {
  useCmsPage,
  getSection,
  getFieldVal,
  getIntroVal,
  resolveMediaUrl,
} from '@/lib/cmsStore';
import './about.css';

function getStoryExcerpt(raw: string): { excerpt: string; truncated: boolean } {
  const clean = raw.trim().replace(/\s+/g, ' ');
  if (!clean) return { excerpt: '', truncated: false };
  const sentences = clean.match(/[^.!?።]+[.!?።]+/g) || [clean];
  if (sentences.length > 2) {
    const two = sentences.slice(0, 2).join(' ').trim();
    if (two.length <= 230) {
      return { excerpt: two, truncated: true };
    }
    const one = sentences[0].trim();
    if (one.length <= 220) {
      return { excerpt: one, truncated: true };
    }
  }
  if (clean.length > 175) {
    if (sentences.length >= 2 && sentences[0].trim().length >= 60 && sentences[0].trim().length <= 190) {
      return { excerpt: sentences[0].trim(), truncated: true };
    }
    const cut = clean.slice(0, 175);
    const lastSpace = cut.lastIndexOf(' ');
    return {
      excerpt: (lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trim(),
      truncated: true,
    };
  }
  return { excerpt: clean, truncated: false };
}

function pickCustomized(primary: string, fallback: string, defaultVal: string): string {
  const p = primary.trim();
  const f = fallback.trim();
  const d = defaultVal.trim();
  if (p && p !== d) return p;
  if (f && f !== d) return f;
  return p || f || defaultVal;
}

export default function AboutPage() {
  const { locale } = useAppStore();
  const isAm = locale === 'am';
  const rootRef = useHomeReveal();

  const { page: aboutCms, isSectionVisible } = useCmsPage('about');
  const { page: abuneCms } = useCmsPage('abune-diskoros');
  const hSec = getSection(aboutCms, 'h');
  const lgSec = getSection(aboutCms, 'lg');
  const abHeroSec = getSection(abuneCms, 'hero');
  const abStorySec = getSection(abuneCms, 'story');
  const tlSec = getSection(aboutCms, 'tl');
  const mvSec = getSection(aboutCms, 'mv');
  const scSec = getSection(aboutCms, 'sc');
  const ssSec = getSection(aboutCms, 'ss');
  const mwSec = getSection(aboutCms, 'mw');
  const ctaSec = getSection(aboutCms, 'cta');

  const defaultLegacyPhoto = '/images/abune-diskoros-portrait.png';
  const legacyPhoto =
    resolveMediaUrl(
      pickCustomized(
        getFieldVal(lgSec, 'Portrait photo', defaultLegacyPhoto, false),
        getFieldVal(abHeroSec, 'Portrait photo', defaultLegacyPhoto, false),
        defaultLegacyPhoto
      )
    ) || defaultLegacyPhoto;

  const legacyPillars = lgSec?.sub?.items || [
    ['Gospel', 'Spread the faith'],
    ['Church', 'Strengthened the body'],
    ['Faithful', 'Uplifted the lives'],
  ];

  const timelineItems = tlSec?.items || [
    ['1998', 'The Beginning', 'Our ministry began, gathering the faithful in prayer and study.'],
    ['2006', 'Digital Platform', 'Teachings and study materials began reaching the community online.'],
    ['2012', 'Constant Expansion', 'Hymns, scripture study and outreach were added to our work.'],
  ];

  const mvvItems = mvSec?.items || [
    ['Our Mission', 'To proclaim the Gospel, nurture the faithful and serve the community with love.'],
    ['Our Vision', 'A united, learned and compassionate church family, rooted in the faith of our fathers.'],
    ['Our Values', 'Faith, Community, Knowledge, Compassion, Integrity'],
  ];

  const ssNumbers = ssSec?.sub?.items || [
    ['Students', '200+'],
    ['Teachers', '20'],
    ['Years', '15'],
  ];

  const serveWays = mwSec?.items || [
    ['Worship & Spiritual Music', 'Join the choir and the ministry that leads our services.', '/mezmur'],
    ['Community Service', 'Support families in need through outreach and charity work.', '/announcements'],
    ['Cultural Heritage', 'Preserve the heritage, language and traditions of the Church.', '/teachings'],
    ['Events & Gatherings', 'Celebrate feasts, festivals and fellowship through the year.', '/events'],
  ];

  const pillarGlyphs = ['†', '☗', '❖'];

  return (
    <div ref={rootRef} className="about-page min-h-screen flex flex-col">
      <Header />

      <main className="flex-1">
        {/* ── 2. Full-Bleed Cream-Shade Architectural Hero Section ── */}
        <section className="about-cream-hero" aria-label={isAm ? 'ስለ እኛ' : 'About Us'}>
          {/* Full-Bleed Church Architecture Photo */}
          <img
            src={resolveMediaUrl(getFieldVal(hSec, 'Church hero photo', '/images/about-church.jpg', false)) || '/images/about-church.jpg'}
            alt={isAm ? 'የደብረ ዲዮስቆሮስ ቤተክርስቲያን' : 'Debre Dioskoros Ethiopian Orthodox Church'}
            className="about-cream-hero-img"
            onError={(e) => {
              const target = e.currentTarget as HTMLImageElement;
              if (!target.src.includes('about-church.jpg')) {
                target.src = '/images/about-church.jpg';
              }
            }}
          />

          {/* Ultra-smooth Multi-Stop Cream Dissolve (#F8F0E5) */}
          <div className="about-cream-shade" aria-hidden="true" />

          {/* Foreground Hero Container */}
          <div className="about-cream-hero-inner">
            <div className="about-cream-hero-copy rv">
              {/* Eyebrow Pill */}
              <div className="about-cream-pill">
                <span aria-hidden="true">†</span>
                <span>
                  {getFieldVal(
                    hSec,
                    'Eyebrow pill',
                    isAm ? 'የእምነትና የአገልግሎት ማዕከል' : 'Our Faith · Our Mission · Our Community',
                    isAm
                  )}
                </span>
              </div>

              {/* About Us Serif Headline */}
              <h1 className="about-cream-title">
                {getFieldVal(hSec, 'Title', isAm ? 'ስለ እኛ' : 'About Us', isAm)}
              </h1>

              {/* Hand-drawn Warm Gold Brush Stroke Underline */}
              <svg
                className="about-cream-brush"
                viewBox="0 0 180 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  d="M3 10.5C44 5.5 112 2.5 176 5.5"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path
                  d="M18 14.5C58 10.5 104 9.5 142 11.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  opacity="0.7"
                />
              </svg>

              {/* Italic Serif Subheadline */}
              <p className="about-cream-tagline">
                {getFieldVal(
                  hSec,
                  'Tagline',
                  isAm
                    ? 'የጸሎት፣ የመንፈሳዊ ዕድገትና የዘላለማዊ ቅርስ ማኅደር።'
                    : 'A sanctuary of prayer, spiritual growth, and enduring heritage.',
                  isAm
                )}
              </p>

              {/* Mission Copy */}
              <p className="about-cream-intro">
                {getFieldVal(
                  hSec,
                  'Intro paragraph',
                  isAm
                    ? 'የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተክርስቲያንን ቅዱስ ትውፊትና እምነት በመጠበቅ፣ ምእመናንንና ወጣቶችን በወንጌል እውነትና በክርስቲያናዊ ፍቅር የምናገለግል ማኅበረሰብ ነን።'
                    : 'Dedicated to preserving the sacred traditions of the Ethiopian Orthodox Tewahedo Church, uplifting families, and nurturing generations in living faith, wisdom, and fellowship.',
                  isAm
                )}
              </p>

              {/* Circular Navy Arrow Button + Text CTA */}
              <div className="about-cream-actions">
                <a className="about-cream-primary-cta" href="#legacy">
                  <span className="about-cream-arrow-circle" aria-hidden="true">
                    <svg
                      width="19"
                      height="19"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </span>
                  <span>{isAm ? 'ቅርሳችንን ይወቁ' : 'Explore Our Story'}</span>
                </a>

                <a className="about-cream-secondary-cta" href="#journey">
                  {isAm ? 'የጉዟችን ታሪክ' : 'Our Journey'}
                </a>
              </div>
            </div>

            {/* Subtle Location Badge on the Bottom Right over the Church Photo */}
            <div className="about-cream-loc-wrap rv" style={{ '--d': '.15s' } as React.CSSProperties}>
              <div className="about-cream-loc-badge">
                <span className="about-cream-loc-emblem" aria-hidden="true">†</span>
                <div className="about-cream-loc-copy">
                  <div className="about-cream-loc-title">
                    {getFieldVal(hSec, 'Badge heading', isAm ? 'ደብረ ዲዮስቆሮስ' : 'Debre Dioskoros', isAm)}
                  </div>
                  <div className="about-cream-loc-sub">
                    {getFieldVal(hSec, 'Badge caption', isAm ? 'አዲስ አበባ፣ ኢትዮጵያ' : 'Addis Ababa, Ethiopia', isAm)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 3. Legacy Section: The Archival Chronicle of Abune Diskoros ── */}
        {isSectionVisible('lg') && (
          <section className="about-legacy-chronicle" id="legacy" aria-label={isAm ? 'የብፁዕ አቡነ ዲዮስቆሮስ ቅርስ' : 'The Legacy of Abune Diskoros'}>
            <div className="w">
              <div className="legacy-chronicle-stage">
                <div className="chronicle-monument-col rv">
                  <div className="monument-arch-case">
                    <div className="monument-portrait-viewport">
                      <img
                        src={legacyPhoto}
                        alt={getFieldVal(lgSec, 'Patron name', isAm ? 'ብፁዕ አቡነ ዲዮስቆሮስ' : 'His Grace Abune Diskoros', isAm)}
                        loading="lazy"
                        className="monument-portrait-photo"
                        onError={(e) => {
                          const target = e.currentTarget as HTMLImageElement;
                          if (!target.src.includes('abune-diskoros-portrait.png')) {
                            target.src = '/images/abune-diskoros-portrait.png';
                          }
                        }}
                      />
                      <div className="monument-vignette" aria-hidden="true" />
                    </div>

                    <div className="monument-plaque-block">
                      <div className="plaque-header-row">
                        <span className="plaque-years-badge">{getFieldVal(lgSec, 'Years caption', '1930 – 2008', false)}</span>
                        <span className="plaque-cross">†</span>
                      </div>
                      <h3 className="plaque-patron-name">
                        {getFieldVal(lgSec, 'Patron name', isAm ? 'ብፁዕ አቡነ ዲዮስቆሮስ' : 'His Grace Abune Diskoros', isAm)}
                      </h3>
                      <p className="plaque-patron-calling">
                        {getFieldVal(lgSec, 'Role caption', isAm ? 'እረኛና መምህር' : 'Shepherd & Teacher', isAm)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="chronicle-narrative-col rv" style={{ '--d': '.12s' } as React.CSSProperties}>
                  <div className="chronicle-intro">
                    <div className="chronicle-eyebrow">
                      <span className="eyebrow-accent-icon">❖</span>
                      <span>{getFieldVal(lgSec, 'Eyebrow', isAm ? 'ታሪካችንና ቅርሳችን' : 'Our Sacred Legacy', isAm)}</span>
                    </div>
                    <h2 className="chronicle-headline">
                      {getFieldVal(lgSec, 'Heading', isAm ? 'የብፁዕ አቡነ ዲዮስቆሮስ መንፈሳዊ ቅርስ' : 'The Legacy of Abune Diskoros', isAm)}
                    </h2>
                  </div>

                  <div className="chronicle-story-card">
                    <div className="chronicle-dropcap" aria-hidden="true">“</div>
                    {(() => {
                      const defaultStory = isAm
                        ? 'ብፁዕ አቡነ ዲዮስቆሮስ ጥልቅ እምነት ያላቸው፣ ራእይ የነበራቸውና የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተክርስቲያንን ያለመታከት ያገለገሉ አባት ነበሩ። ሕይወታቸውን ወንጌልን ለማዳረስ፣ ቤተክርስቲያንን ለማጽናት እና የምእመናንን መንፈሳዊና ማኅበራዊ ሕይወት ከፍ ለማድረግ ሰጥተዋል።'
                        : 'Abune Diskoros was a visionary bishop, a man of deep faith, and a tireless servant of the Ethiopian Orthodox Tewahedo Church. He dedicated his life to spreading the Gospel, strengthening the Church, and uplifting the spiritual and societal life of the faithful.';
                      const fullStory = pickCustomized(
                        getFieldVal(lgSec, 'Story paragraph', defaultStory, isAm),
                        getFieldVal(abStorySec, 'Lead summary', defaultStory, isAm),
                        defaultStory
                      );
                      const { excerpt, truncated } = getStoryExcerpt(fullStory);
                      return (
                        <p className="chronicle-body-text">
                          {excerpt}
                          {truncated ? '… ' : ' '}
                          <Link href="/about/abune-diskoros" className="chronicle-read-more">
                            <span>{isAm ? 'ተጨማሪ ያንብቡ' : 'Read more'}</span>
                            <span className="read-more-arrow" aria-hidden="true">→</span>
                          </Link>
                        </p>
                      );
                    })()}
                  </div>

                  <div className="chronicle-triptych-wrap">
                    <span className="triptych-label">
                      {isAm ? 'የአገልግሎት ሦስቱ መሠረቶች' : 'Three Pillars of Ministry'}
                    </span>

                    <div className="chronicle-triptych">
                      {legacyPillars.map((pil, idx) => (
                        <div key={idx} className="triptych-cell">
                          <div className="triptych-glyph">{pillarGlyphs[idx % pillarGlyphs.length]}</div>
                          <div className="triptych-info">
                            <h4 className="triptych-title">{pil[0] || ''}</h4>
                            <span className="triptych-desc">{pil[1] || ''}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="chronicle-action-bar">
                    <a className="btn bn chronicle-cta-btn" href="#journey">
                      <span>{getFieldVal(lgSec, 'Button label', isAm ? 'የጉዟችን ታሪክ' : 'Our journey', isAm)}</span>
                      <svg className="cta-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <line x1="5" y1="12" x2="19" y2="12" />
                        <polyline points="12 5 19 12 12 19" />
                      </svg>
                    </a>
                    <p className="chronicle-motto">
                      {getFieldVal(lgSec, 'Motto', isAm ? 'በእምነት የጸና ዘመን ተሻጋሪ ቅርስ' : 'A timeless heritage grounded in faith', isAm)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ── 4. Journey Timeline ── */}
        {isSectionVisible('tl') && (
          <section id="journey">
            <div className="w">
              <div className="rv">
                <p className="eb">{getIntroVal(tlSec, 'Eyebrow', isAm ? 'የጉዞ ማኅደር' : 'Our Journey', isAm)}</p>
                <h2>{getIntroVal(tlSec, 'Heading', isAm ? 'የእምነትና የአገልግሎት ጎዳና' : 'A Path of Faith and Service', isAm)}</h2>
                <p className="bd">
                  {getIntroVal(
                    tlSec,
                    'Intro text',
                    isAm
                      ? 'እያንዳንዱ ወሳኝ ምዕራፍ የተጀመረው ከአንድ ዓላማ ነው፦ እምነት ሕያው ሆኖ ለእያንዳንዱ የማኅበረሰብ አባል ተደራሽ እንዲሆን ማድረግ።'
                      : 'Every milestone grew from one aim: keeping the faith alive and within reach of every member of the community.',
                    isAm
                  )}
                </p>
              </div>

              <ol className="tl">
                {timelineItems.map((item, idx) => (
                  <li key={idx} className="node rv" style={{ '--d': `${idx * 0.12}s` } as React.CSSProperties}>
                    <span className="dot"></span>
                    <b className="yr">{item[0] || ''}</b>
                    <h3>{item[1] || ''}</h3>
                    <p>{item[2] || ''}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        )}

        {/* ── 5. Mission & Vision Section ── */}
        {isSectionVisible('mv') && (
          <section className="mvv">
            <div className="w">
              <div className="mh rv">
                <div>
                  <p className="eb">{getIntroVal(mvSec, 'Eyebrow', isAm ? 'ተልእኮና ራእይ' : 'Our Mission & Vision', isAm)}</p>
                  <h2 style={{ margin: 0 }}>
                    {getIntroVal(mvSec, 'Heading', isAm ? 'በእምነት እየተመራን፣ በአገልግሎት እየተጋን' : 'Guided by Faith, Driven by Service', isAm)}
                  </h2>
                </div>
                <p className="bd">
                  {getIntroVal(
                    mvSec,
                    'Intro text',
                    isAm
                      ? 'የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተክርስቲያንን መንፈሳዊ ቅርስ በአምልኮ፣ በትምህርት እና እርስ በርስ በመተሳሰብ ለመጠበቅና ለማካፈል ቆርጠን ተነስተናል።'
                      : 'We are committed to preserving and sharing the spiritual heritage of the Ethiopian Orthodox Tewahedo Church through worship, learning and care for one another.',
                    isAm
                  )}
                </p>
              </div>

              <div className="cards">
                {mvvItems.map((card, idx) => {
                  const isValues = idx === 2 || (card[0] || '').toLowerCase().includes('value');
                  return (
                    <div
                      key={idx}
                      className={`card ${idx === 1 ? 'dark' : ''} rv`}
                      style={{ '--d': `${idx * 0.1}s` } as React.CSSProperties}
                    >
                      <h3>{card[0] || ''}</h3>
                      {isValues ? (
                        <ul className="vals">
                          {(card[1] || '')
                            .split(',')
                            .map((v) => v.trim())
                            .filter(Boolean)
                            .map((val, vi) => (
                              <li key={vi}>{val}</li>
                            ))}
                        </ul>
                      ) : (
                        <p>{card[1] || ''}</p>
                      )}
                    </div>
                  );
                })}
              </div>

              {isSectionVisible('sc') && (
                <div className="strip rv">
                  <span className="orn" aria-hidden="true">◆</span>
                  <p>
                    {getFieldVal(
                      scSec,
                      'Verse',
                      isAm ? '«እምነት ከሥራ የተለየ ከሆነ በራሱ የሞተ ነው።»' : 'Faith, if it hath not works, is dead, being alone.',
                      isAm
                    )}
                  </p>
                  <small>{getFieldVal(scSec, 'Reference', isAm ? 'ያዕቆብ 2፥17' : 'JAMES 2:17', isAm)}</small>
                  <span className="orn" aria-hidden="true">◆</span>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ── 6. Sunday School Section ── */}
        {isSectionVisible('ss') && (
          <section className="ss">
            <div className="w ssg">
              <div className="rv">
                <p className="eb ssEb">{isAm ? 'ሰንበት ትምህርት ቤት' : 'Sunday School'}</p>
                <h2>{getFieldVal(ssSec, 'Heading', isAm ? 'የሰንበት ት/ቤት ጉዞ' : 'Sunday School Journey', isAm)}</h2>
                <p className="sub">{getFieldVal(ssSec, 'Subtitle', isAm ? 'ቀጣዩን ትውልድ ማስተማር' : 'Teaching the next generation', isAm)}</p>
                <p className="bd ssLead">
                  {getFieldVal(
                    ssSec,
                    'Paragraph',
                    isAm
                      ? 'የሰንበት ትምህርት ቤታችን ለሕፃናትና ወጣቶች ቅዱሳት መጻሕፍትን፣ ያሬዳዊ ዜማዎችንና የቤተክርስቲያንን ሥርዓት የሚማሩበት እና በክርስቲያናዊ ሕብረት የሚያድጉበት ቅዱስ ስፍራ ነው።'
                      : 'Our Sunday School gives children and young people a place to learn scripture, the hymns and the traditions of the Church, and to grow in Christian fellowship.',
                    isAm
                  )}
                </p>

                <div className="nums">
                  {ssNumbers.map((n, idx) => (
                    <div key={idx}>
                      <b>{n[1] || ''}</b>
                      <small>{n[0] || ''}</small>
                    </div>
                  ))}
                </div>
              </div>

              <figure className="qc rv" style={{ '--d': '.15s' } as React.CSSProperties}>
                <span className="qm" aria-hidden="true">“</span>
                <p>
                  {getFieldVal(
                    ssSec,
                    'Quote',
                    isAm
                      ? '«ሕፃናትን ወደ እኔ ይመጡ ዘንድ ተዉአቸው አትከልክሏቸው፤»'
                      : 'Let the little children come to me, and do not hinder them.',
                    isAm
                  )}
                </p>
                <small>{getFieldVal(ssSec, 'Quote reference', isAm ? 'ማርቆስ 10፥14' : 'MARK 10:14', isAm)}</small>
              </figure>
            </div>
          </section>
        )}

        {/* ── 7. Our Ministries Section ── */}
        {isSectionVisible('mw') && (
          <section className="wy">
            <div className="w">
              <div className="wyHead rv">
                <div>
                  <p className="eb">{getIntroVal(mwSec, 'Eyebrow', isAm ? 'አገልግሎቶቻችን' : 'Our Ministries', isAm)}</p>
                  <h2 style={{ margin: 0 }}>{getIntroVal(mwSec, 'Heading', isAm ? 'የተለያዩ የአገልግሎት ዘርፎች' : 'More Ways to Serve', isAm)}</h2>
                </div>
                <p className="bd">
                  {getIntroVal(
                    mwSec,
                    'Intro text',
                    isAm
                      ? 'በልዩ ልዩ አገልግሎቶቻችን፣ የትምህርትና የማኅበረሰብ መርሐ ግብሮቻችን እያንዳንዱ አባል የሚያድግበትና የበረከት ተካፋይ የሚሆንበት ዕድል አለ።'
                      : 'Through our ministries, education and community programs, there is a place for every member to grow and to give.',
                    isAm
                  )}
                </p>
              </div>

              <div className="ways">
                {serveWays.map((way, idx) => (
                  <Link
                    key={idx}
                    className="way rv"
                    style={{ '--d': `${idx * 0.08}s` } as React.CSSProperties}
                    href={way[2] || '/events'}
                  >
                    <span className="dia"></span>
                    <h3>{way[0] || ''}</h3>
                    <p>{way[1] || ''}</p>
                    <u>{isAm ? 'ተጨማሪ ይመልከቱ →' : 'Learn more →'}</u>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ── 8. Call to Action Banner ── */}
        {isSectionVisible('cta') && (
          <section className="cbs">
            <div className="cb rv">
              <div className="w">
                <span className="am">{getFieldVal(ctaSec, 'Amharic calligraphy', 'ጥበብ ለጉዞዎ', false)}</span>
                <h2>{getFieldVal(ctaSec, 'Heading', 'Faith • Culture • Community', false)}</h2>
                <p>
                  {getFieldVal(
                    ctaSec,
                    'Text',
                    isAm
                      ? 'የቤተክርስቲያኗን ትምህርት፣ ሥርዓትና ቅርስ ለቀጣዩ ትውልድ ማስተላለፍ የሁላችንም ተልእኮ ነው።'
                      : 'Our mission is to share the teachings and heritage of the Church with every generation.',
                    isAm
                  )}
                </p>
                <div className="row">
                  <Link className="btn bg" href={getFieldVal(ctaSec, 'Button 1 link', '/teachings', false)}>
                    {getFieldVal(ctaSec, 'Button 1', isAm ? 'ትምህርት ጀምር' : 'Start learning', isAm)}
                  </Link>
                  <Link className="btn bo" href={getFieldVal(ctaSec, 'Button 2 link', '/contact', false)}>
                    {getFieldVal(ctaSec, 'Button 2', isAm ? 'ያግኙን' : 'Contact us', isAm)}
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer compact={false} />
    </div>
  );
}
