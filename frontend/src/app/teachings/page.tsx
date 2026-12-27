'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { useAppStore } from '@/lib/store';
import { useCmsPage, getSection, getFieldVal } from '@/lib/cmsStore';
import './teachings.css';

type TrackKey = 'dogma' | 'liturgy' | 'geez' | 'youth';
type FormatKey = 'pdf' | 'video' | 'audio';

interface StudyMaterial {
  id: string;
  tracks: TrackKey[];
  format: FormatKey;
  secondaryFormat?: FormatKey;
  moduleLabel: string;
  moduleLabelAm: string;
  metaPill: string;
  metaPillAm: string;
  title: string;
  titleAm: string;
  description: string;
  descriptionAm: string;
  author: string;
  authorAm: string;
  actionLabel: string;
  actionLabelAm: string;
  videoId?: string;
  audioUrl?: string;
  pdfUrl?: string;
  outline?: string[];
  outlineAm?: string[];
}

const FEATURED_COMPANION: StudyMaterial = {
  id: 'featured-pillars',
  tracks: ['dogma', 'youth'],
  format: 'pdf',
  secondaryFormat: 'video',
  moduleLabel: 'Module I · Adult & Youth Track',
  moduleLabelAm: 'ክፍል ፩ · የወጣቶችና የጎልማሶች መርሐ ግብር',
  metaPill: '18 pp PDF + 42 min Video',
  metaPillAm: '18 ገጽ PDF + 42 ደቂቃ ቪዲዮ',
  title: 'The Five Pillars of Mystery',
  titleAm: 'አምስቱ አዕማደ ምሥጢር',
  description:
    'Complete workbook and video series by Abune Yohannes covering the Holy Trinity, Incarnation, Baptism, Eucharist, and Resurrection with Scripture references and family discussion questions.',
  descriptionAm:
    'ስለ ምሥጢረ ሥላሴ፣ ምሥጢረ ሥጋዌ፣ ምሥጢረ ጥምቀት፣ ምሥጢረ ቁርባን እና ምሥጢረ ትንሣኤ ሙታን ከመጽሐፍ ቅዱስ ማስረጃዎችና የቤተሰብ ውይይት ጥያቄዎች ጋር የተዘጋጀ የተሟላ መጽሐፍና ቪዲዮ።',
  author: 'Abune Yohannes',
  authorAm: 'አቡነ ዮሐንስ',
  actionLabel: 'Download PDF Workbook',
  actionLabelAm: 'የጥናት መጽሐፍ PDF አውርድ',
  videoId: 'dQw4w9WgXcQ',
  pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
  outline: [
    '1. Mystery of the Holy Trinity (ምሥጢረ ሥላሴ)',
    '2. Mystery of the Incarnation (ምሥጢረ ሥጋዌ)',
    '3. Mystery of Baptism (ምሥጢረ ጥምቀት)',
    '4. Mystery of the Eucharist (ምሥጢረ ቁርባን)',
    '5. Mystery of the Resurrection of the Dead (ምሥጢረ ትንሣኤ ሙታን)',
  ],
};

