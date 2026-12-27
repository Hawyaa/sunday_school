'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { useAppStore } from '@/lib/store';
import { useCmsPage, getSection, getFieldVal } from '@/lib/cmsStore';
import './mezmur.css';

type CategoryKey = 'feast' | 'gubae' | 'mary' | 'tekle';

interface MezmurCollection {
  key: CategoryKey;
  eyebrow: string;
  eyebrowAm: string;
  countLabel: string;
  countLabelAm: string;
  titleAm: string;
  titleEn: string;
  description: string;
  descriptionAm: string;
  ctaLabel: string;
  ctaLabelAm: string;
  image: string;
  alt: string;
}

interface HymnItem {
  id: string;
  num: string;
  category: CategoryKey;
  categoryLabel: string;
  categoryLabelAm: string;
  titleAm: string;
  titleEn: string;
  subtitle: string;
  subtitleAm: string;
  meta: string;
  metaAm: string;
  duration: string;
  durationSec: number;
  hasAudio: boolean;
  hasLyrics: boolean;
  lyricsAm: string[];
  lyricsEn: string;
  audioUrl: string;
}

const SAMPLE_AUDIO = 'https://cdn.freesound.org/previews/612/612089_11861866-lq.mp3';

const COLLECTIONS: MezmurCollection[] = [
  {
    key: 'feast',
    eyebrow: 'Feast Days',
    eyebrowAm: 'የአክብሮት በዓላት',
    countLabel: '34 Mezmurs',
    countLabelAm: '34 መዝሙራት',
    titleAm: 'የአክብሮት በዓላት መዝሙር',
    titleEn: 'Feast Day Hymns',
    description:
      'Mezmurs for honoring and celebrating religious feast days, Meskel, Timket, and seasonal solemnities.',
    descriptionAm:
      'ለመስቀል፣ ለጥምቀት እና ለታላላቅ ዓመታዊ የቤተክርስቲያን በዓላት የተዘጋጁ የክብር መዝሙራት።',
    ctaLabel: 'Explore 34 Mezmurs',
    ctaLabelAm: '34 መዝሙራትን ይመልከቱ',
    image: '/images/gallery-5.jpg',
    alt: 'Ethiopian Orthodox feast day celebration inside the sanctuary',
  },
  {
    key: 'gubae',
    eyebrow: 'Gubae Gatherings',
    eyebrowAm: 'የጉባኤ መዝሙር',
    countLabel: '42 Mezmurs',
    countLabelAm: '42 መዝሙራት',
    titleAm: 'የጉባኤ መዝሙር',
    titleEn: 'Gubae Fellowship Hymns',
    description:
      'Spiritual songs performed during religious gatherings (Gubae) and Sunday School fellowships.',
    descriptionAm:
      'በጉባኤያት እና በሰንበት ትምህርት ቤት አንድነት መርሐ ግብሮች የሚዘመሩ መንፈሳዊ መዝሙራት።',
    ctaLabel: 'Explore 42 Mezmurs',
    ctaLabelAm: '42 መዝሙራትን ይመልከቱ',
    image: '/images/gallery-3.jpg',
    alt: 'Ethiopian Orthodox congregation gathered together during worship',
  },
  {
    key: 'mary',
    eyebrow: 'Saint Mary',
    eyebrowAm: 'የማርያም መዝሙር',
    countLabel: '28 Mezmurs',
    countLabelAm: '28 መዝሙራት',
    titleAm: 'የማርያም መዝሙር',
    titleEn: 'Marian Hymns',
    description:
      'Reverent hymns dedicated to Saint Mary, Mother of God, honoring her purity and intercession.',
    descriptionAm:
      'የእመቤታችን ቅድስት ድንግል ማርያምን ንጽሕናና አማላጅነት የሚያወድሱ መዝሙራት።',
    ctaLabel: 'Explore 28 Mezmurs',
    ctaLabelAm: '28 መዝሙራትን ይመልከቱ',
    image: '/images/gallery-1.jpg',
    alt: 'Reverent Ethiopian Orthodox icon of Saint Mary illuminated by candles',
  },
  {
    key: 'tekle',
    eyebrow: 'Saint Tekle Haymanot',
    eyebrowAm: 'የቅዱስ ተክለ ሃይማኖት',
    countLabel: '20 Mezmurs',
    countLabelAm: '20 መዝሙራት',
    titleAm: 'የቅዱስ ተክለ ሃይማኖት መዝሙር',
    titleEn: 'St. Tekle Haymanot Hymns',
    description:
      'Hymns dedicated to Saint Tekle Haymanot, commemorating his monastic prayer and spiritual legacy.',
    descriptionAm:
      'የጻድቁ አባታችን ቅዱስ ተክለ ሃይማኖትን ጸሎትና መንፈሳዊ ተጋድሎ የሚዘክሩ መዝሙራት።',
    ctaLabel: 'Explore 20 Mezmurs',
    ctaLabelAm: '20 መዝሙራትን ይመልከቱ',
    image: '/images/mezmur-tekle.jpg',
    alt: 'Traditional Ethiopian Orthodox illuminated manuscript illustration of Saint Tekle Haymanot',
  },
];

