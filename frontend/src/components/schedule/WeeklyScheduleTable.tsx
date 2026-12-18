'use client';

/**
 * WeeklyScheduleTable.tsx
 *
 * Clean table of weekly church services with day badges and scripture quote.
 */

import React, { useState, useEffect } from 'react';
import { useAppStore } from '@/lib/store';
import { fetchSchedules } from '@/services/schedule';

interface ScheduleRow {
  day: string;
  dayAm: string;
  time: string;
  service: string;
  serviceAm: string;
  location: string;
  type: 'weekly' | 'special';
}

const SCHEDULE_DATA: ScheduleRow[] = [
  { day: 'Sunday', dayAm: 'እሑድ', time: '8:00 – 9:00 AM', service: 'Morning Prayer', serviceAm: 'የጠዋት ጸሎት', location: 'Church Grounds, Addis Ababa', type: 'weekly' },
  { day: 'Sunday', dayAm: 'እሑድ', time: '9:00 – 10:00 AM', service: 'Holy Liturgy (Mass)', serviceAm: 'ቅዳሴ (ቅድስት ቁርባን)', location: 'Church Grounds, Addis Ababa', type: 'weekly' },
  { day: 'Tuesday', dayAm: 'ማክሰኞ', time: '3:00 – 4:00 PM', service: 'Bible Study & Teaching', serviceAm: 'መጽሐፍ ቅዱስ ጥናትና ትምህርት', location: 'Church Hall 1', type: 'weekly' },
  { day: 'Wednesday', dayAm: 'ረቡዕ', time: '3:00 – 4:00 PM', service: 'Vespers (Evening Prayer)', serviceAm: 'ማህሌት (የምሽት ጸሎት)', location: 'Church Hall 1', type: 'weekly' },
  { day: 'Thursday', dayAm: 'ሐሙስ', time: '3:00 – 4:00 PM', service: 'Youth Fellowship', serviceAm: 'የወጣቶች ኅብረት', location: 'Church Hall 2', type: 'weekly' },
  { day: 'Friday', dayAm: 'ዓርብ', time: '3:00 – 4:00 PM', service: 'Confession & Spiritual Guidance', serviceAm: 'ኑዛዜና መንፈሳዊ ምክር', location: 'Church Hall 2', type: 'weekly' },
  { day: 'Saturday', dayAm: 'ቅዳሜ', time: '3:00 – 4:00 PM', service: 'Choir Practice', serviceAm: 'የዝማሬ ልምምድ', location: 'Church Hall 3', type: 'weekly' },
  { day: 'Saturday', dayAm: 'ቅዳሜ', time: '8:00 – 10:00 AM', service: 'Special Prayer Service', serviceAm: 'ልዩ የጸሎት አገልግሎት', location: 'Church Grounds, Addis Ababa', type: 'special' },
];

interface Props {
  filter?: string;
}

