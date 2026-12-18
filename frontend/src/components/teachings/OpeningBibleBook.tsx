'use client';

import React, { useEffect, useMemo, useState } from 'react';

export interface BibleTeachingPreview {
  id: string;
  title: string;
  titleAm?: string;
  who: string;
  category: string;
  categoryAm?: string;
  description: string;
  descriptionAm?: string;
  videoId?: string;
  duration?: string;
  pdfUrl?: string | null;
  pdfPages?: string;
}

interface OpeningBibleBookProps {
  teachings: BibleTeachingPreview[];
  isAm: boolean;
  onSelectTeaching: (teaching: BibleTeachingPreview) => void;
}

interface ScriptureSpread {
  chapterLabelEn: string;
  chapterLabelAm: string;
  verseEn: string;
  verseAm: string;
  refEn: string;
  refAm: string;
  teaching: BibleTeachingPreview;
}

/**
 * Interactive 3D opening Holy Bible book showcase for the Teachings / Bible page.
 * Smoothly opens after mount and lets visitors turn spreads or jump straight to a lesson.
 */
export function OpeningBibleBook({
  teachings,
  isAm,
  onSelectTeaching,
}: OpeningBibleBookProps) {
  const [isBookOpen, setIsBookOpen] = useState(false);
  const [spreadIndex, setSpreadIndex] = useState(0);
  const [flipState, setFlipState] = useState<'idle' | 'next' | 'prev'>('idle');

  // Open the Holy Bible automatically shortly after mount unless reduced motion is preferred.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setIsBookOpen(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setIsBookOpen(true);
    }, 360);
    return () => window.clearTimeout(timer);
  }, []);

  const spreads: ScriptureSpread[] = useMemo(() => {
    const safeList = teachings.length > 0 ? teachings : [];
    const bibleTeaching =
      safeList.find(
        (t) =>
          t.category.toLowerCase().includes('scripture') ||
          t.category.toLowerCase().includes('bible') ||
          t.title.toLowerCase().includes('bible')
      ) || safeList[0];

    const dogmaTeaching =
      safeList.find((t) => t.id !== bibleTeaching?.id && Boolean(t.videoId)) ||
      safeList[1] ||
      bibleTeaching;

    const wisdomTeaching =
      safeList.find(
        (t) => t.id !== bibleTeaching?.id && t.id !== dogmaTeaching?.id
      ) ||
      safeList[2] ||
      bibleTeaching;

    if (!bibleTeaching) return [];

    return [
      {
        chapterLabelEn: 'Holy Scripture · I',
        chapterLabelAm: 'ቅዱስ መጽሐፍ · ፩',
        verseEn: '“Your word is a lamp to my feet and a light to my path.”',
        verseAm: '«ቃልህ ለእግሬ መብራት፥ ለመንገዴም ብርሃን ነው።»',
        refEn: 'Psalm 119:105',
        refAm: 'መዝሙረ ዳዊት 119:105',
        teaching: bibleTeaching,
      },
      {
        chapterLabelEn: 'Orthodox Dogma · II',
        chapterLabelAm: 'ኦርቶዶክሳዊ ትምህርት · ፪',
        verseEn:
          '“All Scripture is breathed out by God and profitable for teaching and training in righteousness.”',
        verseAm: '«የእግዚአብሔር መንፈስ ያለበት መጽሐፍ ሁሉ ለትምህርትና ለተግሣጽ ይጠቅማል።»',
        refEn: '2 Timothy 3:16',
        refAm: '2ኛ ጢሞቴዎስ 3:16',
        teaching: dogmaTeaching,
      },
      {
        chapterLabelEn: 'Spiritual Wisdom · III',
        chapterLabelAm: 'መንፈሳዊ ጥበብ · ፫',
        verseEn:
          '“Grow in the grace and knowledge of our Lord and Savior Jesus Christ.”',
        verseAm: '«በጌታችንና በመድኃኒታችን በኢየሱስ ክርስቶስ ጸጋና እውቀት እደጉ።»',
        refEn: '2 Peter 3:18',
        refAm: '2ኛ ጴጥሮስ 3:18',
        teaching: wisdomTeaching,
      },
    ];
  }, [teachings]);

  const activeSpread = spreads[spreadIndex] || spreads[0];
  if (!activeSpread) return null;

  const turnPage = (dir: 'next' | 'prev') => {
    if (!isBookOpen) {
      setIsBookOpen(true);
      return;
    }
    if (flipState !== 'idle' || spreads.length <= 1) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const nextIdx =
      dir === 'next'
        ? (spreadIndex + 1) % spreads.length
        : (spreadIndex - 1 + spreads.length) % spreads.length;

    if (prefersReduced) {
      setSpreadIndex(nextIdx);
      return;
    }

    setFlipState(dir);
    window.setTimeout(() => {
      setSpreadIndex(nextIdx);
    }, 220);
    window.setTimeout(() => {
      setFlipState('idle');
    }, 480);
  };

  const { teaching } = activeSpread;
  const lessonTitle = isAm && teaching.titleAm ? teaching.titleAm : teaching.title;
  const lessonDesc =
    isAm && teaching.descriptionAm ? teaching.descriptionAm : teaching.description;
  const lessonCat =
    isAm && teaching.categoryAm ? teaching.categoryAm : teaching.category;

  return (
    <article
      className="bible-stage"
      aria-label={isAm ? 'የተከፈተ መጽሐፍ ቅዱስ' : 'Interactive Holy Bible'}
    >
      <div className="bible-ambient-glow" aria-hidden="true" />

      <div className="bible-scene">
        <div className={`bible-book ${isBookOpen ? 'is-open' : ''}`}>
          {/* Back cover + right parchment page stack */}
          <div className="bible-right-half">
            <div className="bible-edges-right" aria-hidden="true" />

            <div className="bible-page bible-page-right">
              <div className="bible-page-frame">
                <span className="bible-eyebrow">
                  {lessonCat}
                  {teaching.videoId ? (isAm ? ' · ቪዲዮ' : ' · Video') : ''}
                  {teaching.pdfUrl ? ' · PDF' : ''}
                </span>

                <h2 className={isAm && teaching.titleAm ? 'am' : ''}>{lessonTitle}</h2>
                <p className={isAm && teaching.descriptionAm ? 'am' : ''}>{lessonDesc}</p>

                <div className="bible-page-meta">
                  <span>{teaching.who}</span>
                  {(teaching.duration || teaching.pdfPages) && (
                    <span>{teaching.duration || teaching.pdfPages}</span>
                  )}
                </div>

                <div className="bible-page-actions">
                  <button
                    type="button"
                    className="bible-study-btn"
                    tabIndex={isBookOpen ? 0 : -1}
                    aria-hidden={!isBookOpen}
                    onClick={() => onSelectTeaching(teaching)}
                  >
                    {isAm ? 'ትምህርቱን ክፈት →' : 'Open Lesson →'}
                  </button>
                </div>
              </div>
              <span className="bible-page-num" aria-hidden="true">
                {(spreadIndex + 1) * 2}
              </span>
            </div>
          </div>

          {/* Animated page-turn leaf */}
          {flipState !== 'idle' && (
            <div
              className={`bible-turning-leaf is-flipping-${flipState}`}
              aria-hidden="true"
            />
          )}

          {/* Front cover that swings open around the spine to reveal the left scripture page */}
          <div className="bible-cover">
            <div className="bible-cover-front" aria-hidden={isBookOpen}>
              <button
                type="button"
                className="bible-cover-trigger"
                tabIndex={isBookOpen ? -1 : 0}
                onClick={() => setIsBookOpen(true)}
                aria-label={isAm ? 'መጽሐፍ ቅዱስን ክፈት' : 'Open the Holy Bible'}
              >
                <span className="bible-spine-crease" aria-hidden="true" />
                <span className="bible-cover-border" aria-hidden="true">
                  <svg
                    className="bible-cross-emblem"
                    viewBox="0 0 64 64"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M32 6v52M14 26h36M26 11h12M26 53h12M18 20v12M46 20v12"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                    <circle
                      cx="32"
                      cy="26"
                      r="5"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  </svg>
                  <small className="am">መጽሐፍ ቅዱስ</small>
                  <strong>HOLY BIBLE</strong>
                  <span className="bible-cover-sub">
                    {isAm ? 'ለመክፈት ይንኩ' : 'Tap to Open'}
                  </span>
                </span>
              </button>
            </div>

            <div className="bible-cover-back" aria-hidden={!isBookOpen}>
              <div className="bible-edges-left" aria-hidden="true" />
              <div className="bible-page bible-page-left">
                <span className="bible-ribbon" aria-hidden="true" />
                <div className="bible-page-frame bible-verse-frame">
                  <span className="bible-eyebrow bible-eyebrow-red">
                    {isAm ? activeSpread.chapterLabelAm : activeSpread.chapterLabelEn}
                  </span>
                  <blockquote className={isAm ? 'am' : ''}>
                    {isAm ? activeSpread.verseAm : activeSpread.verseEn}
                  </blockquote>
                  <cite className={isAm ? 'am' : ''}>
                    — {isAm ? activeSpread.refAm : activeSpread.refEn}
                  </cite>
                </div>
                <span className="bible-page-num" aria-hidden="true">
                  {spreadIndex * 2 + 1}
                </span>
              </div>
            </div>
          </div>

          <div className="bible-center-spine" aria-hidden="true" />
        </div>
      </div>

      {/* Tactile Book Controls */}
      <div className="bible-controls">
        <button
          type="button"
          className="bible-ctrl-btn"
          onClick={() => setIsBookOpen((prev) => !prev)}
        >
          {isBookOpen
            ? isAm
              ? 'መጽሐፉን ዝጋ'
              : 'Close Book'
            : isAm
            ? 'መጽሐፍ ቅዱስን ክፈት'
            : 'Open Bible'}
        </button>

        <div className="bible-page-nav" role="group" aria-label="Bible pages">
          <button
            type="button"
            className="bible-nav-arrow"
            onClick={() => turnPage('prev')}
            aria-label={isAm ? 'ቀዳሚ ገጽ' : 'Previous spread'}
          >
            ‹
          </button>
          <span className="bible-spread-count">
            {spreadIndex + 1} / {spreads.length}
          </span>
          <button
            type="button"
            className="bible-nav-arrow"
            onClick={() => turnPage('next')}
            aria-label={isAm ? 'ቀጣይ ገጽ' : 'Next spread'}
          >
            ›
          </button>
        </div>
      </div>
    </article>
  );
}