const DEFAULT_HYMNS: HymnItem[] = [
  {
    id: 'h-1',
    num: '01',
    category: 'feast',
    categoryLabel: 'Feast Days',
    categoryLabelAm: 'የአክብሮት በዓላት',
    titleAm: 'እልል በሉ በአንድነት ዘምሩ',
    titleEn: 'Rejoice Together in Sacred Song',
    subtitle: 'Rejoice Together in Sacred Song · Meskel & Major Feasts',
    subtitleAm: 'ለመስቀልና ለታላላቅ በዓላት · የአቡነ ዲዮስቆሮስ መዘምራን',
    meta: 'የአክብሮት በዓላት መዝሙር · Abune Diskoros Choir',
    metaAm: 'የአክብሮት በዓላት መዝሙር · የአቡነ ዲዮስቆሮስ መዘምራን',
    duration: '05:42',
    durationSec: 342,
    hasAudio: true,
    hasLyrics: true,
    lyricsAm: ['እልል በሉ በአንድነት ዘምሩ፤', 'ለእግዚአብሔር ምስጋናን አቅርቡ።'],
    lyricsEn: '“Rejoice and sing together in unity; offer thanksgiving unto the Lord.”',
    audioUrl: SAMPLE_AUDIO,
  },
  {
    id: 'h-2',
    num: '02',
    category: 'feast',
    categoryLabel: 'Feast Days',
    categoryLabelAm: 'የአክብሮት በዓላት',
    titleAm: 'በበዓለ ጥምቀት ሰማያት ተከፈቱ',
    titleEn: 'On the Feast of Epiphany the Heavens Opened',
    subtitle: 'On the Feast of Epiphany the Heavens Opened · Timket Celebration',
    subtitleAm: 'የጥምቀት በዓል መዝሙር · የአቡነ ዲዮስቆሮስ መዘምራን',
    meta: 'የአክብሮት በዓላት መዝሙር · Abune Diskoros Choir',
    metaAm: 'የአክብሮት በዓላት መዝሙር · የአቡነ ዲዮስቆሮስ መዘምራን',
    duration: '06:18',
    durationSec: 378,
    hasAudio: true,
    hasLyrics: false,
    lyricsAm: [],
    lyricsEn: '',
    audioUrl: SAMPLE_AUDIO,
  },
  {
    id: 'h-3',
    num: '03',
    category: 'gubae',
    categoryLabel: 'Gubae',
    categoryLabelAm: 'የጉባኤ መዝሙር',
    titleAm: 'ንቁ ኑ በጉባኤው እንሰብስብ',
    titleEn: 'Come Let Us Gather in the Assembly',
    subtitle: 'Come Let Us Gather in the Assembly · Evening Gubae Fellowship',
    subtitleAm: 'የምሽት ጉባኤ ኅብረት · የሰንበት ትምህርት ቤት መዘምራን',
    meta: 'የጉባኤ መዝሙር · Sunday School Choir',
    metaAm: 'የጉባኤ መዝሙር · የሰንበት ትምህርት ቤት መዘምራን',
    duration: '04:55',
    durationSec: 295,
    hasAudio: true,
    hasLyrics: true,
    lyricsAm: ['ንቁ ኑ በጉባኤው እንሰብስብ፤', 'የእግዚአብሔርን ቃል በፍቅር እንስማ።'],
    lyricsEn: '“Awake, come let us gather in the assembly and hear the Word of God in love.”',
    audioUrl: SAMPLE_AUDIO,
  },
  {
    id: 'h-4',
    num: '04',
    category: 'gubae',
    categoryLabel: 'Gubae',
    categoryLabelAm: 'የጉባኤ መዝሙር',
    titleAm: 'ቃልህ ለእግሬ መብራት ነው',
    titleEn: 'Your Word Is a Lamp Unto My Feet',
    subtitle: 'Your Word Is a Lamp Unto My Feet · Scripture Teaching Gathering',
    subtitleAm: 'የቃለ እግዚአብሔር ጉባኤ · የሰንበት ትምህርት ቤት መዘምራን',
    meta: 'የጉባኤ መዝሙር · Sunday School Choir',
    metaAm: 'የጉባኤ መዝሙር · የሰንበት ትምህርት ቤት መዘምራን',
    duration: 'Lyrics',
    durationSec: 0,
    hasAudio: false,
    hasLyrics: true,
    lyricsAm: [
      'ቃልህ ለእግሬ መብራት ነው፤',
      'ለመንገዴም ብርሃን ነው።',
      'በፍቅርህ መንገድ ምራን አምላካችን።',
    ],
    lyricsEn: '“Your word is a lamp unto my feet and a light unto my path; guide us in Your love.”',
    audioUrl: '',
  },
  {
    id: 'h-5',
    num: '05',
    category: 'mary',
    categoryLabel: 'Saint Mary',
    categoryLabelAm: 'የማርያም መዝሙር',
    titleAm: 'ማርያም ድንግል እመ አምላክ',
    titleEn: 'Virgin Mary Mother of God',
    subtitle: 'Virgin Mary Mother of God · Marian Devotional Hymn',
    subtitleAm: 'የእመቤታችን የምስጋና መዝሙር · የአቡነ ዲዮስቆሮስ መዘምራን',
    meta: 'የማርያም መዝሙር · Abune Diskoros Choir',
    metaAm: 'የማርያም መዝሙር · የአቡነ ዲዮስቆሮስ መዘምራን',
    duration: '06:04',
    durationSec: 364,
    hasAudio: true,
    hasLyrics: true,
    lyricsAm: ['ማርያም ድንግል እመ አምላክ፤', 'በምልጃሽ አስቢን በፊትሽ ስንቆም።'],
    lyricsEn: '“Virgin Mary, Mother of God, remember us in your intercession as we stand before you.”',
    audioUrl: SAMPLE_AUDIO,
  },
  {
    id: 'h-6',
    num: '06',
    category: 'mary',
    categoryLabel: 'Saint Mary',
    categoryLabelAm: 'የማርያም መዝሙር',
    titleAm: 'ሰላም ለኪ ኦ ወላዲተ አምላክ',
    titleEn: 'Peace Be Unto You, O Mother of God',
    subtitle: 'Peace Be Unto You, O Mother of God · Monthly Commemoration (21)',
    subtitleAm: 'በወር በ21 ለእመቤታችን · መሪጌታ ዳዊት',
    meta: 'የማርያም መዝሙር · Merigeta Dawit',
    metaAm: 'የማርያም መዝሙር · መሪጌታ ዳዊት',
    duration: 'Lyrics',
    durationSec: 0,
    hasAudio: false,
    hasLyrics: true,
    lyricsAm: [
      'ሰላም ለኪ ኦ ወላዲተ አምላክ፤',
      'የዓለም ሁሉ መዳን ምክንያት።',
      'ቅድስት ድንግል ማርያም በምልጃሽ አስቢን።',
    ],
    lyricsEn:
      '“Peace be unto you, O Mother of God, vessel of salvation for the whole world; remember us in your intercession.”',
    audioUrl: '',
  },
  {
    id: 'h-7',
    num: '07',
    category: 'tekle',
    categoryLabel: 'St. Tekle Haymanot',
    categoryLabelAm: 'የቅዱስ ተክለ ሃይማኖት',
    titleAm: 'አባታችን ቅዱስ ተክለ ሃይማኖት',
    titleEn: 'Our Father Saint Tekle Haymanot',
    subtitle: 'Our Father Saint Tekle Haymanot · Monthly Commemoration (24)',
    subtitleAm: 'በወር በ24 መታሰቢያ · የአቡነ ዲዮስቆሮስ መዘምራን',
    meta: 'የቅዱስ ተክለ ሃይማኖት መዝሙር · Abune Diskoros Choir',
    metaAm: 'የቅዱስ ተክለ ሃይማኖት መዝሙር · የአቡነ ዲዮስቆሮስ መዘምራን',
    duration: '06:25',
    durationSec: 385,
    hasAudio: true,
    hasLyrics: true,
    lyricsAm: ['አባታችን ቅዱስ ተክለ ሃይማኖት፤', 'ጸሎትህ ከእኛ ጋር ይሁን።'],
    lyricsEn: '“Our father Saint Tekle Haymanot, may your steadfast prayer abide with us.”',
    audioUrl: SAMPLE_AUDIO,
  },
  {
    id: 'h-8',
    num: '08',
    category: 'tekle',
    categoryLabel: 'St. Tekle Haymanot',
    categoryLabelAm: 'የቅዱስ ተክለ ሃይማኖት',
    titleAm: 'ዘጠኝ መቶ ዓመት የጸለየው ጻድቅ',
    titleEn: 'The Righteous One of Debre Libanos',
    subtitle: 'The Righteous One of Debre Libanos · Monastic Devotion Hymn',
    subtitleAm: 'የደብረ ሊባኖስ ጻድቅ · ዲያቆን ብርሃኑ',
    meta: 'የቅዱስ ተክለ ሃይማኖት መዝሙር · Deacon Birhanu',
    metaAm: 'የቅዱስ ተክለ ሃይማኖት መዝሙር · ዲያቆን ብርሃኑ',
    duration: 'Lyrics',
    durationSec: 0,
    hasAudio: false,
    hasLyrics: true,
    lyricsAm: [
      'በደብረ ሊባኖስ በጸሎት የቆመ፤',
      'ቅዱስ ተክለ ሃይማኖት ብርሃን የሆነ።',
      'ለምንልን ጻድቁ አባታችን።',
    ],
    lyricsEn:
      '“Standing in prayer at Debre Libanos, Saint Tekle Haymanot shone as a lamp of faith; intercede for us.”',
    audioUrl: '',
  },
];