const DEFAULT_MATERIALS: StudyMaterial[] = [
  {
    id: '1',
    tracks: ['dogma'],
    format: 'pdf',
    moduleLabel: 'Module I · Dogma',
    moduleLabelAm: 'ክፍል ፩ · ነገረ ሃይማኖት',
    metaPill: 'PDF · 18 pp',
    metaPillAm: 'PDF · 18 ገጽ',
    title: 'The Five Pillars of Mystery Workbook',
    titleAm: 'የአምስቱ አዕማደ ምሥጢር የጥናት መጽሐፍ',
    description:
      'Printable study guide covering the Holy Trinity, Incarnation, Baptism, Eucharist, and Resurrection.',
    descriptionAm:
      'ስለ ምሥጢረ ሥላሴ፣ ሥጋዌ፣ ጥምቀት፣ ቁርባንና ትንሣኤ ሙታን የሚያብራራ የሚታተም የጥናት መመሪያ።',
    author: 'Abune Yohannes',
    authorAm: 'አቡነ ዮሐንስ',
    actionLabel: 'Download PDF',
    actionLabelAm: 'PDF አውርድ',
    pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    outline: [
      'One Essence and Three Hypostases (ባሕርይ እና አካል)',
      'Scriptural proofs from the Old and New Testaments',
      'Family reflection & Sunday School review questions',
    ],
  },
  {
    id: '2',
    tracks: ['liturgy'],
    format: 'video',
    moduleLabel: 'Module II · Liturgy',
    moduleLabelAm: 'ክፍል ፪ · ሥርዓተ ቅዳሴ',
    metaPill: 'Video · 28 min',
    metaPillAm: 'ቪዲዮ · 28 ደቂቃ',
    title: 'Structure of Sunday Divine Liturgy',
    titleAm: 'የእሑድ ቅዳሴ ሥርዓትና መዋቅር',
    description:
      'Guided video walkthrough of the Preparatory Service, Liturgy of the Word, and Anaphora.',
    descriptionAm:
      'የሥርዓተ ቅዳሴ መግቢያ፣ የቃሉ ቅዳሴ እና የፍሬ ቅዳሴ ቅደም ተከተል የተብራራበት የቪዲዮ ትምህርት።',
    author: 'Keshi Gebremedhin',
    authorAm: 'ቀሺ ገብረመድኅን',
    actionLabel: 'Watch Video',
    actionLabelAm: 'ቪዲዮ ይመልከቱ',
    videoId: 'dQw4w9WgXcQ',
    outline: [
      'Preparatory prayers (ሥርዓተ ቅዳሴ መግቢያ)',
      'Lectionary readings: Pauline, Catholic, Acts, and Gospel',
      'The Anaphora and Holy Communion responses',
    ],
  },
  {
    id: '3',
    tracks: ['geez'],
    format: 'pdf',
    moduleLabel: "Module III · Ge'ez",
    moduleLabelAm: 'ክፍል ፫ · ግዕዝ እና ጸሎት',
    metaPill: 'PDF · 14 pp',
    metaPillAm: 'PDF · 14 ገጽ',
    title: 'Wedase Mariam & Daily Tselot Booklet',
    titleAm: 'ውዳሴ ማርያም እና የዕለት ጸሎት መጽሐፍ',
    description:
      "Parallel Ge'ez and English prayer companion with transliteration for home and church prayer.",
    descriptionAm:
      'ለቤትና ለቤተክርስቲያን ጸሎት በግዕዝና በአማርኛ/እንግሊዝኛ ትርጉም የቀረበ የዕለት ጸሎት መጽሐፍ።',
    author: 'Merigeta Dawit',
    authorAm: 'መሪጌታ ዳዊት',
    actionLabel: 'Download PDF',
    actionLabelAm: 'PDF አውርድ',
    pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    outline: [
      'Morning and Evening Daily Prayers (ዘወትር ጸሎት)',
      'Monday through Sunday Hymns of Praise to St. Mary',
      'Pronunciation & chant phrasing markings',
    ],
  },
  {
    id: '4',
    tracks: ['geez', 'youth'],
    format: 'video',
    moduleLabel: "Module III · Ge'ez",
    moduleLabelAm: 'ክፍል ፫ · ግዕዝ ፊደል',
    metaPill: 'Video · 22 min',
    metaPillAm: 'ቪዲዮ · 22 ደቂቃ',
    title: "Ge'ez Alphabet (Fidel) & Vowel Orders",
    titleAm: 'የግዕዝ ፊደላትና የሰባቱ ድምፆች ትምህርት',
    description:
      'Foundational video lesson on reading the seven orders of Fidel with accurate pronunciation.',
    descriptionAm:
      'ግዕዝ፣ ካዕብ፣ ሣልስ፣ ራብዕ፣ ኃምስ፣ ሳድስ እና ሳብዕ የተሰኙትን ሰባት የፊደል አቀራረጾች በትክክል ለማንበብ የሚረዳ ትምህርት።',
    author: 'Deacon Birhanu',
    authorAm: 'ዲያቆን ብርሃኑ',
    actionLabel: 'Watch Video',
    actionLabelAm: 'ቪዲዮ ይመልከቱ',
    videoId: 'dQw4w9WgXcQ',
    outline: [
      'The 26 foundational Fidel consonants',
      'Mastering vowel shifts across all seven orders',
      'Reading sample liturgical verses aloud',
    ],
  },
  {
    id: '5',
    tracks: ['youth'],
    format: 'audio',
    moduleLabel: 'Module IV · Youth',
    moduleLabelAm: 'ክፍል ፬ · ወጣቶችና ዜማ',
    metaPill: 'Audio · 15 min',
    metaPillAm: 'ድምፅ · 15 ደቂቃ',
    title: 'St. Yared & Sacred Ethiopian Music',
    titleAm: 'ቅዱስ ያሬድ እና የኢትዮጵያ ቅዱስ ዜማ',
    description:
      "Audio story and listening guide introducing children and youth to Ge'ez, Ezel, and Araray modes.",
    descriptionAm:
      'ለሕፃናትና ለወጣቶች ስለ ግዕዝ፣ ዕዝል እና አራራይ ሦስቱ የዜማ ስልቶች የሚያስተዋውቅ የድምፅ ትምህርት።',
    author: 'Sunday School Faculty',
    authorAm: 'የሰንበት ትምህርት ቤት መምህራን',
    actionLabel: 'Listen Audio',
    actionLabelAm: 'ድምፅ ያዳምጡ',
    audioUrl: 'https://cdn.freesound.org/previews/612/612089_11861866-lq.mp3',
    outline: [
      'Life of St. Yared in 6th-century Aksum',
      'Listening samples: Ge’ez (everyday), Ezel (solemn), Araray (joyful)',
      'Traditional liturgical instruments: Kebero, Tsenatsel, and Begena',
    ],
  },
  {
    id: '6',
    tracks: ['dogma', 'liturgy'],
    format: 'pdf',
    moduleLabel: 'Module II · Calendar',
    moduleLabelAm: 'ክፍል ፪ · አጽዋማትና በዓላት',
    metaPill: 'PDF · 16 pp',
    metaPillAm: 'PDF · 16 ገጽ',
    title: 'Seven Canonical Fasts & Feast Guide',
    titleAm: 'የሰባቱ አጽዋማት እና የበዓላት መመሪያ',
    description:
      'Annual fasting calendar, Abiy Tsom weekly themes, and Scripture lectionary reference.',
    descriptionAm:
      'ዓመታዊ የጾም ቀን መቁጠሪያ፣ የዓቢይ ጾም ሳምንታት መዝሙራት እና የመጽሐፍ ቅዱስ ምንባባት ማውጫ።',
    author: 'Abune Yohannes',
    authorAm: 'አቡነ ዮሐንስ',
    actionLabel: 'Download PDF',
    actionLabelAm: 'PDF አውርድ',
    pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    outline: [
      'Overview of the Seven Canonical Fasts (ሰባቱ አጽዋማት)',
      'The eight Sundays of Great Lent (ዘወረደ እስከ ሆሣዕና)',
      'Nine Major & Nine Minor Feasts of the Lord',
    ],
  },
  {
    id: '7',
    tracks: ['liturgy'],
    format: 'audio',
    moduleLabel: 'Module II · Liturgy',
    moduleLabelAm: 'ክፍል ፪ · የምዕመናን ምላሽ',
    metaPill: 'Audio · 24 min',
    metaPillAm: 'ድምፅ · 24 ደቂቃ',
    title: 'Congregational Kidase Responses',
    titleAm: 'በቅዳሴ ጊዜ የምዕመናን መልሶች ልምምድ',
    description:
      'Practice audio for congregational responses during the Anaphora with clear vocal cues.',
    descriptionAm:
      'ምዕመናን በቅዳሴ ጊዜ የሚመልሷቸውን የጸሎትና የምስጋና ምላሾች ለመለማመድ የተዘጋጀ የድምፅ መምሪያ።',
    author: 'Merigeta Dawit',
    authorAm: 'መሪጌታ ዳዊት',
    actionLabel: 'Listen Audio',
    actionLabelAm: 'ድምፅ ያዳምጡ',
    audioUrl: 'https://cdn.freesound.org/previews/612/612089_11861866-lq.mp3',
    outline: [
      'Opening responses & Trisagion (ቅዱስ እግዚአብሔር)',
      'Credo & Sursum Corda dialogue',
      'Communion thanksgiving chants',
    ],
  },
  {
    id: '8',
    tracks: ['youth'],
    format: 'pdf',
    moduleLabel: 'Module IV · Children',
    moduleLabelAm: 'ክፍል ፬ · የሕፃናት ታሪክ',
    metaPill: 'PDF · 12 pp',
    metaPillAm: 'PDF · 12 ገጽ',
    title: 'St. Tekle Haymanot & Early Monastics',
    titleAm: 'የቅዱስ ተክለ ሃይማኖት እና የቀደሙ አበው ታሪክ',
    description:
      'Printable illustrated storybook and family discussion prompts for ages 6–12.',
    descriptionAm:
      'ከ6 እስከ 12 ዓመት ላሉ ሕፃናት በሥዕልና በውይይት ጥያቄዎች የተዘጋጀ የሚታተም የቅዱሳን ታሪክ መጽሐፍ።',
    author: 'Sister Bethlehem',
    authorAm: 'እኅት ቤተልሔም',
    actionLabel: 'Download PDF',
    actionLabelAm: 'PDF አውርድ',
    pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    outline: [
      'Early calling and childhood of St. Tekle Haymanot',
      'Debre Libanos and missionary journeys',
      'Coloring pages & family discussion questions',
    ],
  },
  {
    id: '9',
    tracks: ['dogma'],
    format: 'video',
    moduleLabel: 'Module I · Dogma',
    moduleLabelAm: 'ክፍል ፩ · ምሥጢረ ጥምቀትና ቁርባን',
    metaPill: 'Video · 35 min',
    metaPillAm: 'ቪዲዮ · 35 ደቂቃ',
    title: 'Holy Baptism & The Mystery of Eucharist',
    titleAm: 'ምሥጢረ ጥምቀት እና ምሥጢረ ቁርባን',
    description:
      'Teaching on spiritual rebirth, Chrismation, and preparation for Holy Communion.',
    descriptionAm:
      'ስለ መንፈሳዊ ዳግም ልደት፣ ሜሮን እና ለቅዱስ ቁርባን የሚደረግ መንፈሳዊ ዝግጅት የተሰጠ ትምህርት።',
    author: 'Keshi Gebremedhin',
    authorAm: 'ቀሺ ገብረመድኅን',
    actionLabel: 'Watch Video',
    actionLabelAm: 'ቪዲዮ ይመልከቱ',
    videoId: 'dQw4w9WgXcQ',
    outline: [
      'Spiritual rebirth by water and the Holy Spirit (John 3:5)',
      'Holy Myron (Chrismation) and seal of the Spirit',
      'Spiritual preparation and reverence for Holy Communion',
    ],
  },
];

