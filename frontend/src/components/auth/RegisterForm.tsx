'use client';

/**
 * RegisterForm.tsx
 * 4-step member registration  ->  POST /api/registration
 * Steps: 1 Personal, 2 Church & address, 3 Contact & emergency, 4 Account & consent
 */

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { API } from '@/lib/auth';
import {
  ETHIOPIAN_MONTHS,
  daysInEthiopianMonth,
  ethiopianToGregorian,
  getCurrentEthiopianDate,
  calculateAgeFromEthiopianDob,
  recommendedDivisionForAge,
  validateDivisionAndAge,
  divisionLabel,
} from '@/lib/ethiopianDate';

const STEPS = ['Personal', 'Church', 'Contact', 'Confirm'];

const EMPTY = {
  registrationType: 'LONG_TERM', division: '', fullName: '', christianName: '', gender: '', age: '',
  dateOfBirth: '', motherName: '', schoolOrOccupation: '',
  confessionFather: '', confessionChurch: '', confessionAddress: '', address: '', kebele: '', houseNumber: '',
  preferredDepartment: '', talentSkills: '',
  phoneNumber: '', emergencyContactName: '', emergencyRelationship: '', emergencyContactPhone: '',
  parentName: '', parentConsent: false, youthCovenantAccepted: false,
  password: '', confirm: '',
};
type Form = typeof EMPTY;

/** required fields per step (extra rules for the last step are in validate()) */
const REQUIRED: Record<number, { key: keyof Form; label: string }[]> = {
  0: [
    { key: 'division', label: 'Division' }, { key: 'fullName', label: 'Full name' },
    { key: 'christianName', label: 'Christian name' }, { key: 'gender', label: 'Gender' }, { key: 'age', label: 'Age' },
  ],
  1: [{ key: 'confessionFather', label: 'Confession father' }, { key: 'address', label: 'Address' }],
  2: [{ key: 'emergencyContactName', label: 'Emergency contact name' }, { key: 'emergencyContactPhone', label: 'Emergency contact phone' }],
  3: [],
};

const input =
  "w-full rounded-xl border border-[#e4d3ad] bg-[#fffdf9] px-3.5 py-2.5 font-['Crimson_Text',Georgia,serif] text-[16px] text-[#1c2740] outline-none transition placeholder:text-[#8a93a8] focus:border-[#c8952f] focus:ring-2 focus:ring-[#c8952f]/20";