const DEFAULT_RECENT_IDS = ['h-1', 'h-3', 'h-5', 'h-7'];
const RECENT_STORAGE_KEY = 'abune_mezmur_recent';

const COLLECTION_META: Record<
  'all' | CategoryKey,
  { title: string; titleAm: string; subtitle: string; subtitleAm: string }
> = {
  all: {
    title: 'All Sacred Hymns',
    titleAm: 'ሁሉም ቅዱሳት መዝሙራት',
    subtitle: 'Explore mezmurs across all four Ethiopian Orthodox categories.',
    subtitleAm: 'በአራቱ የኢትዮጵያ ኦርቶዶክስ የመዝሙር ክፍሎች ውስጥ ያሉ መዝሙራትን ያስሱ።',
  },
  feast: {
    title: 'የአክብሮት በዓላት መዝሙር',
    titleAm: 'የአክብሮት በዓላት መዝሙር',
    subtitle: 'Mezmurs for honoring and celebrating religious feast days.',
    subtitleAm: 'የቤተክርስቲያን ዓመታዊ በዓላትን ለማክበር የሚዘመሩ መዝሙራት።',
  },
  gubae: {
    title: 'የጉባኤ መዝሙር',
    titleAm: 'የጉባኤ መዝሙር',
    subtitle: 'Spiritual songs performed during religious gatherings (Gubae).',
    subtitleAm: 'በመንፈሳዊ ጉባኤያትና በሰንበት ትምህርት ቤት የሚዘመሩ መዝሙራት።',
  },
  mary: {
    title: 'የማርያም መዝሙር',
    titleAm: 'የማርያም መዝሙር',
    subtitle: 'Hymns dedicated to Saint Mary, Mother of God.',
    subtitleAm: 'ለእመቤታችን ቅድስት ድንግል ማርያም ክብር የተዘጋጁ መዝሙራት።',
  },
  tekle: {
    title: 'የቅዱስ ተክለ ሃይማኖት መዝሙር',
    titleAm: 'የቅዱስ ተክለ ሃይማኖት መዝሙር',
    subtitle: 'Hymns dedicated to Saint Tekle Haymanot.',
    subtitleAm: 'ለጻድቁ አባታችን ቅዱስ ተክለ ሃይማኖት የተዘጋጁ መዝሙራት።',
  },
};

function formatClock(sec: number): string {
  if (!sec || Number.isNaN(sec)) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
}

