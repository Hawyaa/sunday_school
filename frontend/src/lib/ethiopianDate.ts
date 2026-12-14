/**
 * src/lib/ethiopianDate.ts
 * Exact Ethiopian Calendar (E.C. / ዓ.ም) <-> Gregorian conversion, formatting,
 * age computation, and Sunday School division matching.
 */

export interface EthiopianDateParts {
  year: number;
  month: number; // 1..13 (Meskerem..Pagume)
  day: number;   // 1..30 (or 1..5/6 in Pagume)
}

export const ETHIOPIAN_MONTHS = [
  { number: 1, en: 'Meskerem', am: 'መስከረም' },
  { number: 2, en: 'Tikimt', am: 'ጥቅምት' },
  { number: 3, en: 'Hidar', am: 'ኅዳር' },
  { number: 4, en: 'Tahsas', am: 'ታኅሣሥ' },
  { number: 5, en: 'Tir', am: 'ጥር' },
  { number: 6, en: 'Yekatit', am: 'የካቲት' },
  { number: 7, en: 'Megabit', am: 'መጋቢት' },
  { number: 8, en: 'Miyazya', am: 'ሚያዝያ' },
  { number: 9, en: 'Ginbot', am: 'ግንቦት' },
  { number: 10, en: 'Sene', am: 'ሰኔ' },
  { number: 11, en: 'Hamle', am: 'ሐምሌ' },
  { number: 12, en: 'Nehase', am: 'ነሐሴ' },
  { number: 13, en: 'Pagume', am: 'ጳጉሜን' },
] as const;

const ETHIOPIC_EPOCH = 1724221; // JDN of Meskerem 1, 1 E.C.

export function isEthiopianLeapYear(ecYear: number): boolean {
  return ((ecYear % 4) + 4) % 4 === 3;
}

export function daysInEthiopianMonth(ecYear: number, ecMonth: number): number {
  if (ecMonth === 13) return isEthiopianLeapYear(ecYear) ? 6 : 5;
  return 30;
}

function ethiopianToJdn(year: number, month: number, day: number): number {
  return (
    ETHIOPIC_EPOCH +
    365 * (year - 1) +
    Math.floor(year / 4) +
    30 * (month - 1) +
    (day - 1)
  );
}

function gregorianToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const yy = year + 4800 - a;
  const mm = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * mm + 2) / 5) +
    365 * yy +
    Math.floor(yy / 4) -
    Math.floor(yy / 100) +
    Math.floor(yy / 400) -
    32045
  );
}

function jdnToGregorian(jdn: number): { year: number; month: number; day: number } {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor((146097 * b) / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor((1461 * d) / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);
  return { year, month, day };
}

function jdnToEthiopian(jdn: number): EthiopianDateParts {
  const diff = jdn - ETHIOPIC_EPOCH;
  const cycle = Math.floor(diff / 1461);
  const r = ((diff % 1461) + 1461) % 1461;

  let yearOffset = 0;
  let dayOfYear = r;
  if (r < 365) {
    yearOffset = 0;
    dayOfYear = r;
  } else if (r < 730) {
    yearOffset = 1;
    dayOfYear = r - 365;
  } else if (r < 1096) {
    yearOffset = 2;
    dayOfYear = r - 730; // leap year (366 days)
  } else {
    yearOffset = 3;
    dayOfYear = r - 1096;
  }

  const year = 4 * cycle + yearOffset + 1;
  const month = Math.floor(dayOfYear / 30) + 1;
  const day = (dayOfYear % 30) + 1;
  return { year, month, day };
}

export function ethiopianToGregorian(ecYear: number, ecMonth: number, ecDay: number): Date {
  const safeDay = Math.min(Math.max(1, ecDay), daysInEthiopianMonth(ecYear, ecMonth));
  const jdn = ethiopianToJdn(ecYear, ecMonth, safeDay);
  const g = jdnToGregorian(jdn);
  return new Date(Date.UTC(g.year, g.month - 1, g.day, 12, 0, 0));
}

export function gregorianToEthiopian(date: Date): EthiopianDateParts {
  const jdn = gregorianToJdn(date.getFullYear(), date.getMonth() + 1, date.getDate());
  return jdnToEthiopian(jdn);
}

export function getCurrentEthiopianDate(): EthiopianDateParts {
  return gregorianToEthiopian(new Date());
}

export function formatEthiopianDate(input?: string | Date | null, locale: 'en' | 'am' = 'en'): string {
  if (!input) return '';
  const d = typeof input === 'string' ? new Date(input) : input;
  if (isNaN(d.getTime())) return '';
  const ec = gregorianToEthiopian(d);
  const mObj = ETHIOPIAN_MONTHS[ec.month - 1] || ETHIOPIAN_MONTHS[0];
  return locale === 'am'
    ? `${mObj.am} ${ec.day}፣ ${ec.year} ዓ.ም`
    : `${ec.day} ${mObj.en} ${ec.year} E.C.`;
}

export function calculateAgeFromEthiopianDob(ecYear: number, ecMonth: number, ecDay: number): number {
  const nowEc = getCurrentEthiopianDate();
  let age = nowEc.year - ecYear;
  if (nowEc.month < ecMonth || (nowEc.month === ecMonth && nowEc.day < ecDay)) {
    age -= 1;
  }
  return age;
}

export type SundayDivision = 'CHILDREN' | 'INTERMEDIATE' | 'YOUTH';

export function recommendedDivisionForAge(age: number): SundayDivision {
  if (age < 15) return 'CHILDREN';
  if (age <= 17) return 'INTERMEDIATE';
  return 'YOUTH';
}

export function divisionLabel(div: SundayDivision): string {
  if (div === 'CHILDREN') return 'Children (ages 4–14)';
  if (div === 'INTERMEDIATE') return 'Intermediate (ages 13–17)';
  return 'Youth (ages 18+)';
}

export function validateDivisionAndAge(
  division: string,
  age: number
): { valid: boolean; message?: string; recommended: SundayDivision } {
  const recommended = recommendedDivisionForAge(age);
  if (isNaN(age) || age < 4 || age > 120) {
    return {
      valid: false,
      recommended,
      message: 'Student age must be between 4 and 120 years (please check the Ethiopian birth year).',
    };
  }
  if (division === 'CHILDREN' && age > 14) {
    return {
      valid: false,
      recommended,
      message: `Age ${age} does not match the Children division (ages 4–14). Recommended: ${divisionLabel(recommended)}.`,
    };
  }
  if (division === 'INTERMEDIATE' && (age < 13 || age > 17)) {
    return {
      valid: false,
      recommended,
      message: `Age ${age} does not match the Intermediate division (ages 13–17). Recommended: ${divisionLabel(recommended)}.`,
    };
  }
  if (division === 'YOUTH' && age < 18) {
    return {
      valid: false,
      recommended,
      message: `Age ${age} does not match the Youth division (ages 18+). Recommended: ${divisionLabel(recommended)}.`,
    };
  }
  return { valid: true, recommended };
}