function Field({ label, optional, children }: { label: string; optional?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block font-sans text-[12px] font-medium text-[#082052]">
        {label} {optional && <i className="font-normal not-italic text-[#8a93a8]">(optional)</i>}
      </span>
      {children}
    </label>
  );
}

export function RegisterForm() {
  const [step, setStep] = useState(0);
  const [f, setF] = useState<Form>(EMPTY);
  const [ecDob, setEcDob] = useState<{ year: string; month: string; day: string }>({
    year: '',
    month: '',
    day: '',
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState<{ number?: string } | null>(null);

  const currentEc = useMemo(() => getCurrentEthiopianDate(), []);
  const minEcYear = currentEc.year - 100;
  const maxEcYear = currentEc.year - 4;
  const ecYearOptions = useMemo(() => {
    const arr: number[] = [];
    for (let y = maxEcYear; y >= minEcYear; y--) arr.push(y);
    return arr;
  }, [minEcYear, maxEcYear]);

  const maxDayForSelected = useMemo(() => {
    const y = Number(ecDob.year) || currentEc.year;
    const m = Number(ecDob.month) || 1;
    return daysInEthiopianMonth(y, m);
  }, [ecDob.year, ecDob.month, currentEc.year]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const text = (k: keyof Form) => ({
    value: String(f[k]),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(k, e.target.value as never),
    className: input,
  });
  const isYouth = f.division === 'YOUTH';

  function handleEcDobChange(nextParts: { year: string; month: string; day: string }) {
    const yNum = Number(nextParts.year);
    const mNum = Number(nextParts.month);
    let dNum = Number(nextParts.day);
    if (yNum && mNum && dNum) {
      const maxD = daysInEthiopianMonth(yNum, mNum);
      if (dNum > maxD) {
        dNum = maxD;
        nextParts = { ...nextParts, day: String(maxD) };
      }
    }
    setEcDob(nextParts);

    if (yNum >= minEcYear && yNum <= currentEc.year && mNum >= 1 && mNum <= 13 && dNum >= 1) {
      const gregDate = ethiopianToGregorian(yNum, mNum, dNum);
      const calculatedAge = calculateAgeFromEthiopianDob(yNum, mNum, dNum);
      const recDiv = recommendedDivisionForAge(calculatedAge);
      setF((prev) => ({
        ...prev,
        dateOfBirth: gregDate.toISOString(),
        age: calculatedAge >= 0 ? String(calculatedAge) : '',
        division: !prev.division && calculatedAge >= 4 ? recDiv : prev.division,
      }));
    } else if (!nextParts.year && !nextParts.month && !nextParts.day) {
      setF((prev) => ({ ...prev, dateOfBirth: '' }));
    }
  }

  function validate(s: number): string[] {
    const errs = REQUIRED[s].filter(({ key }) => !String(f[key]).trim()).map(({ label }) => `${label} is required`);
    if (s === 0) {
      const partialDob = Boolean(ecDob.year || ecDob.month || ecDob.day);
      const fullDob = Boolean(ecDob.year && ecDob.month && ecDob.day);
      if (partialDob && !fullDob) {
        errs.push('Please select Month, Day, and Year for the Ethiopian Date of birth.');
      }
      if (fullDob) {
        const yNum = Number(ecDob.year);
        const mNum = Number(ecDob.month);
        const dNum = Number(ecDob.day);
        const dobAge = calculateAgeFromEthiopianDob(yNum, mNum, dNum);
        if (yNum > currentEc.year || dobAge < 4) {
          errs.push(
            `Ethiopian birth year ${yNum} E.C. is too recent (current Ethiopian year is ${currentEc.year} E.C.; minimum age is 4).`
          );
        } else if (f.age && Math.abs(dobAge - Number(f.age)) > 1) {
          errs.push(`Entered age (${f.age}) does not match the Ethiopian date of birth (calculated age: ${dobAge}).`);
        }
      }
      if (f.age) {
        const ageNum = Number(f.age);
        const divCheck = validateDivisionAndAge(f.division, ageNum);
        if (!divCheck.valid && divCheck.message && f.division) {
          errs.push(divCheck.message);
        } else if (ageNum < 4 || ageNum > 120) {
          errs.push('Please enter a valid age between 4 and 120.');
        }
      }
    }
    if (s === 3) {
      if (f.password.length < 6) errs.push('Password must be at least 6 characters');
      if (f.password !== f.confirm) errs.push('Passwords do not match');
      if (isYouth && !f.youthCovenantAccepted) errs.push('Please accept the youth covenant');
      if (!isYouth) {
        if (!f.parentName.trim()) errs.push('Parent or guardian name is required');
        if (!f.parentConsent) errs.push('Parent or guardian consent is required');
      }
    }
    return errs;
  }

  function next() {
    const errs = validate(step);
    setErrors(errs);
    if (errs.length === 0) setStep((s) => s + 1);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate(3);
    setErrors(errs);
    if (errs.length) return;

    const { confirm, ...rest } = f;
    const body: Record<string, unknown> = {};
    Object.entries(rest).forEach(([k, v]) => {
      if (typeof v === 'string' && v.trim() === '') return; // skip empty optional fields
      body[k] = v;
    });
    body.age = Number(f.age);
    if (f.dateOfBirth) body.dateOfBirth = new Date(f.dateOfBirth).toISOString();
    if (isYouth) { delete body.parentName; delete body.parentConsent; }

    setLoading(true);
    try {
      const res = await fetch(`${API}/api/registration`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const list: string[] = Array.isArray(json?.errors) && json.errors.length
          ? json.errors.map((x: { field?: string; message?: string }) => (x.field ? `${x.field}: ${x.message}` : x.message ?? 'Invalid value'))
          : [json?.message || 'Registration failed. Please try again.'];
        setErrors(list);
        return;
      }
      setDone({ number: json?.data?.registrationNumber });
    } catch {
      setErrors(['Cannot reach the server. Please check your connection and try again.']);
    } finally {
      setLoading(false);
    }
  }

  /* ── success ───────────────────────────────────────────────────────── */
  if (done) {
    return (
      <div className="mx-auto w-full max-w-[560px] rounded-2xl border border-[#ecdcb8] bg-[#fffdf9] p-9 text-center shadow-[0_6px_28px_rgba(15,35,82,.08)]">
        <img src="/images/cross.png" alt="" aria-hidden="true" className="mx-auto mb-3 h-[54px] w-auto" />
        <h2 className="font-['Playfair_Display',Georgia,serif] text-[26px] font-bold text-[#082052]">Registration Submitted</h2>
        <p className="mt-2 font-['Crimson_Text',Georgia,serif] text-[17px] leading-snug text-[#35609a]">
          Thank you! Your registration is waiting for approval by the administration.
        </p>
        {done.number && (
          <p className="mx-auto mt-4 inline-block rounded-full border border-[#e4d3ad] bg-[#f6efe0] px-5 py-2 font-sans text-[13px] font-semibold text-[#082052]">
            Registration No: {done.number}
          </p>
        )}
        <div className="mt-6">
          <Link href="/login" className="inline-block rounded-full bg-gradient-to-b from-[#d3a03c] to-[#b9852a] px-8 py-3 font-sans text-[13px] font-semibold text-white">Go to Login</Link>
        </div>
      </div>
    );
  }

  /* ── form ──────────────────────────────────────────────────────────── */
  return (
    <form onSubmit={submit} noValidate className="mx-auto w-full max-w-[760px] rounded-2xl border border-[#ecdcb8] bg-[#fffdf9] p-6 shadow-[0_6px_28px_rgba(15,35,82,.08)] sm:p-9">
      {/* progress */}
      <ol className="mb-8 flex items-center">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-1 items-center last:flex-none">
            <span className={`grid size-9 shrink-0 place-items-center rounded-full font-sans text-[13px] font-semibold ${i <= step ? 'bg-[#082052] text-white shadow-[0_0_0_4px_#f3e6cc]' : 'border border-[#e4d3ad] bg-[#f6efe0] text-[#8a93a8]'}`}>{i + 1}</span>
            <span className={`ml-2 hidden font-sans text-[12px] font-medium sm:block ${i <= step ? 'text-[#082052]' : 'text-[#8a93a8]'}`}>{s}</span>
            {i < STEPS.length - 1 && <span className={`mx-3 h-px flex-1 ${i < step ? 'bg-[#c8952f]' : 'bg-[#e4d3ad]'}`} />}
          </li>
        ))}
      </ol>

      <div className="grid gap-4 sm:grid-cols-2">
        {step === 0 && (
          <>
            <Field label="Registration type">
              <select {...text('registrationType')}><option value="LONG_TERM">Long term</option><option value="SHORT_TERM">Short term</option></select>
            </Field>
            <Field label="Division">
              <select
                value={f.division}
                onChange={(e) => set('division', e.target.value)}
                className={input}
              >
                <option value="">Select…</option>
                <option value="CHILDREN">Children (ages 4–14)</option>
                <option value="INTERMEDIATE">Intermediate (ages 13–17)</option>
                <option value="YOUTH">Youth (ages 18+)</option>
              </select>
            </Field>
            <Field label="Full name"><input {...text('fullName')} placeholder="As written on your ID" /></Field>
            <Field label="Christian name"><input {...text('christianName')} /></Field>
            <Field label="Gender">
              <select {...text('gender')}><option value="">Select…</option><option value="MALE">Male</option><option value="FEMALE">Female</option></select>
            </Field>
            <Field label="Age">
              <input
                value={f.age}
                onChange={(e) => {
                  const val = e.target.value;
                  const n = Number(val);
                  setF((prev) => ({
                    ...prev,
                    age: val,
                    division: !prev.division && n >= 4 && n <= 120 ? recommendedDivisionForAge(n) : prev.division,
                  }));
                }}
                type="number"
                min={4}
                max={120}
                placeholder="Auto-calculated from DOB"
                className={input}
              />
            </Field>
            <div className="sm:col-span-2">
              <span className="mb-1 block font-sans text-[12px] font-medium text-[#082052]">
                Date of birth — Ethiopian Calendar (የልደት ቀን በኢትዮጵያ ዘመን አቆጣጠር){' '}
                <i className="font-normal not-italic text-[#8a93a8]">(optional, E.C. · current year {currentEc.year} ዓ.ም)</i>
              </span>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <select
                  aria-label="Ethiopian birth month"
                  value={ecDob.month}
                  onChange={(e) => handleEcDobChange({ ...ecDob, month: e.target.value })}
                  className={`${input} col-span-2 sm:col-span-1`}
                >
                  <option value="">Month (ወር)</option>
                  {ETHIOPIAN_MONTHS.map((m) => (
                    <option key={m.number} value={m.number}>
                      {m.en} ({m.am})
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Ethiopian birth day"
                  value={ecDob.day}
                  onChange={(e) => handleEcDobChange({ ...ecDob, day: e.target.value })}
                  className={input}
                >
                  <option value="">Day (ቀን)</option>
                  {Array.from({ length: maxDayForSelected }, (_, idx) => idx + 1).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Ethiopian birth year"
                  value={ecDob.year}
                  onChange={(e) => handleEcDobChange({ ...ecDob, year: e.target.value })}
                  className={input}
                >
                  <option value="">Year (ዓ.ም)</option>
                  {ecYearOptions.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr} E.C.
                    </option>
                  ))}
                </select>
              </div>
              {f.age && Number(f.age) >= 4 && (() => {
                const check = validateDivisionAndAge(f.division, Number(f.age));
                if (f.division && !check.valid) {
                  return (
                    <p className="mt-1.5 font-sans text-[12px] font-medium text-[#a03a2c]">
                      ⚠ {check.message}{' '}
                      <button
                        type="button"
                        onClick={() => set('division', check.recommended)}
                        className="ml-1 underline font-semibold text-[#082052]"
                      >
                        Switch to {divisionLabel(check.recommended)}
                      </button>
                    </p>
                  );
                }
                return (
                  <p className="mt-1.5 font-sans text-[12px] text-[#35609a]">
                    Recommended division for age {f.age}: <b>{divisionLabel(check.recommended)}</b>
                  </p>
                );
              })()}
            </div>
            <Field label="Mother's name" optional><input {...text('motherName')} /></Field>
            <div className="sm:col-span-2"><Field label="School or occupation" optional><input {...text('schoolOrOccupation')} /></Field></div>
          </>
        )}

        {step === 1 && (
          <>
            <Field label="Confession father"><input {...text('confessionFather')} /></Field>
            <Field label="Confession church" optional><input {...text('confessionChurch')} /></Field>
            <div className="sm:col-span-2"><Field label="Confession father's address" optional><input {...text('confessionAddress')} /></Field></div>
            <div className="sm:col-span-2"><Field label="Your address"><input {...text('address')} placeholder="City / town" /></Field></div>
            <Field label="Kebele" optional><input {...text('kebele')} /></Field>
            <Field label="House number" optional><input {...text('houseNumber')} /></Field>
            <Field label="Preferred department" optional><input {...text('preferredDepartment')} placeholder="e.g. Mezmur" /></Field>
            <Field label="Talent or skills" optional><input {...text('talentSkills')} /></Field>
          </>
        )}

        {step === 2 && (
          <>
            <div className="sm:col-span-2"><Field label="Your phone number" optional><input {...text('phoneNumber')} type="tel" placeholder="+251 9…" /></Field></div>
            <Field label="Emergency contact name"><input {...text('emergencyContactName')} /></Field>
            <Field label="Relationship" optional><input {...text('emergencyRelationship')} placeholder="e.g. Father" /></Field>
            <div className="sm:col-span-2"><Field label="Emergency contact phone"><input {...text('emergencyContactPhone')} type="tel" placeholder="+251 9…" /></Field></div>
          </>
        )}

        {step === 3 && (
          <>
            <Field label="Create a password"><input {...text('password')} type="password" autoComplete="new-password" placeholder="At least 6 characters" /></Field>
            <Field label="Confirm password"><input {...text('confirm')} type="password" autoComplete="new-password" /></Field>

            <div className="rounded-xl border border-[#e4d3ad] bg-[#f6efe0] p-4 sm:col-span-2">
              {isYouth ? (
                <label className="flex items-start gap-3 font-['Crimson_Text',Georgia,serif] text-[16px] text-[#1c2740]">
                  <input type="checkbox" checked={f.youthCovenantAccepted} onChange={(e) => set('youthCovenantAccepted', e.target.checked)} className="mt-1 size-4 accent-[#b9852a]" />
                  I accept the Sunday School youth covenant.
                </label>
              ) : (
                <div className="space-y-3">
                  <Field label="Parent or guardian name"><input {...text('parentName')} /></Field>
                  <label className="flex items-start gap-3 font-['Crimson_Text',Georgia,serif] text-[16px] text-[#1c2740]">
                    <input type="checkbox" checked={f.parentConsent} onChange={(e) => set('parentConsent', e.target.checked)} className="mt-1 size-4 accent-[#b9852a]" />
                    My parent or guardian agrees to this registration.
                  </label>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {errors.length > 0 && (
        <ul role="alert" className="mt-5 list-inside list-disc rounded-lg border border-[#f0c9c4] bg-[#fdf1ef] px-4 py-3 font-sans text-[12.5px] text-[#a03a2c]">
          {errors.map((m) => <li key={m}>{m}</li>)}
        </ul>
      )}

      <div className="mt-7 flex items-center justify-between gap-3">
        {step > 0 ? (
          <button type="button" onClick={() => { setErrors([]); setStep((s) => s - 1); }} className="rounded-full border-[1.5px] border-[#dcc08a] bg-[#fffbf1] px-6 py-2.5 font-sans text-[13px] font-semibold text-[#b9852a]">Back</button>
        ) : <span />}

        {step < STEPS.length - 1 ? (
          <button type="button" onClick={next} className="rounded-full bg-gradient-to-b from-[#d3a03c] to-[#b9852a] px-8 py-2.5 font-sans text-[13px] font-semibold text-white shadow-[0_3px_10px_rgba(185,133,42,.35)]">Next</button>
        ) : (
          <button type="submit" disabled={loading} className="rounded-full bg-gradient-to-b from-[#d3a03c] to-[#b9852a] px-8 py-2.5 font-sans text-[13px] font-semibold text-white shadow-[0_3px_10px_rgba(185,133,42,.35)] disabled:opacity-60">
            {loading ? 'Submitting…' : 'Submit Registration'}
          </button>
        )}
      </div>

      <p className="mt-5 text-center font-['Crimson_Text',Georgia,serif] text-[15px] text-[#35609a]">
        Already registered? <Link href="/login" className="font-semibold text-[#b9852a] underline">Sign in</Link>
      </p>
    </form>
  );
}