export default function MezmurPage() {
  const { locale } = useAppStore();
  const isAm = locale === 'am';

  const { page: cmsPage } = useCmsPage('mezmur');
  const hSec = getSection(cmsPage, 'h');

  const [activeCat, setActiveCat] = useState<'all' | CategoryKey>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeHymn, setActiveHymn] = useState<HymnItem>(DEFAULT_HYMNS[0]);
  const [recentIds, setRecentIds] = useState<string[]>(DEFAULT_RECENT_IDS);
  const [expandedHymnId, setExpandedHymnId] = useState<string | null>(null);
  const [expandedTab, setExpandedTab] = useState<'audio' | 'lyrics'>('lyrics');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [elapsed, setElapsed] = useState<number>(0);
  const [showLyrics, setShowLyrics] = useState<boolean>(true);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const nowPlayingRef = useRef<HTMLDivElement | null>(null);
  const directoryRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(RECENT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(
            (id): id is string => typeof id === 'string' && DEFAULT_HYMNS.some((h) => h.id === id)
          );
          if (valid.length > 0) {
            const merged = [...valid, ...DEFAULT_RECENT_IDS.filter((id) => !valid.includes(id))].slice(0, 4);
            setRecentIds(merged);
          }
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => setElapsed(audio.currentTime || 0);
    const onEnded = () => {
      setIsPlaying(false);
      setElapsed(0);
    };
    const onPause = () => setIsPlaying(false);
    const onPlay = () => setIsPlaying(true);

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('play', onPlay);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('play', onPlay);
    };
  }, []);

  const filteredHymns = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return DEFAULT_HYMNS.filter((hymn) => {
      const matchCat = activeCat === 'all' || hymn.category === activeCat;
      const haystack = `${hymn.titleAm} ${hymn.titleEn} ${hymn.subtitle} ${hymn.categoryLabel} ${hymn.lyricsAm.join(' ')} ${hymn.lyricsEn}`.toLowerCase();
      const matchSearch = !q || haystack.includes(q);
      return matchCat && matchSearch;
    });
  }, [activeCat, searchQuery]);

  const recentHymns = useMemo(
    () =>
      recentIds
        .map((id) => DEFAULT_HYMNS.find((h) => h.id === id))
        .filter((h): h is HymnItem => Boolean(h)),
    [recentIds]
  );

  const recordRecent = (hymnId: string) => {
    setRecentIds((prev) => {
      const next = [hymnId, ...prev.filter((id) => id !== hymnId)].slice(0, 4);
      try {
        window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleLoadAndPlay = (hymn: HymnItem, shouldScroll = true) => {
    if (!hymn.hasAudio) {
      handleOpenLyrics(hymn, shouldScroll);
      return;
    }

    setActiveHymn(hymn);
    setShowLyrics(hymn.hasLyrics);
    setElapsed(0);
    recordRecent(hymn.id);

    const audio = audioRef.current;
    if (audio) {
      if (audio.src !== hymn.audioUrl) {
        audio.src = hymn.audioUrl;
      }
      audio.currentTime = 0;
      audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(true));
    } else {
      setIsPlaying(true);
    }

    if (shouldScroll) {
      nowPlayingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleOpenLyrics = (hymn: HymnItem, shouldScroll = true) => {
    audioRef.current?.pause();
    setIsPlaying(false);
    setElapsed(0);
    setActiveHymn(hymn);
    setShowLyrics(true);
    recordRecent(hymn.id);

    if (shouldScroll) {
      nowPlayingRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleTogglePlay = () => {
    if (!activeHymn.hasAudio) return;
    const audio = audioRef.current;
    if (isPlaying) {
      audio?.pause();
      setIsPlaying(false);
      return;
    }
    if (audio) {
      if (!audio.src) audio.src = activeHymn.audioUrl;
      audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(true));
    } else {
      setIsPlaying(true);
    }
  };

  const handleOpenCollection = (cat: CategoryKey) => {
    setActiveCat(cat);
    directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleToggleDirectoryPanel = (hymn: HymnItem, tab: 'audio' | 'lyrics') => {
    if (expandedHymnId === hymn.id && expandedTab === tab) {
      setExpandedHymnId(null);
      return;
    }
    setExpandedHymnId(hymn.id);
    setExpandedTab(tab);
    if (tab === 'audio' && hymn.hasAudio) {
      handleLoadAndPlay(hymn, false);
    } else {
      handleOpenLyrics(hymn, false);
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>, hymn: HymnItem) => {
    if (!hymn.hasAudio || !hymn.durationSec) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const seekSec = ratio * hymn.durationSec;
    setElapsed(seekSec);
    if (audioRef.current) {
      if (!audioRef.current.src || audioRef.current.src !== hymn.audioUrl) {
        audioRef.current.src = hymn.audioUrl;
      }
      audioRef.current.currentTime = seekSec;
    }
  };

  const activeMeta = COLLECTION_META[activeCat];
  const progressPct =
    activeHymn.durationSec > 0
      ? Math.min(100, Math.round((elapsed / activeHymn.durationSec) * 100))
      : 0;

  return (
    <div className="mezmur-page">
      {/* Hidden audio element controlled explicitly via user interaction */}
      <audio ref={audioRef} preload="none" />

      <Header />

      <main id="main" className="flex-1">
        {/* Featured Editorial Hero */}
        <section className="border-b border-[#D8D2C5] py-10 lg:py-14">
          <div className="mx-auto max-w-6xl px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-10">
              {/* Left Typography Column */}
              <div className="lg:col-span-6">
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#0A1D42]">
                    {isAm ? 'ተመራጭ' : 'Featured'}
                  </span>
                  <span className="inline-block h-0.5 w-8 bg-[#C59B38]" aria-hidden="true" />
                </div>

                <h1 className="mt-4 font-grotesk text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#0A1D42] leading-none">
                  {getFieldVal(
                    hSec,
                    'Title',
                    isAm ? 'ቅዱስ የመዝሙር መዝገብ' : 'Sacred Mezmur Library',
                    isAm
                  )}
                </h1>

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <span className="font-ethiopic text-2xl font-bold text-[#8E6B18]">
                    መዝሙር
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-widest text-[#3A4B6C]">
                    {isAm ? '4 ክፍሎች · 124 መዝሙራት' : '4 Collections · 124 Hymns'}
                  </span>
                </div>

                <p className="mt-5 max-w-md font-serif text-lg leading-relaxed text-[#3A4B6C] text-pretty">
                  {getFieldVal(
                    hSec,
                    'Intro',
                    isAm
                      ? 'በአክብሮት በዓላት፣ በጉባኤ መዝሙራት፣ በእመቤታችን ቅድስት ድንግል ማርያም እና በቅዱስ ተክለ ሃይማኖት መዝሙራት የተደራጁ መንፈሳዊ መዝሙራትን ያግኙ።'
                      : 'Discover Ethiopian Orthodox spiritual hymns organized by religious feast days, Gubae gatherings, and devotion to Saint Mary and Saint Tekle Haymanot.',
                    isAm
                  )}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-4">
                  <a
                    href="#collections"
                    className="inline-flex items-center gap-2 bg-[#C59B38] px-6 py-3 text-[11px] font-bold uppercase tracking-widest text-[#06122B] hover:bg-[#E5C87B] transition-colors"
                  >
                    <span>
                      {getFieldVal(
                        hSec,
                        'Button',
                        isAm ? 'ክፍሎችን ያስሱ' : 'Explore Collections',
                        isAm
                      )}
                    </span>
                    <span aria-hidden="true">→</span>
                  </a>
                  <a
                    href="#hymn-directory"
                    className="text-[11px] font-bold uppercase tracking-widest text-[#0A1D42] hover:text-[#8E6B18] transition-colors"
                  >
                    {isAm ? 'ዝርዝሩን ይመልከቱ ↓' : 'Browse Directory ↓'}
                  </a>
                </div>
              </div>

              {/* Right Editorial Featured Hymn Showcase (Begena Artwork + Frosted Navy & Gold Card) */}
              <div className="lg:col-span-6">
                <div className="relative overflow-hidden bg-[#0E244D] shadow-2xl">
                  <img
                    src="/images/mezmur-begena.png"
                    alt="Ethiopian woman in white netela playing the sacred Begena harp with a white dove above"
                    className="h-[380px] lg:h-[440px] w-full object-contain object-top"
                  />
                  <div
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1D42]/95 via-[#0A1D42]/20 to-transparent"
                    aria-hidden="true"
                  />

                  {/* Top-right archive tag */}
                  <div className="absolute top-4 right-4 border border-[#C59B38]/35 bg-[#0A1D42]/80 backdrop-blur-sm px-3 py-1 text-[10px] font-mono uppercase tracking-widest text-[#E5C87B]">
                    {isAm ? 'የቅዱስ ያሬድ ትውፊት' : 'St. Yared Tradition'}
                  </div>

                  {/* Bottom floating frosted navy & gold player card */}
                  <div className="absolute bottom-4 left-4 right-4 border border-[#C59B38]/30 bg-[#0A1D42]/90 backdrop-blur-md p-4 sm:p-5 text-white">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <button
                          type="button"
                          aria-pressed={activeHymn.hasAudio ? isPlaying : undefined}
                          onClick={() => {
                            if (!activeHymn.hasAudio) {
                              handleOpenLyrics(activeHymn, true);
                            } else if (isPlaying) {
                              handleTogglePlay();
                            } else {
                              handleLoadAndPlay(activeHymn, false);
                            }
                          }}
                          aria-label={
                            activeHymn.hasAudio
                              ? isAm
                                ? 'ተመራጭ መዝሙር ያዳምጡ'
                                : 'Listen to featured hymn'
                              : isAm
                              ? 'የመዝሙር ግጥም ያንብቡ'
                              : 'Read lyrics for selected hymn'
                          }
                          className="flex h-11 w-11 shrink-0 items-center justify-center bg-[#C59B38] text-[#06122B] hover:bg-[#E5C87B] transition-colors cursor-pointer"
                        >
                          <span
                            className="material-symbols-outlined text-xl"
                            style={{ fontVariationSettings: "'FILL' 1" }}
                            aria-hidden="true"
                          >
                            {!activeHymn.hasAudio
                              ? 'menu_book'
                              : isPlaying
                              ? 'pause'
                              : 'play_arrow'}
                          </span>
                        </button>
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono uppercase tracking-widest text-[#E5C87B]">
                            {isAm
                              ? `ተመራጭ መዝሙር · ${activeHymn.duration}`
                              : `Featured Mezmur · ${activeHymn.duration}`}
                          </div>
                          <div className="mt-0.5 font-ethiopic text-base sm:text-lg font-bold text-white leading-snug truncate">
                            {activeHymn.titleAm}
                          </div>
                          <div className="font-serif text-xs sm:text-sm italic text-[#F6F3EC]/80 truncate">
                            {activeHymn.titleEn}
                          </div>
                        </div>
                      </div>

                      <div className="hidden sm:block text-right border-l border-white/15 pl-4 shrink-0">
                        <div className="text-[10px] font-mono uppercase tracking-widest text-[#F6F3EC]/70">
                          {isAm ? 'ዜማዎች' : 'Modes'}
                        </div>
                        <div className="mt-0.5 text-xs font-semibold text-[#E5C87B]">
                          {isAm ? 'ግዕዝ · ዕዝል · አራራይ' : "Ge'ez · Ezel · Araray"}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Collections Grid + Numbered Featured Hymns Rail */}
        <section id="collections" className="border-b border-[#D8D2C5] py-12 lg:py-16">
          <div className="mx-auto max-w-6xl px-6 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              {/* Left 8 Cols: Four Sacred Mezmur Categories */}
              <div className="lg:col-span-8">
                <div className="flex items-center justify-between border-b border-[#D8D2C5] pb-3 mb-7">
                  <div className="flex items-center gap-3">
                    <h2 className="text-xs font-extrabold uppercase tracking-widest text-[#0A1D42]">
                      {isAm ? 'ቅዱሳት ክፍሎች' : 'Sacred Categories'}
                    </h2>
                    <span className="font-ethiopic text-sm font-semibold text-[#8E6B18]">
                      የመዝሙር ክፍሎች
                    </span>
                  </div>
                  <a
                    href="#hymn-directory"
                    className="text-[11px] font-bold uppercase tracking-widest text-[#0A1D42] hover:text-[#8E6B18] transition-colors"
                  >
                    {isAm ? 'ሁሉንም ይመልከቱ →' : 'View All →'}
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-7 gap-y-10">
                  {COLLECTIONS.map((col) => (
                    <article key={col.key} className="flex flex-col justify-between">
                      <div>
                        <img
                          src={col.image}
                          alt={col.alt}
                          className="aspect-[4/3] w-full object-cover"
                        />
                        <div className="mt-3.5 flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-widest text-[#8E6B18]">
                            {isAm ? col.eyebrowAm : col.eyebrow}
                          </span>
                          <span className="font-mono text-[11px] text-[#3A4B6C] tabular-nums">
                            {isAm ? col.countLabelAm : col.countLabel}
                          </span>
                        </div>
                        <h3 className="mt-1.5 font-ethiopic text-xl font-bold text-[#0A1D42] leading-snug">
                          {col.titleAm}
                        </h3>
                        <p className="mt-1.5 font-serif text-base leading-snug text-[#3A4B6C]">
                          {isAm ? col.descriptionAm : col.description}
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-[#D8D2C5]">
                        <button
                          type="button"
                          onClick={() => handleOpenCollection(col.key)}
                          className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#0A1D42] hover:text-[#8E6B18] transition-colors cursor-pointer"
                        >
                          <span>{isAm ? col.ctaLabelAm : col.ctaLabel}</span>
                          <span aria-hidden="true">→</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>

              {/* Right 4 Cols: Numbered Recently Opened Hymns Rail */}
              <aside id="recently-opened" className="lg:col-span-4 lg:border-l lg:border-[#D8D2C5] lg:pl-8">
                <div className="flex items-center gap-3 border-b border-[#D8D2C5] pb-3 mb-6">
                  <h2 className="text-xs font-extrabold uppercase tracking-widest text-[#0A1D42]">
                    {isAm ? 'በቅርብ የተከፈቱ' : 'Recently Opened'}
                  </h2>
                  <span className="inline-block h-0.5 flex-1 bg-[#C59B38]/45" aria-hidden="true" />
                </div>

                <div className="divide-y divide-[#D8D2C5]">
                  {recentHymns.map((hymn, idx) => {
                    const isSelected = activeHymn.id === hymn.id;
                    const rankNum = String(idx + 1).padStart(2, '0');
                    return (
                      <button
                        key={hymn.id}
                        type="button"
                        onClick={() =>
                          hymn.hasAudio
                            ? handleLoadAndPlay(hymn, true)
                            : handleOpenLyrics(hymn, true)
                        }
                        className="w-full py-4 first:pt-0 text-left flex items-start gap-4 group cursor-pointer"
                      >
                        <span className="font-grotesk text-2xl font-extrabold text-[#8E6B18] tabular-nums leading-none">
                          {rankNum}
                        </span>
                        <div>
                          <div
                            className={`font-ethiopic text-base font-bold transition-colors ${
                              isSelected ? 'text-[#8E6B18]' : 'text-[#0A1D42] group-hover:text-[#8E6B18]'
                            }`}
                          >
                            {hymn.titleAm}
                          </div>
                          <div className="mt-1 text-[10px] font-bold uppercase tracking-widest text-[#3A4B6C] tabular-nums">
                            {isAm ? hymn.categoryLabelAm : hymn.categoryLabel} —{' '}
                            {hymn.hasAudio
                              ? hymn.duration
                              : isAm
                              ? 'ግጥም ብቻ'
                              : 'Lyrics Only'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Devotional Now Listening / Lyrics Reader Box */}
                <div
                  id="nowPlayingBox"
                  ref={nowPlayingRef}
                  className="mt-7 border border-[#0A1D42] bg-[#0A1D42] p-5 text-[#F6F3EC]"
                >
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-[#E5C87B]">
                    <span>
                      {activeHymn.hasAudio
                        ? isAm
                          ? 'አሁን የሚደመጥ'
                          : 'Now Listening'
                        : isAm
                        ? 'የመዝሙር ግጥም'
                        : 'Lyrics Sheet'}
                    </span>
                    <span id="playerDuration" className="font-mono tabular-nums">
                      {activeHymn.hasAudio ? (
                        <>
                          {elapsed > 0 ? `${formatClock(elapsed)} / ` : ''}
                          {activeHymn.duration}
                        </>
                      ) : isAm ? (
                        'ጽሑፍ ብቻ'
                      ) : (
                        'Text Edition'
                      )}
                    </span>
                  </div>

                  <h3 id="playerTitleAm" className="mt-3 font-ethiopic text-xl font-bold text-white leading-snug">
                    {activeHymn.titleAm}
                  </h3>
                  <p id="playerTitleEn" className="mt-0.5 font-serif text-base italic text-[#F6F3EC]/80">
                    {activeHymn.titleEn}
                  </p>
                  <p id="playerMeta" className="mt-1 text-[11px] text-[#F6F3EC]/70">
                    {isAm ? activeHymn.metaAm : activeHymn.meta}
                  </p>

                  {/* Thin Progress Track (when audio exists) */}
                  {activeHymn.hasAudio && (
                    <div className="mt-3 h-1 w-full bg-white/15 overflow-hidden" aria-hidden="true">
                      <div
                        className="h-full bg-[#C59B38] transition-all duration-300"
                        style={{ width: `${isPlaying && progressPct === 0 ? 12 : progressPct}%` }}
                      />
                    </div>
                  )}

                  <div className="mt-4 flex items-center gap-2.5">
                    {activeHymn.hasAudio && (
                      <button
                        type="button"
                        onClick={handleTogglePlay}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 bg-[#C59B38] px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-[#06122B] hover:bg-[#E5C87B] transition-colors cursor-pointer"
                      >
                        <span
                          className="material-symbols-outlined text-sm"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                          aria-hidden="true"
                        >
                          {isPlaying ? 'pause' : 'play_arrow'}
                        </span>
                        <span>
                          {isPlaying
                            ? isAm
                              ? 'አቁም'
                              : 'Pause Hymn'
                            : isAm
                            ? 'መዝሙር አጫውት'
                            : 'Play Hymn'}
                        </span>
                      </button>
                    )}

                    {activeHymn.hasLyrics && (
                      <button
                        type="button"
                        aria-expanded={showLyrics}
                        aria-controls="lyricsPanel"
                        onClick={() => setShowLyrics((v) => !v)}
                        className={`${
                          activeHymn.hasAudio ? '' : 'flex-1 '
                        }border border-[#F6F3EC]/30 px-3.5 py-2 text-[11px] font-bold uppercase tracking-widest text-[#F6F3EC] hover:border-white transition-colors cursor-pointer`}
                      >
                        {isAm ? 'ግጥም' : 'Lyrics'}
                      </button>
                    )}
                  </div>

                  {activeHymn.hasLyrics && showLyrics && (
                    <div id="lyricsPanel" className="mt-4 border-t border-[#F6F3EC]/20 pt-3 space-y-1.5">
                      <p id="playerLyricsAm" className="font-ethiopic text-xs leading-relaxed text-[#F6F3EC]/90">
                        {activeHymn.lyricsAm.map((line, i) => (
                          <React.Fragment key={i}>
                            {line}
                            {i < activeHymn.lyricsAm.length - 1 && <br />}
                          </React.Fragment>
                        ))}
                      </p>
                      <p id="playerLyricsEn" className="font-serif text-xs italic text-[#F6F3EC]/70">
                        {activeHymn.lyricsEn}
                      </p>
                    </div>
                  )}
                </div>
              </aside>
            </div>
          </div>
        </section>

        {/* Interactive Hymn Directory */}
        <section
          id="hymn-directory"
          ref={directoryRef}
          className="border-b border-[#D8D2C5] py-12 lg:py-16"
        >
          <div className="mx-auto max-w-6xl px-6 lg:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#D8D2C5] pb-5">
              <div>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#0A1D42]">
                    {isAm ? 'ማውጫ' : 'Directory'}
                  </span>
                  <span className="inline-block h-0.5 w-8 bg-[#C59B38]" aria-hidden="true" />
                </div>
                <h2
                  id="activeCollectionTitle"
                  className="mt-2 font-grotesk text-3xl font-extrabold tracking-tight text-[#0A1D42]"
                >
                  {isAm ? activeMeta.titleAm : activeMeta.title}
                </h2>
                <p id="activeCollectionSubtitle" className="mt-1 font-serif text-base text-[#3A4B6C]">
                  {isAm ? activeMeta.subtitleAm : activeMeta.subtitle}
                </p>
              </div>

              <div className="relative w-full md:w-80">
                <label htmlFor="hymnSearch" className="visually-hidden">
                  {isAm ? 'በአማርኛ ወይም በእንግሊዝኛ መዝሙር ይፈልጉ' : 'Search Amharic or English title'}
                </label>
                <span
                  className="material-symbols-outlined pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-[#3A4B6C]"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  id="hymnSearch"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    isAm ? 'በአማርኛ ወይም በእንግሊዝኛ ርዕስ ይፈልጉ...' : 'Search Amharic or English title...'
                  }
                  className="w-full border border-[#D8D2C5] bg-white py-2.5 pl-10 pr-4 text-xs text-[#0A1D42] placeholder:text-[#3A4B6C]/70 focus:border-[#C59B38] focus:ring-0"
                />
              </div>
            </div>

            {/* Sharp Category Filter Tabs */}
            <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label={isAm ? 'መዝሙራትን በክፍል አጣራ' : 'Filter hymns by category'}
              >
                <button
                  type="button"
                  data-cat="all"
                  aria-pressed={activeCat === 'all'}
                  onClick={() => setActiveCat('all')}
                  className={
                    activeCat === 'all'
                      ? 'cat-tab bg-[#0A1D42] px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-white transition-colors cursor-pointer'
                      : 'cat-tab border border-[#D8D2C5] bg-white px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-[#0A1D42] hover:border-[#0A1D42] transition-colors cursor-pointer'
                  }
                >
                  {isAm ? 'ሁሉም (8)' : 'All (8)'}
                </button>
                {(
                  [
                    { key: 'feast', label: 'የአክብሮት በዓላት' },
                    { key: 'gubae', label: 'የጉባኤ መዝሙር' },
                    { key: 'mary', label: 'የማርያም መዝሙር' },
                    { key: 'tekle', label: 'የቅዱስ ተክለ ሃይማኖት' },
                  ] as const
                ).map((tab) => {
                  const isActive = activeCat === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      data-cat={tab.key}
                      aria-pressed={isActive}
                      onClick={() => setActiveCat(tab.key)}
                      className={
                        isActive
                          ? 'cat-tab bg-[#0A1D42] px-4 py-2 font-ethiopic text-xs font-bold text-white transition-colors cursor-pointer'
                          : 'cat-tab border border-[#D8D2C5] bg-white px-4 py-2 font-ethiopic text-xs font-bold text-[#0A1D42] hover:border-[#0A1D42] transition-colors cursor-pointer'
                      }
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <span
                id="hymnCount"
                aria-live="polite"
                className="font-mono text-xs text-[#3A4B6C] tabular-nums"
              >
                {isAm
                  ? `${filteredHymns.length} መዝሙራት`
                  : `Showing ${filteredHymns.length} ${
                      filteredHymns.length === 1 ? 'hymn' : 'hymns'
                    }`}
              </span>
            </div>

            {/* Hairline-Ruled Hymn Rows */}
            {filteredHymns.length > 0 ? (
              <div className="mt-6 divide-y divide-[#D8D2C5] border-y border-[#D8D2C5] bg-white">
                {filteredHymns.map((hymn) => {
                  const isCurrent = activeHymn.id === hymn.id;
                  const isExpanded = expandedHymnId === hymn.id;
                  const activeInlineTab =
                    expandedTab === 'audio' && hymn.hasAudio
                      ? 'audio'
                      : hymn.hasLyrics
                      ? 'lyrics'
                      : 'audio';
                  const rowElapsedPct =
                    isCurrent && hymn.durationSec > 0
                      ? Math.min(100, Math.round((elapsed / hymn.durationSec) * 100))
                      : 0;

                  return (
                    <article
                      key={hymn.id}
                      data-cat={hymn.category}
                      className={`hymn-row transition-colors ${isExpanded ? 'bg-[#F6F3EC]/55' : ''}`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5">
                        <div className="flex items-start sm:items-center gap-4">
                          <span className="font-mono text-xs font-bold text-[#8E6B18] tabular-nums">
                            {hymn.num}
                          </span>
                          <div>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <h3 className="font-ethiopic text-lg font-bold text-[#0A1D42]">
                                {hymn.titleAm}
                              </h3>
                              <span className="text-[10px] font-bold uppercase tracking-widest text-[#8E6B18]">
                                {isAm ? hymn.categoryLabelAm : hymn.categoryLabel}
                              </span>
                              <span className="border border-[#D8D2C5] bg-[#F6F3EC] px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-[#3A4B6C]">
                                {hymn.hasAudio && hymn.hasLyrics
                                  ? isAm
                                    ? 'ድምፅ · ግጥም'
                                    : 'Audio · Lyrics'
                                  : hymn.hasAudio
                                  ? isAm
                                    ? 'ድምፅ'
                                    : 'Audio'
                                  : isAm
                                  ? 'ግጥም ብቻ'
                                  : 'Lyrics'}
                              </span>
                            </div>
                            <p className="mt-0.5 font-serif text-sm text-[#3A4B6C]">
                              {isAm ? hymn.subtitleAm : hymn.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                          <span className="font-mono text-xs text-[#3A4B6C] tabular-nums mr-1">
                            {hymn.hasAudio
                              ? hymn.duration
                              : isAm
                              ? 'ጽሑፍ'
                              : 'Text'}
                          </span>
                          <div className="flex items-center gap-2">
                            {hymn.hasLyrics && (
                              <button
                                type="button"
                                aria-expanded={isExpanded && activeInlineTab === 'lyrics'}
                                onClick={() => handleToggleDirectoryPanel(hymn, 'lyrics')}
                                aria-label={`Read lyrics for ${hymn.titleEn}`}
                                className={`border px-3.5 py-2 text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer ${
                                  isExpanded && activeInlineTab === 'lyrics'
                                    ? 'border-[#C59B38] bg-[#C59B38] text-[#06122B]'
                                    : 'border-[#0A1D42] bg-white text-[#0A1D42] hover:bg-[#0A1D42] hover:text-white'
                                }`}
                              >
                                {isAm ? 'ግጥም' : 'Lyrics'}
                              </button>
                            )}
                            {hymn.hasAudio && (
                              <button
                                type="button"
                                aria-expanded={isExpanded && activeInlineTab === 'audio'}
                                onClick={() => handleToggleDirectoryPanel(hymn, 'audio')}
                                aria-label={`Listen to ${hymn.titleEn}`}
                                className={`px-4 py-2 text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer ${
                                  isCurrent || (isExpanded && activeInlineTab === 'audio')
                                    ? 'bg-[#C59B38] text-[#06122B] hover:bg-[#E5C87B]'
                                    : 'bg-[#0A1D42] text-white hover:bg-[#C59B38] hover:text-[#06122B]'
                                }`}
                              >
                                {isCurrent && isPlaying
                                  ? isAm
                                    ? 'በመጫወት ላይ'
                                    : 'Playing'
                                  : isAm
                                  ? 'አዳምጥ'
                                  : 'Listen'}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Inline Expandable Panel (opens directly under the selected row) */}
                      {isExpanded && (
                        <div className="hymn-inline-panel border-t border-[#D8D2C5] bg-[#F6F3EC]/85 px-5 py-5 sm:pl-12">
                          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                            <div className="flex items-center gap-2">
                              {hymn.hasAudio && (
                                <button
                                  type="button"
                                  aria-pressed={activeInlineTab === 'audio'}
                                  onClick={() => {
                                    setExpandedTab('audio');
                                    handleLoadAndPlay(hymn, false);
                                  }}
                                  className={`px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer ${
                                    activeInlineTab === 'audio'
                                      ? 'bg-[#0A1D42] text-white'
                                      : 'border border-[#D8D2C5] bg-white text-[#0A1D42] hover:border-[#0A1D42]'
                                  }`}
                                >
                                  {isAm ? 'ድምፅ ማጫወቻ' : 'Audio Player'}
                                </button>
                              )}
                              {hymn.hasLyrics && (
                                <button
                                  type="button"
                                  aria-pressed={activeInlineTab === 'lyrics'}
                                  onClick={() => setExpandedTab('lyrics')}
                                  className={`px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer ${
                                    activeInlineTab === 'lyrics'
                                      ? 'bg-[#0A1D42] text-white'
                                      : 'border border-[#D8D2C5] bg-white text-[#0A1D42] hover:border-[#0A1D42]'
                                  }`}
                                >
                                  {isAm ? 'የመዝሙር ግጥም' : 'Full Lyrics'}
                                </button>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => setExpandedHymnId(null)}
                              aria-label={isAm ? 'ዝጋ' : 'Close panel'}
                              className="text-[10px] font-bold uppercase tracking-widest text-[#3A4B6C] hover:text-[#8E6B18] transition-colors cursor-pointer"
                            >
                              {isAm ? 'ዝጋ ×' : 'Close ×'}
                            </button>
                          </div>

                          {activeInlineTab === 'audio' && hymn.hasAudio && (
                            <div className="border border-[#D8D2C5] bg-white p-4 sm:p-5">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="flex items-center gap-3.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      isCurrent ? handleTogglePlay() : handleLoadAndPlay(hymn, false)
                                    }
                                    className="inline-flex items-center gap-1.5 bg-[#C59B38] px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-[#06122B] hover:bg-[#E5C87B] transition-colors cursor-pointer"
                                  >
                                    <span
                                      className="material-symbols-outlined text-base"
                                      style={{ fontVariationSettings: "'FILL' 1" }}
                                      aria-hidden="true"
                                    >
                                      {isCurrent && isPlaying ? 'pause' : 'play_arrow'}
                                    </span>
                                    <span>
                                      {isCurrent && isPlaying
                                        ? isAm
                                          ? 'አቁም'
                                          : 'Pause'
                                        : isAm
                                        ? 'አጫውት'
                                        : 'Play'}
                                    </span>
                                  </button>

                                  <div>
                                    <div className="font-ethiopic text-sm font-bold text-[#0A1D42]">
                                      {hymn.titleAm}
                                    </div>
                                    <div className="text-[11px] text-[#3A4B6C]">
                                      {isAm ? hymn.metaAm : hymn.meta}
                                    </div>
                                  </div>
                                </div>

                                <span className="font-mono text-xs text-[#3A4B6C] tabular-nums">
                                  {isCurrent && elapsed > 0 ? `${formatClock(elapsed)} / ` : '00:00 / '}
                                  {hymn.duration}
                                </span>
                              </div>

                              <div
                                role="presentation"
                                onClick={(e) => handleSeek(e, hymn)}
                                className="mt-4 h-2 w-full bg-[#EDE8DC] cursor-pointer overflow-hidden"
                              >
                                <div
                                  className="h-full bg-[#C59B38] transition-all duration-200"
                                  style={{
                                    width: `${
                                      isCurrent && isPlaying && rowElapsedPct === 0 ? 8 : rowElapsedPct
                                    }%`,
                                  }}
                                />
                              </div>
                            </div>
                          )}

                          {activeInlineTab === 'lyrics' && hymn.hasLyrics && (
                            <div className="border border-[#D8D2C5] bg-white p-5 space-y-2.5">
                              <div className="font-ethiopic text-base sm:text-lg leading-relaxed text-[#0A1D42]">
                                {hymn.lyricsAm.map((line, i) => (
                                  <React.Fragment key={i}>
                                    {line}
                                    {i < hymn.lyricsAm.length - 1 && <br />}
                                  </React.Fragment>
                                ))}
                              </div>
                              <p className="font-serif text-sm sm:text-base italic text-[#3A4B6C]">
                                {hymn.lyricsEn}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="mt-6 border-y border-[#D8D2C5] bg-white px-6 py-12 text-center">
                <p className="font-ethiopic text-lg font-bold text-[#0A1D42]">
                  {isAm ? 'ከፍለጋዎ ጋር የሚዛመድ መዝሙር አልተገኘም።' : 'No matching hymns found.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCat('all');
                    setSearchQuery('');
                  }}
                  className="mt-4 bg-[#0A1D42] px-5 py-2 text-[11px] font-bold uppercase tracking-widest text-white hover:bg-[#C59B38] hover:text-[#06122B] transition-colors cursor-pointer"
                >
                  {isAm ? 'ሁሉንም መዝሙራት አሳይ' : 'Show all hymns'}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Bottom Editorial Feature */}
        <section className="py-12 lg:py-16">
          <div className="mx-auto max-w-6xl px-6 lg:px-10">
            <div className="flex items-center justify-between border-b border-[#D8D2C5] pb-3 mb-8">
              <div className="flex items-center gap-3">
                <span className="text-xs font-extrabold uppercase tracking-widest text-[#0A1D42]">
                  {isAm ? 'የቅዳሴ ቅርስ' : 'Liturgical Heritage'}
                </span>
                <span className="inline-block h-0.5 w-8 bg-[#C59B38]" aria-hidden="true" />
              </div>
              <a
                href="#collections"
                className="text-[11px] font-bold uppercase tracking-widest text-[#0A1D42] hover:text-[#8E6B18] transition-colors"
              >
                {isAm ? 'ዜማዎችን ይመልከቱ →' : 'Explore Modes →'}
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 items-center gap-8 lg:gap-10">
              <div className="md:col-span-6">
                <img
                  src="/images/announcement-1.jpg"
                  alt="Warm sanctuary candles illuminating an Ethiopian Orthodox prayer space"
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
              <div className="md:col-span-6">
                <h2 className="font-grotesk text-3xl lg:text-4xl font-extrabold tracking-tight text-[#0A1D42] leading-tight">
                  {isAm ? (
                    <>
                      የቅዱስ ያሬድ
                      <br />
                      ሦስቱ ዜማዎች
                    </>
                  ) : (
                    <>
                      Three Modes of
                      <br />
                      Saint Yared
                    </>
                  )}
                </h2>
                <p className="mt-4 font-serif text-lg leading-relaxed text-[#3A4B6C] text-pretty">
                  {isAm
                    ? 'ከዕለታዊ የግዕዝ ዜማ እስከ አጽዋማት የዕዝል ዜማ እና የታላላቅ በዓላት የአራራይ ደስታ ድረስ እያንዳንዱ መዝሙር የኢትዮጵያ ኦርቶዶክስ ቅዱስ ቅርስን ይጠብቃል።'
                    : "From the solemn Ge'ez chants of ordinary days to the melodic Ezel of fasting vigils and the joyful Araray of great feast days, every mezmur preserves centuries of Ethiopian Orthodox worship."}
                </p>
                <div className="mt-6">
                  <a
                    href="#hymn-directory"
                    className="inline-flex items-center gap-2 bg-[#C59B38] px-6 py-3 text-[11px] font-bold uppercase tracking-widest text-[#06122B] hover:bg-[#E5C87B] transition-colors"
                  >
                    <span>{isAm ? 'ሙሉ መዝገብ ያስሱ' : 'Browse Full Archive'}</span>
                    <span aria-hidden="true">→</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer compact={false} />
    </div>
  );
}