export function WeeklyScheduleTable({ filter = 'all' }: Props) {
  const { locale } = useAppStore();
  const [scheduleList, setScheduleList] = useState<ScheduleRow[]>(SCHEDULE_DATA);

  useEffect(() => {
    fetchSchedules()
      .then((items) => {
        if (items && items.length > 0) {
          const amDays: Record<string, string> = {
            Sunday: 'እሑድ',
            Monday: 'ሰኞ',
            Tuesday: 'ማክሰኞ',
            Wednesday: 'ረቡዕ',
            Thursday: 'ሐሙስ',
            Friday: 'ዓርብ',
            Saturday: 'ቅዳሜ',
          };
          const mapped: ScheduleRow[] = items.map((s) => ({
            day: s.dayOfWeek,
            dayAm: amDays[s.dayOfWeek] || s.dayOfWeek,
            time: `${s.startTime} – ${s.endTime}`,
            service: s.title,
            serviceAm: s.activity || s.title,
            location: s.location || 'Church Grounds, Addis Ababa',
            type: (s.targetGroup?.toLowerCase().includes('special') ? 'special' : 'weekly') as 'weekly' | 'special',
          }));
          setScheduleList(mapped);
        }
      })
      .catch(() => {});
  }, []);

  const filteredData = filter === 'all'
    ? scheduleList
    : filter === 'weekly'
      ? scheduleList.filter((r) => r.type === 'weekly')
      : filter === 'special'
        ? scheduleList.filter((r) => r.type === 'special')
        : scheduleList;

  return (
    <section className="bg-white rounded-xl p-7 border border-[#E3EEF8] shadow-[0_4px_12px_rgba(30,42,94,0.03)]">
      {/* Header Row */}
      <div className="flex flex-wrap justify-between items-start gap-4 mb-5">
        <div className="flex items-center gap-3">
          <div className="w-[38px] h-[38px] bg-[#E3EEF8] rounded-lg flex items-center justify-center text-lg text-[#082052]">
            📅
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-[#082052] leading-tight">
              {locale === 'am' ? 'ሳምንታዊ የአገልግሎት መርሐ ግብር' : 'Weekly Service Schedule'}
            </h3>
            <p className="text-xs text-[#44506B]">
              {locale === 'am'
                ? 'በሳምንቱ ውስጥ ለሚደረጉ መደበኛ አገልግሎቶቻችን ይምጡ።'
                : 'Join us for our regular services throughout the week.'}
            </p>
          </div>
        </div>
        <p className="italic text-xs text-[#8A6414] text-right max-w-[320px]">
          {locale === 'am'
            ? '"ሁለት ወይም ሦስት በስሜ በሚሰበሰቡበት እኔ በመካከላቸው እገኛለሁ።" — ማቴዎስ 18:20'
            : '"For where two or three are gathered in my name, there am I among them." — Matthew 18:20'}
        </p>
      </div>

      {/* Mobile Cards */}
      <div className="space-y-3 sm:hidden">
        {filteredData.map((row, i) => (
          <div
            key={`mobile-${row.day}-${row.time}-${i}`}
            className="rounded-xl border border-[#E3EEF8] bg-[#FAFBFD] p-3.5 shadow-[0_1px_4px_rgba(8,32,82,0.04)]"
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="inline-block rounded-md bg-[#E3EEF8] px-2.5 py-1 text-xs font-bold text-[#082052]">
                {locale === 'am' ? row.dayAm : row.day}
              </span>
              <span className="text-xs font-medium text-[#44506B]">
                {row.time}
              </span>
            </div>
            <div className="text-[14px] font-bold leading-snug text-[#082052]">
              {locale === 'am' ? row.serviceAm : row.service}
            </div>
            <div className="mt-1 text-xs text-[#44506B]">
              {row.location}
            </div>
          </div>
        ))}
      </div>

      {/* Desktop/Tablet Table */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-[#F4F8FC]">
              <th className="text-[#082052] text-[13px] font-bold py-3 px-4 border-b-2 border-[#E3EEF8]">
                {locale === 'am' ? 'ቀን' : 'Day'}
              </th>
              <th className="text-[#082052] text-[13px] font-bold py-3 px-4 border-b-2 border-[#E3EEF8]">
                {locale === 'am' ? 'ሰዓት' : 'Time'}
              </th>
              <th className="text-[#082052] text-[13px] font-bold py-3 px-4 border-b-2 border-[#E3EEF8]">
                {locale === 'am' ? 'አገልግሎት' : 'Service'}
              </th>
              <th className="text-[#082052] text-[13px] font-bold py-3 px-4 border-b-2 border-[#E3EEF8]">
                {locale === 'am' ? 'ቦታ' : 'Location'}
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredData.map((row, i) => (
              <tr key={`${row.day}-${row.time}-${i}`} className="hover:bg-[#E3EEF8]/30 transition">
                <td className="py-3.5 px-4 border-b border-[#EDF2F7] text-[13px]">
                  <span className="bg-[#E3EEF8] text-[#082052] px-2.5 py-1 rounded-md text-xs font-bold inline-block">
                    {locale === 'am' ? row.dayAm : row.day}
                  </span>
                </td>
                <td className="py-3.5 px-4 border-b border-[#EDF2F7] text-[13px] text-[#44506B]">
                  {row.time}
                </td>
                <td className="py-3.5 px-4 border-b border-[#EDF2F7] text-[13px] font-bold text-[#082052]">
                  {locale === 'am' ? row.serviceAm : row.service}
                </td>
                <td className="py-3.5 px-4 border-b border-[#EDF2F7] text-[13px] text-[#44506B]">
                  📍 {row.location}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