function inferTracksFromCategory(category?: string | null): TrackKey[] {
  const c = (category || '').toLowerCase();
  if (c.includes('liturgy') || c.includes('fast') || c.includes('feast')) return ['liturgy'];
  if (c.includes('geez') || c.includes("ge'ez") || c.includes('prayer')) return ['geez'];
  if (c.includes('youth') || c.includes('child')) return ['youth'];
  return ['dogma'];
}

export default function TeachingsPage() {
  const { locale } = useAppStore();
  const isAm = locale === 'am';

  const { page: cmsPage } = useCmsPage('teachings');
  const hSec = getSection(cmsPage, 'h');

  const [materials, setMaterials] = useState<StudyMaterial[]>(DEFAULT_MATERIALS);
  const [activeTrack, setActiveTrack] = useState<'all' | TrackKey>('all');
  const [activeFormat, setActiveFormat] = useState<'all' | FormatKey>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modal state via native <dialog>
  const [selectedMaterial, setSelectedMaterial] = useState<StudyMaterial | null>(null);
  const [modalFormat, setModalFormat] = useState<FormatKey>('pdf');
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Merge any admin-added teachings from abune_admin_teachings if explicitly saved
  useEffect(() => {
    try {
      const raw = typeof window !== 'undefined' ? localStorage.getItem('abune_admin_teachings') : null;
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const mapped: StudyMaterial[] = parsed.map((t, idx) => {
          const hasV = Boolean(t.videoUrl && String(t.videoUrl).trim().length > 0);
          const hasA = Boolean(t.audioUrl && String(t.audioUrl).trim().length > 0);
          const hasP = Boolean(t.pdfUrl && String(t.pdfUrl).trim().length > 0);
          let vId: string | undefined;
          if (hasV && t.videoUrl) {
            const m = String(t.videoUrl).match(/(?:v=|\/embed\/|youtu\.be\/)([^&?]+)/);
            vId = m ? m[1] : 'dQw4w9WgXcQ';
          }
          const primaryFmt: FormatKey = hasV ? 'video' : hasA ? 'audio' : 'pdf';
          const dur = t.durationMinutes ? `${t.durationMinutes} min` : '25 min';
          const pages = t.pdfPages ? `${t.pdfPages} pp` : '12 pp';

          return {
            id: String(t.id || `custom-${idx}`),
            tracks: inferTracksFromCategory(t.category || t.subject),
            format: primaryFmt,
            secondaryFormat: hasV && hasP ? 'pdf' : undefined,
            moduleLabel: `${t.category || t.subject || 'Teaching'}`,
            moduleLabelAm: `${t.category || 'ትምህርት'}`,
            metaPill:
              primaryFmt === 'video'
                ? `Video · ${dur}`
                : primaryFmt === 'audio'
                ? `Audio · ${dur}`
                : `PDF · ${pages}`,
            metaPillAm:
              primaryFmt === 'video'
                ? `ቪዲዮ · ${dur}`
                : primaryFmt === 'audio'
                ? `ድምፅ · ${dur}`
                : `PDF · ${pages}`,
            title: t.title || 'Teaching Material',
            titleAm: t.titleAm || t.title || 'የትምህርት መጽሐፍ',
            description: t.description || (t.content ? String(t.content).slice(0, 140) + '…' : ''),
            descriptionAm: t.titleAm ? `${t.titleAm} — የተሟላ መንፈሳዊ ትምህርት።` : t.description || '',
            author: t.author || 'Sunday School Faculty',
            authorAm: t.author || 'የሰንበት ትምህርት ቤት መምህራን',
            actionLabel:
              primaryFmt === 'video'
                ? 'Watch Video'
                : primaryFmt === 'audio'
                ? 'Listen Audio'
                : 'Download PDF',
            actionLabelAm:
              primaryFmt === 'video'
                ? 'ቪዲዮ ይመልከቱ'
                : primaryFmt === 'audio'
                ? 'ድምፅ ያዳምጡ'
                : 'PDF አውርድ',
            videoId: vId,
            audioUrl: hasA ? t.audioUrl : undefined,
            pdfUrl: hasP ? t.pdfUrl : undefined,
            outline: Array.isArray(t.outline) ? t.outline : undefined,
          };
        });
        // Keep curated 9-material grid by appending any extra admin items beyond defaults
        if (mapped.length > DEFAULT_MATERIALS.length) {
          setMaterials(mapped);
        }
      }
    } catch {
      // Keep default curated Learning Materials
    }
  }, []);

  // Open native <dialog> when selectedMaterial changes
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selectedMaterial) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [selectedMaterial]);

  // Light-dismiss fallback for browsers without native dialog closedby="any"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const handleOpenMaterial = (item: StudyMaterial, preferredFormat?: FormatKey) => {
    setSelectedMaterial(item);
    setModalFormat(preferredFormat || item.format);
  };

  const handleCloseModal = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (dialogRef.current?.open) {
      dialogRef.current.close();
    }
    setSelectedMaterial(null);
  };

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return materials.filter((item) => {
      const matchTrack = activeTrack === 'all' || item.tracks.includes(activeTrack);
      const matchFormat = activeFormat === 'all' || item.format === activeFormat;
      const haystack = `${item.title} ${item.titleAm} ${item.description} ${item.descriptionAm} ${item.author} ${item.authorAm} ${item.moduleLabel} ${item.metaPill}`.toLowerCase();
      const matchSearch = !q || haystack.includes(q);
      return matchTrack && matchFormat && matchSearch;
    });
  }, [materials, activeTrack, activeFormat, searchQuery]);

  const trackTabs: { key: 'all' | TrackKey; label: string; labelAm: string }[] = [
    { key: 'all', label: 'All Tracks', labelAm: 'ሁሉም ክፍሎች' },
    { key: 'dogma', label: 'Dogma & Faith', labelAm: 'ዶግማ እና ሃይማኖት' },
    { key: 'liturgy', label: 'Holy Liturgy', labelAm: 'ቅዱስ ቅዳሴ' },
    { key: 'geez', label: "Ge'ez & Prayer", labelAm: 'ግዕዝ እና ጸሎት' },
    { key: 'youth', label: 'Children & Youth', labelAm: 'ሕፃናትና ወጣቶች' },
  ];

  const formatTabs: { key: 'all' | FormatKey; label: string; labelAm: string }[] = [
    { key: 'all', label: 'All', labelAm: 'ሁሉም' },
    { key: 'pdf', label: 'PDF', labelAm: 'PDF' },
    { key: 'video', label: 'Video', labelAm: 'ቪዲዮ' },
    { key: 'audio', label: 'Audio', labelAm: 'ድምፅ' },
  ];

  const hasActiveFilters = activeTrack !== 'all' || activeFormat !== 'all' || searchQuery.trim().length > 0;

  return (
    <div className="teachings-page">
      <Header />

      <main id="main" className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-[#E3D9C1] bg-[#FBF7EE] py-12 lg:py-16">
          <div className="mx-auto max-w-6xl px-6 lg:px-10">
            <div className="mb-8">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-[#0A1D42] hover:text-[#8E6B18] transition-colors"
              >
                <span aria-hidden="true">←</span>
                <span>{isAm ? 'ወደ መነሻ ተመለስ' : 'Back to Home'}</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-12">
              <div className="lg:col-span-6">
                <span className="text-xs font-bold uppercase tracking-widest text-[#8E6B18]">
                  {getFieldVal(
                    hSec,
                    'Eyebrow',
                    isAm
                      ? 'የተማሪዎች የትምህርት ማዕከል · ነፃ የደብር አገልግሎት'
                      : 'Student Resource Library · Free Parish Access',
                    isAm
                  )}
                </span>

                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <h1 className="font-display text-4xl lg:text-5xl font-bold tracking-tight text-[#0A1D42] leading-tight">
                    {getFieldVal(
                      hSec,
                      'Title',
                      isAm ? 'የትምህርት መጻሕፍት' : 'Learning Materials',
                      isAm
                    )}
                  </h1>
                  {!isAm && (
                    <span className="font-ethiopic text-2xl font-semibold text-[#8E6B18]">
                      የትምህርት መጻሕፍት
                    </span>
                  )}
                </div>

                <p className="mt-3 text-lg text-[#3A4B6C] leading-snug">
                  {getFieldVal(
                    hSec,
                    'Subtitle',
                    isAm
                      ? 'የሚታተሙ መመሪያዎች፣ የቪዲዮ እና የድምፅ ትምህርቶች'
                      : 'Printable guides, video lessons & audio teachings',
                    isAm
                  )}
                </p>

                <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#3A4B6C] text-pretty">
                  {getFieldVal(
                    hSec,
                    'Intro',
                    isAm
                      ? 'ለተማሪዎችና ለቤተሰቦች በሥርዓተ ትምህርት የተደራጁ የግዕዝና የእንግሊዝኛ PDF መመሪያዎችን ያውርዱ፣ የሰንበት ትምህርት ቤት ቪዲዮዎችን ይመልከቱ፣ የአበው ትምህርቶችንም በድምፅ ያዳምጡ።'
                      : "Download structured Ge'ez and English PDF study guides, watch Sunday School video lessons, and listen to patristic audio teachings organized by curriculum track for students and families.",
                    isAm
                  )}
                </p>

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 max-w-lg">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C59B38]/25 text-[#8E6B18]">
                      <span className="material-symbols-outlined text-sm font-bold" aria-hidden="true">check</span>
                    </span>
                    <span className="text-xs font-semibold text-[#0A1D42]">
                      {isAm ? 'የቪዲዮና የድምፅ ትምህርቶች' : 'Video & Audio Lessons'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C59B38]/25 text-[#8E6B18]">
                      <span className="material-symbols-outlined text-sm font-bold" aria-hidden="true">check</span>
                    </span>
                    <span className="text-xs font-semibold text-[#0A1D42]">
                      {isAm ? 'የሕፃናት፣ የወጣቶችና የጎልማሶች ክፍሎች' : 'Children, Youth & Adult Tracks'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C59B38]/25 text-[#8E6B18]">
                      <span className="material-symbols-outlined text-sm font-bold" aria-hidden="true">check</span>
                    </span>
                    <span className="text-xs font-semibold text-[#0A1D42]">
                      {isAm ? 'የሚወርዱ የጥናት መጻሕፍት' : 'Downloadable Study Guides'}
                    </span>
                  </div>
                </div>

                <div className="mt-8">
                  <a
                    href="#materials-grid"
                    className="inline-flex items-center gap-2 rounded-full bg-[#0A1D42] px-6 py-3 text-xs font-semibold text-[#FBF7EE] transition-colors hover:bg-[#06122B]"
                  >
                    <span>
                      {getFieldVal(
                        hSec,
                        'Button',
                        isAm ? 'ሁሉንም ትምህርቶች ይመልከቱ' : 'Browse all materials',
                        isAm
                      )}
                    </span>
                    <span aria-hidden="true">→</span>
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="overflow-hidden rounded-2xl shadow-lg border border-[#E3D9C1] bg-[#F4ECDB]">
                  <img
                    src="/images/teachings-hero.jpg"
                    alt={
                      isAm
                        ? 'የኢትዮጵያ ኦርቶዶክስ መምህር ለተማሪ ከብራና መጽሐፍ ሲያስተምሩ'
                        : "Ethiopian Orthodox priest teaching a young student from an open Ge'ez manuscript"
                    }
                    className="aspect-[3/2] w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Featured Study Companion */}
        <section className="border-b border-[#E3D9C1] bg-[#F4ECDB]/50 py-10">
          <div className="mx-auto max-w-6xl px-6 lg:px-10">
            <div className="overflow-hidden rounded-2xl border border-[#C59B38]/45 bg-[#0A1D42] text-[#FBF7EE] shadow-md">
              <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
                <div className="lg:col-span-4 h-full">
                  <img
                    src="/images/teachings-companion.jpg"
                    alt={
                      isAm
                        ? 'የአቡነ ዲዮስቆሮስ መንፈሳዊ የጥናት መጽሐፍና መስቀል'
                        : 'Abune Diskoros Sacred Study Companion Book'
                    }
                    className="h-56 lg:h-full w-full object-cover"
                  />
                </div>
                <div className="lg:col-span-8 p-7 lg:p-9 flex flex-col justify-between gap-5">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#E5C87B]">
                      <span className="rounded-full border border-[#C59B38]/40 bg-[#06122B] px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
                        {isAm ? 'ተመራጭ የጥናት ስብስብ' : 'Featured Study Pack'}
                      </span>
                      <span className="font-mono tabular-nums">
                        {isAm ? FEATURED_COMPANION.metaPillAm : FEATURED_COMPANION.metaPill}
                      </span>
                    </div>

                    <h2 className="font-display text-2xl lg:text-3xl font-bold text-[#FBF7EE] text-balance">
                      {isAm ? (
                        FEATURED_COMPANION.titleAm
                      ) : (
                        <>
                          {FEATURED_COMPANION.title} (
                          <span className="font-ethiopic text-xl font-semibold text-[#E5C87B]">
                            {FEATURED_COMPANION.titleAm}
                          </span>
                          )
                        </>
                      )}
                    </h2>

                    <p className="max-w-2xl text-xs leading-relaxed text-[#FBF7EE]/85 text-pretty">
                      {isAm ? FEATURED_COMPANION.descriptionAm : FEATURED_COMPANION.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#FBF7EE]/15 pt-4">
                    <span className="text-xs font-medium text-[#FBF7EE]/80">
                      {isAm ? FEATURED_COMPANION.moduleLabelAm : FEATURED_COMPANION.moduleLabel}
                    </span>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleOpenMaterial(FEATURED_COMPANION, 'pdf')}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#C59B38] px-4 py-2 text-xs font-bold text-[#06122B] hover:bg-[#E5C87B] transition-colors cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-base" aria-hidden="true">
                          download
                        </span>
                        <span>{isAm ? 'የጥናት መጽሐፍ PDF አውርድ' : 'Download PDF Workbook'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenMaterial(FEATURED_COMPANION, 'video')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#FBF7EE]/30 px-4 py-2 text-xs font-semibold text-[#FBF7EE] hover:border-[#C59B38]/60 hover:text-[#E5C87B] transition-colors cursor-pointer"
                      >
                        <span
                          className="material-symbols-outlined text-base"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                          aria-hidden="true"
                        >
                          play_arrow
                        </span>
                        <span>{isAm ? 'ቪዲዮ ይመልከቱ' : 'Watch Video'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Filterable Materials Grid */}
        <section id="materials-grid" className="py-12 lg:py-16">
          <div className="mx-auto max-w-6xl px-6 lg:px-10">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-bold text-[#0A1D42]">
                {isAm ? 'ሁሉም የጥናት መጻሕፍት' : 'All Study Materials'}
              </h2>

              <div className="relative w-full sm:w-80">
                <label htmlFor="teachings-search" className="visually-hidden">
                  {isAm ? 'የጥናት መመሪያዎችን፣ ቪዲዮዎችን ወይም መምህራንን ይፈልጉ' : 'Search study guides, videos, or clergy'}
                </label>
                <span
                  className="material-symbols-outlined pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-[#3A4B6C]"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  id="teachings-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    isAm
                      ? 'የጥናት መመሪያዎችን፣ ቪዲዮዎችን ይፈልጉ...'
                      : 'Search study guides, videos, or clergy...'
                  }
                  className="w-full rounded-xl border border-[#E3D9C1] bg-white py-2.5 pl-10 pr-4 text-sm text-[#0A1D42] placeholder:text-[#3A4B6C]/70 focus:border-[#C59B38] focus:ring-0"
                />
              </div>
            </div>

            {/* Track & Format Filters */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E3D9C1] pb-5">
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label={isAm ? 'በሥርዓተ ትምህርት ክፍል አጣራ' : 'Filter by curriculum track'}
              >
                {trackTabs.map((tab) => {
                  const isActive = activeTrack === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setActiveTrack(tab.key)}
                      className={
                        isActive
                          ? 'track-btn rounded-full bg-[#0A1D42] px-4 py-1.5 text-xs font-semibold text-[#FBF7EE] transition-colors cursor-pointer'
                          : 'track-btn rounded-full border border-[#0A1D42]/15 bg-white px-4 py-1.5 text-xs font-medium text-[#0A1D42] hover:border-[#0A1D42]/35 transition-colors cursor-pointer'
                      }
                    >
                      {isAm ? tab.labelAm : tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div
                  className="flex items-center gap-1.5"
                  role="group"
                  aria-label={isAm ? 'በቅርጸት አጣራ' : 'Filter by format'}
                >
                  {formatTabs.map((fmt) => {
                    const isActive = activeFormat === fmt.key;
                    return (
                      <button
                        key={fmt.key}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setActiveFormat(fmt.key)}
                        className={
                          isActive
                            ? 'fmt-btn rounded-lg bg-[#F4ECDB] border border-[#C59B38]/40 px-3 py-1 text-[11px] font-semibold text-[#0A1D42] cursor-pointer'
                            : 'fmt-btn rounded-lg border border-[#E3D9C1] bg-white px-3 py-1 text-[11px] font-medium text-[#3A4B6C] hover:text-[#0A1D42] cursor-pointer'
                        }
                      >
                        {isAm ? fmt.labelAm : fmt.label}
                      </button>
                    );
                  })}
                </div>

                <span
                  id="materialCount"
                  aria-live="polite"
                  className="text-xs font-medium text-[#3A4B6C] tabular-nums"
                >
                  {isAm
                    ? `${filteredMaterials.length} ትምህርቶች እየታዩ ነው`
                    : `Showing ${filteredMaterials.length} ${
                        filteredMaterials.length === 1 ? 'material' : 'materials'
                      }`}
                </span>
              </div>
            </div>

            {/* Learning Material Cards Grid */}
            {filteredMaterials.length > 0 ? (
              <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {filteredMaterials.map((item) => {
                  const titleText = isAm ? item.titleAm : item.title;
                  const actionText = isAm ? item.actionLabelAm : item.actionLabel;
                  const iconName =
                    item.format === 'video'
                      ? 'play_arrow'
                      : item.format === 'audio'
                      ? 'headphones'
                      : 'download';

                  return (
                    <article
                      key={item.id}
                      data-track={item.tracks.join(' ')}
                      data-format={item.format}
                      className="mat-card flex h-full flex-col justify-between rounded-2xl border border-[#E3D9C1] bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#8E6B18]">
                            {isAm ? item.moduleLabelAm : item.moduleLabel}
                          </span>
                          <span className="rounded-full bg-[#F4ECDB] px-2.5 py-1 font-mono text-[10px] font-medium text-[#0A1D42] tabular-nums">
                            {isAm ? item.metaPillAm : item.metaPill}
                          </span>
                        </div>

                        <h3 className="mt-3 font-display text-2xl font-bold text-[#0A1D42] leading-snug">
                          {titleText}
                        </h3>

                        <p className="mt-2 text-xs leading-relaxed text-[#3A4B6C]">
                          {isAm ? item.descriptionAm : item.description}
                        </p>
                      </div>

                      <div className="mt-6 flex items-center justify-between gap-3 border-t border-[#E3D9C1] pt-4">
                        <span className="text-xs font-medium text-[#0A1D42]">
                          {isAm ? item.authorAm : item.author}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleOpenMaterial(item)}
                          aria-label={`${actionText}: ${titleText}`}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#0A1D42] px-3.5 py-1.5 text-xs font-semibold text-[#FBF7EE] hover:bg-[#06122B] transition-colors cursor-pointer"
                        >
                          <span
                            className="material-symbols-outlined text-sm"
                            style={
                              item.format === 'video'
                                ? { fontVariationSettings: "'FILL' 1" }
                                : undefined
                            }
                            aria-hidden="true"
                          >
                            {iconName}
                          </span>
                          <span>{actionText}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="mt-10 rounded-2xl border border-[#E3D9C1] bg-white px-6 py-12 text-center">
                <p className="font-display text-2xl font-bold text-[#0A1D42]">
                  {isAm ? 'ከፍለጋዎ ጋር የሚዛመድ ትምህርት አልተገኘም።' : 'No matching study materials found.'}
                </p>
                <p className="mt-2 text-xs text-[#3A4B6C]">
                  {isAm
                    ? 'እባክዎ ሌላ ርዕስ ይምረጡ ወይም ማጣሪያዎቹን ያጽዱ።'
                    : 'Try clearing a curriculum track or format filter to see all parish materials.'}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTrack('all');
                      setActiveFormat('all');
                      setSearchQuery('');
                    }}
                    className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#0A1D42] px-5 py-2 text-xs font-semibold text-[#FBF7EE] hover:bg-[#06122B] transition-colors cursor-pointer"
                  >
                    {isAm ? 'ሁሉንም ማጣሪያዎች አጽዳ' : 'Reset all filters'}
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Native Accessible Study Material Modal */}
      <dialog
        ref={dialogRef}
        className="tm-dialog"
        aria-labelledby="material-dialog-title"
        onClose={() => {
          if (audioRef.current) {
            audioRef.current.pause();
          }
          setSelectedMaterial(null);
        }}
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        {selectedMaterial && (
          <>
            <div className="tm-dialog-head">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#8E6B18]">
                  <span>{isAm ? selectedMaterial.moduleLabelAm : selectedMaterial.moduleLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{isAm ? selectedMaterial.authorAm : selectedMaterial.author}</span>
                </div>
                <h2
                  id="material-dialog-title"
                  className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#0A1D42] leading-tight"
                >
                  {isAm ? selectedMaterial.titleAm : selectedMaterial.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={handleCloseModal}
                aria-label={isAm ? 'መስኮቱን ዝጋ' : 'Close study material viewer'}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E3D9C1] bg-white text-[#0A1D42] hover:bg-[#EAE0C9] transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="tm-dialog-body">
              {selectedMaterial.videoId && selectedMaterial.pdfUrl && (
                <div className="flex items-center gap-2" role="group" aria-label="Material view mode">
                  <button
                    type="button"
                    aria-pressed={modalFormat === 'pdf'}
                    onClick={() => setModalFormat('pdf')}
                    className={
                      modalFormat === 'pdf'
                        ? 'rounded-lg bg-[#0A1D42] px-4 py-1.5 text-xs font-semibold text-[#FBF7EE] cursor-pointer'
                        : 'rounded-lg border border-[#E3D9C1] bg-white px-4 py-1.5 text-xs font-medium text-[#3A4B6C] hover:text-[#0A1D42] cursor-pointer'
                    }
                  >
                    {isAm ? 'PDF መመሪያ' : 'PDF Workbook'}
                  </button>
                  <button
                    type="button"
                    aria-pressed={modalFormat === 'video'}
                    onClick={() => setModalFormat('video')}
                    className={
                      modalFormat === 'video'
                        ? 'rounded-lg bg-[#0A1D42] px-4 py-1.5 text-xs font-semibold text-[#FBF7EE] cursor-pointer'
                        : 'rounded-lg border border-[#E3D9C1] bg-white px-4 py-1.5 text-xs font-medium text-[#3A4B6C] hover:text-[#0A1D42] cursor-pointer'
                    }
                  >
                    {isAm ? 'ቪዲዮ ትምህርት' : 'Video Lesson'}
                  </button>
                </div>
              )}

              {/* Video View */}
              {modalFormat === 'video' && selectedMaterial.videoId && (
                <div className="space-y-3">
                  <div className="tm-video-frame">
                    <iframe
                      src={`https://www.youtube-nocookie.com/embed/${selectedMaterial.videoId}`}
                      title={isAm ? selectedMaterial.titleAm : selectedMaterial.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      loading="lazy"
                    />
                  </div>
                  <div className="flex justify-end">
                    <a
                      href={`https://www.youtube.com/watch?v=${selectedMaterial.videoId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A1D42] hover:text-[#8E6B18]"
                    >
                      <span>{isAm ? 'በዩቲዩብ ይመልከቱ' : 'Watch on YouTube'}</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                  </div>
                </div>
              )}

              {/* Audio View */}
              {modalFormat === 'audio' && selectedMaterial.audioUrl && (
                <div className="rounded-xl border border-[#E3D9C1] bg-white p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0A1D42]">
                    <span>{isAm ? 'የድምፅ ትምህርት ማጫወቻ' : 'Parish Audio Lesson Player'}</span>
                    <span className="font-mono text-[11px] text-[#8E6B18]">
                      {isAm ? selectedMaterial.metaPillAm : selectedMaterial.metaPill}
                    </span>
                  </div>
                  <audio
                    ref={audioRef}
                    controls
                    preload="metadata"
                    src={selectedMaterial.audioUrl}
                    className="w-full"
                  />
                </div>
              )}

              {/* PDF View */}
              {modalFormat === 'pdf' && selectedMaterial.pdfUrl && (
                <div className="rounded-xl border border-[#E3D9C1] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E6B18]">
                      {isAm ? selectedMaterial.metaPillAm : selectedMaterial.metaPill}
                    </span>
                    <p className="mt-1 text-sm font-semibold text-[#0A1D42]">
                      {isAm
                        ? 'የሚታተም እና ለማውረድ የተዘጋጀ PDF ሰነድ'
                        : 'Printable PDF Study Companion Ready'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href={selectedMaterial.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0A1D42] px-4 py-2 text-xs font-semibold text-[#FBF7EE] hover:bg-[#06122B] transition-colors"
                    >
                      <span>{isAm ? 'PDF ክፈት' : 'Open PDF'}</span>
                      <span aria-hidden="true">↗</span>
                    </a>
                    <a
                      href={selectedMaterial.pdfUrl}
                      download
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#0A1D42]/25 bg-[#FBF7EE] px-4 py-2 text-xs font-semibold text-[#0A1D42] hover:bg-[#F4ECDB] transition-colors"
                    >
                      <span className="material-symbols-outlined text-sm" aria-hidden="true">
                        download
                      </span>
                      <span>{isAm ? 'አውርድ' : 'Download'}</span>
                    </a>
                  </div>
                </div>
              )}

              <p className="text-sm leading-relaxed text-[#3A4B6C]">
                {isAm ? selectedMaterial.descriptionAm : selectedMaterial.description}
              </p>

              {selectedMaterial.outline && selectedMaterial.outline.length > 0 && (
                <div className="rounded-xl border border-[#E3D9C1] bg-[#F4ECDB]/60 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#8E6B18]">
                    {isAm ? 'በዚህ ትምህርት ውስጥ የተካተቱ ነጥቦች' : 'Study Outline & Topics'}
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-xs text-[#0A1D42] list-disc pl-4">
                    {selectedMaterial.outline.map((point, idx) => (
                      <li key={idx}>{point}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </>
        )}
      </dialog>

      <Footer compact={false} />
    </div>
  );
}
