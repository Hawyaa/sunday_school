'use client';

import React from 'react';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import { useCmsPage, getSection, getFieldVal } from '@/lib/cmsStore';

export function UrgentBanner() {
  const { locale } = useAppStore();
  const isAm = locale === 'am';
  const { page, isSectionVisible } = useCmsPage('shared');

  if (!isSectionVisible('tb')) return null;

  const tbSec = getSection(page, 'tb');
  const message = getFieldVal(
    tbSec,
    'Message',
    isAm
      ? 'በዚህ ሳምንት የሚተላለፈው የአቡነ ሚዲያ መርሐ ግብር ተሻሽሏል።'
      : 'Attention: This week’s Abune Media schedule has been updated.',
    isAm
  );
  const href = getFieldVal(tbSec, 'Link', '/announcements', false);
  const linkLabel = getFieldVal(
    tbSec,
    'Link label',
    isAm ? 'ዝርዝሩን ይመልከቱ >' : 'View Details >',
    isAm
  );

  return (
    <div className="bg-[#082052] text-white px-6 py-2.5 text-sm font-medium flex justify-between items-center z-50">
      <div className="max-w-[1280px] mx-auto w-full flex justify-between items-center">
        <span className="flex items-center gap-2">
          <span>⚠️</span>
          <span>{message}</span>
        </span>
        <Link
          href={href}
          className="text-white underline font-semibold hover:text-[#F8F0E5] transition shrink-0 ml-4"
        >
          {linkLabel}
        </Link>
      </div>
    </div>
  );
}
