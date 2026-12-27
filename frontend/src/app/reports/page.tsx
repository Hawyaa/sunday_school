'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { useReportsData } from '@/hooks/useReportsData';
import { useAppStore } from '@/lib/store';
import { ReportViewer } from '@/components/reports/ReportViewer';
import type { ChurchReport } from '@/types/report';
import { useCmsPage, getSection, getFieldVal, resolveMediaUrl } from '@/lib/cmsStore';
import './reports.css';

export default function ReportsPage() {
  const { locale } = useAppStore();
  const isAm = locale === 'am';

  const { page: reportsCms } = useCmsPage('reports');
  const hSec = getSection(reportsCms, 'h');

  // Load live/stored reports
  const { reports, isLoading } = useReportsData('All', 'All Types', '');

  // Local state for instant client filtering & sorting matching the HTML script
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'n' | 'o'>('n');
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [activeViewerReport, setActiveViewerReport] = useState<ChurchReport | null>(null);

  // Extract distinct years from reports list
  const availableYears = useMemo(() => {
    const yearsSet = new Set<string>();
    reports.forEach((r) => {
      const match = r.dateStr.match(/\d{4}/);
      if (match) {
        yearsSet.add(match[0]);
      }
    });
    return Array.from(yearsSet).sort().reverse();
  }, [reports]);

  // Filter and sort reports
  const filteredReports = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    let result = reports.filter((r) => {
      const textToSearch = [
        r.title,
        r.titleAm || '',
        r.description || '',
        r.descriptionAm || '',
        r.category,
        r.dateStr,
      ]
        .join(' ')
        .toLowerCase();

      const matchesQuery = !q || textToSearch.includes(q);
      const matchesYear = !selectedYear || r.dateStr.includes(selectedYear);

      return matchesQuery && matchesYear;
    });

    // Sort order: 'n' = newest first, 'o' = oldest first
    result.sort((a, b) => {
      // Numerical or ID based order fallback
      const yearA = parseInt(a.dateStr.match(/\d{4}/)?.[0] || '0', 10);
      const yearB = parseInt(b.dateStr.match(/\d{4}/)?.[0] || '0', 10);
      if (yearA !== yearB) {
        return sortOrder === 'n' ? yearB - yearA : yearA - yearB;
      }
      return sortOrder === 'n' ? b.id.localeCompare(a.id) : a.id.localeCompare(b.id);
    });

    return result;
  }, [reports, searchQuery, sortOrder, selectedYear]);

  const hasActiveFilters = searchQuery.trim() !== '' || selectedYear !== '';

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedYear('');
  };

  const handleOpenReport = (e: React.MouseEvent, report: ChurchReport) => {
    e.preventDefault();
    if (report.fileUrl && report.fileUrl !== '#') {
      window.open(report.fileUrl, '_blank', 'noopener,noreferrer');
    } else {
      setActiveViewerReport(report);
    }
  };

  return (
    <div className="reports-page">
      <Header />

      <main className="flex-1">
        {/* ── Blurred Atmospheric Sanctuary Hero Section ── */}
        <div className="rp-banner-hero">
          <img
            src={
              resolveMediaUrl(
                getFieldVal(hSec, 'Hero photo', '/images/events/hero.jpg', false)
              ) || '/images/events/hero.jpg'
            }
            alt={
              isAm
                ? 'በደብረ ዲዮስቆሮስ ቤተክርስቲያን የመንፈሳዊ ጉባኤና የበዓል አከባበር'
                : 'Candlelit Ethiopian Orthodox church interior during parish celebration'
            }
            className="rp-banner-bg"
            onError={(e) => {
              const img = e.currentTarget;
              if (!img.src.includes('featured.jpg')) {
                img.src = '/images/events/featured.jpg';
              }
            }}
          />
          <div className="rp-banner-overlay" aria-hidden="true" />

          <section aria-labelledby="reports-heading" className="rp-banner-inner">
            {/* Breadcrumb */}
            <nav aria-label="Breadcrumb" className="rp-banner-crumb">
              <Link href="/" className="rp-banner-crumb-link">
                {isAm ? 'መነሻ' : 'Home'}
              </Link>
              <span className="rp-banner-crumb-sep" aria-hidden="true">&gt;</span>
              <span className="rp-banner-crumb-curr">
                {isAm ? 'ሪፖርቶች' : 'Reports'}
              </span>
            </nav>

            {/* Display Headline with Gold Accent */}
            <h1 id="reports-heading" className="rp-banner-title">
              {(() => {
                const cmsTitle = getFieldVal(hSec, 'Title', '', isAm).trim();
                if (cmsTitle && cmsTitle !== 'Reports' && cmsTitle !== 'ሪፖርቶች') {
                  return cmsTitle;
                }
                return isAm ? (
                  <>
                    ኦፊሴላዊ የቤተክርስቲያንና <span className="rp-banner-title-gold">የአስተዳደር</span> ሪፖርቶች።
                  </>
                ) : (
                  <>
                    Official Church &amp; <span className="rp-banner-title-gold">Administrative</span> Reports.
                  </>
                );
              })()}
            </h1>

            {/* Description */}
            <p className="rp-banner-desc">
              {getFieldVal(
                hSec,
                'Intro',
                isAm
                  ? 'ትምህርታዊ፣ መንፈሳዊና ማህበራዊ አገልግሎቶችን ጨምሮ የተለያዩ ይፋዊ የቤተክርስቲያንና የአስተዳደር ሪፖርቶችን ይመልከቱ።'
                  : 'Access and review various official church and administrative reports, including educational, service, and community reports.',
                isAm
              )}
            </p>

            {/* Dual Action Buttons */}
            <div className="rp-banner-actions">
              <a href="#all-reports" className="rp-btn-primary">
                <span>
                  {getFieldVal(
                    hSec,
                    'Button label',
                    isAm ? 'ሁሉንም ሪፖርቶች ይመልከቱ' : 'View all reports',
                    isAm
                  )}
                </span>
                <svg
                  className="rp-btn-icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m9 18 6-6-6-6" />
                </svg>
              </a>

              <a href="#report-categories" className="rp-btn-secondary">
                <span>{isAm ? 'የሪፖርት ምድቦችን ይመልከቱ' : 'Explore Report Categories'}</span>
                <svg
                  className="rp-btn-icon rp-btn-icon-gold"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 5v14" />
                  <path d="m19 12-7 7-7-7" />
                </svg>
              </a>
            </div>
          </section>
        </div>

        <div id="all-reports" className="w rp-list-wrap">
          {/* Tools Bar */}
          <div id="list" className="tools">
            <label>
              <span aria-hidden="true">⌕</span>
              <input
                id="q"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isAm ? 'ሪፖርቶችን በርእስ ወይም በቁልፍ ቃል ይፈልጉ…' : 'Search reports by title or keyword…'}
                aria-label="Search reports"
              />
            </label>

            <select
              id="s"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as 'n' | 'o')}
              aria-label="Sort"
            >
              <option value="n">{isAm ? 'ቅደም ተከተል፡ አዲስ' : 'Sort by: Newest'}</option>
              <option value="o">{isAm ? 'ቅደም ተከተል፡ የቆየ' : 'Sort by: Oldest'}</option>
            </select>

            <span className="cnt" id="c">
              {filteredReports.length}{' '}
              {filteredReports.length === 1
                ? isAm
                  ? 'ሪፖርት'
                  : 'report'
                : isAm
                ? 'ሪፖርቶች'
                : 'reports'}
              {hasActiveFilters && (
                <button type="button" className="clr" id="clr" onClick={clearFilters}>
                  {isAm ? 'ማጣሪያዎችን አጽዳ' : 'Clear filters'}
                </button>
              )}
            </span>
          </div>

          {/* Year Filter Tabs */}
          <div id="report-categories" className="yt scroll-mt-24" role="group" aria-label="Filter by year">
            <button
              type="button"
              className={selectedYear === '' ? 'sel' : ''}
              onClick={() => setSelectedYear('')}
            >
              {isAm ? 'ሁሉም' : 'All'}
            </button>
            {availableYears.map((year) => (
              <button
                key={year}
                type="button"
                className={selectedYear === year ? 'sel' : ''}
                onClick={() => setSelectedYear(year)}
              >
                {year}
              </button>
            ))}
          </div>

          {/* Main Layout Grid */}
          <div className="main">
            <div id="rl">
              {isLoading ? (
                <div className="py-12 text-center text-slate-500 font-serif italic text-xl">
                  {isAm ? 'ሪፖርቶች በመጫን ላይ ናቸው...' : 'Loading official reports...'}
                </div>
              ) : filteredReports.length > 0 ? (
                filteredReports.map((report, idx) => (
                  <div
                    key={report.id}
                    className="rp"
                    style={{ animationDelay: `${idx * 0.08}s` }}
                    onClick={(e) => handleOpenReport(e, report)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        handleOpenReport(e as any, report);
                      }
                    }}
                  >
                    <div className="d">
                      {report.dateStr}
                      <small>{report.fileSize || '1.8 MB'}</small>
                    </div>

                    <div>
                      <h3>{isAm && report.titleAm ? report.titleAm : report.title}</h3>
                      <p>
                        {isAm && report.descriptionAm
                          ? report.descriptionAm
                          : report.description ||
                            (isAm
                              ? 'ኦፊሴላዊ የሰንበት ት/ቤትና የአስተዳደር አገልግሎት ሪፖርት።'
                              : 'Official Sunday school administrative and service report.')}
                      </p>
                    </div>

                    <span className="pdf">
                      {isAm ? 'ፒዲኤፍ እይ →' : 'View PDF →'}
                    </span>
                  </div>
                ))
              ) : (
                <div className="none" style={{ display: 'block' }}>
                  {isAm ? 'ከፍለጋዎ ጋር የሚዛመድ ሪፖርት አልተገኘም።' : 'No reports match your search.'}
                </div>
              )}
            </div>

            {/* Sticky Marginalia Sidebar */}
            <aside>
              <div className="note">
                <span className="cross">✛</span>
                <h3>{isAm ? 'የተለየ ሪፖርት ይፈልጋሉ?' : 'Need a specific report?'}</h3>
                <p>
                  {isAm
                    ? 'የሚፈልጉትን ሪፖርት ካላገኙ እባክዎን የቤተክርስቲያኑን አስተዳደር በቀጥታ ያነጋግሩ።'
                    : 'If you can’t find the report you’re looking for, please contact the church administration.'}
                </p>
                <Link className="btn bn" href="/contact">
                  {isAm ? 'አስተዳደሩን ያነጋግሩ' : 'Contact Admin'}
                </Link>
              </div>
            </aside>
          </div>
        </div>

        {/* Sacred Quote Band */}
        <section className="band">
          <div className="w">
            <blockquote>
              {isAm
                ? '«ቤተክርስቲያኑን በቅን ልብ የሚያገለግሉትን ሁሉ እግዚአብሔር ይባርክ።»'
                : 'May the Lord bless all who serve His Church with a pure heart.'}
            </blockquote>
            <small>✛ {isAm ? 'አቡነ ሚዲያ' : 'ABUNE MEDIA'}</small>
          </div>
        </section>
      </main>

      <Footer compact={false} />

      {/* PDF Modal Viewer for in-browser inspection */}
      {activeViewerReport && (
        <ReportViewer
          report={activeViewerReport}
          onClose={() => setActiveViewerReport(null)}
        />
      )}
    </div>
  );
}
