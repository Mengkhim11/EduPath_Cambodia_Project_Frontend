import React, { useCallback, useEffect, useState } from 'react';
import { catalogService } from '../services/catalogService';
import { useCatalog } from '../hooks/useCatalog';
import { CatalogStatus } from '../components/CatalogStatus';
import { CardScholarship } from '../components/CardScholarship';
import { useApp } from '../context/AppContext';
import { BadgeInfo, BadgeTeal } from '../components/Badge';
import { Button } from '../components/Button';
import { BannerAiGuidance } from '../components/BannerAiGuidance';
import { universityService } from '../services/universityService';

export function UniversityDetailPage() {
  const { selectedUniversityId, navigateTo } = useApp();
  const id = String(selectedUniversityId ?? '');
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const isDatabaseId = /^[1-9]\d*$/.test(id);

  useEffect(() => {
    if (!isDatabaseId) return;
    let ignore = false;
    universityService.getById(id).then(({ data }) => {
      if (!ignore) setResult({ id, attempt, university: data });
    }).catch((error) => {
      if (!ignore) setResult({ id, attempt, error });
    });
    return () => { ignore = true; };
  }, [id, isDatabaseId, attempt]);

  const current = result?.id === id && result.attempt === attempt ? result : null;
  const university = current?.university;
  if (!university) {
    if (isDatabaseId && !current) return <p role="status" className="p-12 text-center">Loading university…</p>;
    const error = current?.error;
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 p-12 text-center">
        <h1 className="text-xl font-bold">{error && error.status !== 404 ? 'Could not load this university' : 'University not found'}</h1>
        {error && error.status !== 404 && <Button label="Try again" onClick={() => setAttempt((value) => value + 1)} />}
        <Button label="Back to universities" style="Secondary" onClick={() => navigateTo('universities')} />
      </div>
    );
  }
  return <UniversityDetails key={id} university={university} />;
}

function UniversityDetails({ university }) {
  const { navigateTo, isFavorite, toggleFavorite, openModal } = useApp();
  const [activeTab, setActiveTab] = useState('Overview');
  const saved = isFavorite('universities', university.id);

  const { website, admissionSteps: admissions } = university;
  const loadScholarships = useCallback(() => catalogService.list('scholarships', { universityId: university.id, status: 'active' }), [university.id]);
  const scholarshipList = useCatalog(loadScholarships, activeTab === 'Scholarships');
  const facilities = Array.isArray(university.facilities)
    ? university.facilities.filter((item) => typeof item === 'string') : [];
  const reference = university.referenceProfile;
  const guide = reference?.guide;
  const reportedClosed = reference?.campusStatus?.status === 'reported_closed';
  const networkPrograms = reference?.networkPrograms;
  const generalAdmission = reference?.generalAdmission;
  const admissionNotes = (reference?.notes || []).filter((note) =>
    /tuition|fees?|admission|entrance|intake|application|scholarship|entry|enrol/i.test(note));
  const historicalImage = Boolean(guide && university.image?.startsWith('/assets/universities/guide-2021-'));
  const departments = Array.isArray(university.departments) ? university.departments : [];
  const fee = (university.tuitionMin != null || university.tuitionMax != null)
    ? [university.tuitionMin, university.tuitionMax].filter((amount) => amount != null)
    : [];
  const formatFee = (amount) => new Intl.NumberFormat('en-US', { style: 'currency',
    currency: university.currency || 'USD', maximumFractionDigits: 2 }).format(Number(amount));
  const tuition = fee.length > 0
    ? `${formatFee(fee[0])}${fee.length > 1 && Number(fee[0]) !== Number(fee[1]) ? ` – ${formatFee(fee[1])}` : ''} / ${university.tuitionPeriod || 'year'}`
    : null;
  const tabs = [
    'Overview',
    'Programs',
    'Admissions',
    'Scholarships',
    'Campus life'
  ];

  return (
    <div className="flex flex-col w-full">
      {/* 1. Page Introduction / Breadcrumbs */}
      <section className="bg-[#eaf7ff] border-b border-[#e2ebf3] py-8 px-6 sm:px-12 lg:px-16">
        <div className="max-w-[1200px] mx-auto flex flex-col gap-2">
          <div className="flex items-center gap-2 text-[12px] font-bold text-[#00a3b3] tracking-wider uppercase">
            <button onClick={() => navigateTo('universities')} className="hover:underline">
              UNIVERSITIES
            </button>
            <span>/</span>
            <span>{university.location.toUpperCase()}</span>
          </div>

          <h1 className="text-[32px] sm:text-[44px] font-bold text-[#071b38] leading-tight">
            {university.name}
          </h1>

          <p className="text-[16px] text-[#071b38]/80 max-w-[840px]">
            {university.type} higher education institution in {university.location}.
          </p>
        </div>
      </section>

      {/* Main Container */}
      <div className="max-w-[1200px] mx-auto px-6 sm:px-12 py-8 flex flex-col gap-8 w-full">
        
        {reportedClosed && (
          <div role="status" className="rounded-16 border border-amber-200 bg-amber-50 px-5 py-4">
            <h2 className="text-base font-bold text-amber-950">Campus reported closed</h2>
            <p className="mt-1 text-sm leading-6 text-amber-950">{reference.campusStatus.text}</p>
          </div>
        )}
        {/* 2. Campus Panorama Image Banner */}
        {university.hasCampusImage && (
        <div className="relative h-[280px] sm:h-[340px] w-full rounded-20 overflow-hidden shadow-card border border-[#e2ebf3]">
          <img
            src={university.image}
            alt={university.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
          <div className="absolute bottom-4 left-6 text-white text-[13px] font-medium bg-black/40 backdrop-blur-sm px-3 py-1 rounded-8">
            {university.location}{historicalImage ? ' · MoEYS guide, 2021' : ''}
          </div>
        </div>

        )}

        {/* 3. University Identity & Actions */}
        <div className="flex flex-col md:flex-row items-start justify-between gap-6 pb-4 border-b border-[#e2ebf3]">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <BadgeInfo label={university.type} />
              {university.ranking && <BadgeTeal label={university.ranking} />}
              {university.established && <span className="text-[13px] text-[#637b97]">Est. {university.established}</span>}
            </div>
            <h2 className="text-[26px] sm:text-[30px] font-bold text-[#071b38]">
              {university.name}
            </h2>
            <p className="text-[14px] text-[#637b97]">
              {university.address}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto shrink-0">
            <Button
              label={saved ? "Saved to Favorites" : "Save university"}
              style={saved ? "Primary" : "Secondary"}
              className="w-full sm:w-auto px-6 py-3 text-[14px]"
              onClick={() => toggleFavorite('universities', university.id, university.name)}
            />
            {(website || university.sourceUrl) && (
            <a
              href={website || university.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-14 font-semibold text-[14px] bg-[#006cf9] text-white hover:bg-[#005ad4] transition-colors text-center"
            >
              <span>{website ? 'Visit Official Website ↗' : 'View directory source ↗'}</span>
            </a>
            )}
          </div>
        </div>

        {/* 4. Interactive Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto border-b border-[#e2ebf3] pb-1 no-scrollbar">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-2.5 rounded-12 text-[14px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === tab
                  ? 'bg-[#006cf9] text-white shadow-sm'
                  : 'text-[#637b97] hover:text-[#071b38] hover:bg-slate-100'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* 5. Tab Content: Overview with Sidebar Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          
          {/* Main Left Column */}
          <div className="lg:col-span-8 flex flex-col gap-10">

            {/* Overview / Introduction */}
            {activeTab === 'Overview' && (
              <>
                <section className="flex flex-col gap-3">
                  <h3 className="text-[22px] font-bold text-[#071b38]">
                    University overview
                  </h3>
                  <p className="text-[15px] leading-[26px] text-[#071b38]/85">
                    {university.overviewText}
                  </p>
                </section>

                {departments.length > 0 && (
                  <section className="flex flex-col gap-3">
                    <h3 className="text-[22px] font-bold text-[#071b38]">Faculties and departments</h3>
                    <StudyAreaList items={departments} />
                  </section>
                )}
                {networkPrograms?.items?.length > 0 && <NetworkStudyAreas programs={networkPrograms} />}
                {guide?.studyAreas?.length > 0 && (
                  <HistoricalStudyAreas guide={guide} />
                )}
                {reference?.notes?.length > 0 && (
                  <section className="flex flex-col gap-3">
                    <h3 className="text-[22px] font-bold text-[#071b38]">University notices and fees</h3>
                    {reference.notes.map(note => <p key={note} className="text-sm leading-6 text-[#637b97]">{note}</p>)}
                  </section>
                )}

                {/* Featured Programs Section */}
                {university.programs.length > 0 && <section className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[22px] font-bold text-[#071b38]">
                      Featured Academic Programs
                    </h3>
                    <button 
                      onClick={() => setActiveTab('Programs')}
                      className="text-[13px] font-semibold text-[#006cf9] hover:underline"
                    >
                      View all programs →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {university.programs.slice(0, 4).map((prog) => (
                      <div key={prog.id} className="bg-white rounded-16 p-5 border border-[#e2ebf3] shadow-card flex flex-col justify-between">
                        <div>
                          <BadgeTeal label={prog.degree} className="mb-2" />
                          <h4 className="text-[16px] font-bold text-[#071b38] mb-1">
                            {prog.name}
                          </h4>
                          <p className="text-[12.5px] text-[#006cf9] font-medium mb-2">
                            {[prog.faculty, prog.duration, prog.credits ? `${prog.credits} credits` : null].filter(Boolean).join(' · ')}
                          </p>
                          <p className="text-[13px] leading-[20px] text-[#637b97] line-clamp-2">
                            {prog.description}
                          </p>
                        </div>
                        <Button
                          label="Program Details"
                          style="Secondary"
                          className="mt-4 py-2 px-3 text-[13px] rounded-10"
                          onClick={() => openModal('major-detail', prog)}
                        />
                      </div>
                    ))}
                  </div>
                </section>}

                {/* Admission Steps Section */}
                <section className="flex flex-col gap-4">
                  <h3 className="text-[22px] font-bold text-[#071b38]">
                    Your application, one step at a time
                  </h3>
                  <div className="flex flex-col gap-3">
                    {admissions.length === 0 && <p className="text-sm text-[#637b97]">No verified admission requirements are listed.</p>}
                    {admissions.map((step) => (
                      <div key={step.step} className="bg-[#f8fbfe] border border-[#e2ebf3] rounded-14 p-4 flex items-start gap-4">
                        <span className="size-8 rounded-full bg-[#006cf9] text-white flex items-center justify-center font-bold text-[13px] shrink-0 mt-0.5">
                          {step.step}
                        </span>
                        <div>
                          <h5 className="text-[15px] font-semibold text-[#071b38]">
                            {step.title}
                          </h5>
                          <p className="text-[13px] text-[#637b97] mt-0.5">
                            {step.detail}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}

            {/* Programs Tab */}
            {activeTab === 'Programs' && (
              <div className="flex flex-col gap-4">
                <h3 className="text-[22px] font-bold text-[#071b38]">
                  Academic programs
                </h3>
                {departments.length > 0 && <StudyAreaList items={departments} />}
                {!university.programs.length && <p className="text-sm text-[#637b97]">{reportedClosed ? 'Current program intake is unconfirmed due to the reported closure.' : 'No current campus-specific bachelor programs have been independently verified yet.'}</p>}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {university.programs.map((prog) => (
                    <div key={prog.id} className="bg-white rounded-16 p-5 border border-[#e2ebf3] shadow-card flex flex-col justify-between">
                      <div>
                        <BadgeTeal label={prog.degree} className="mb-2" />
                        <h4 className="text-[16px] font-bold text-[#071b38] mb-1">{prog.name}</h4>
                        <p className="text-[12.5px] text-[#006cf9] font-medium mb-2">{[prog.faculty, prog.duration].filter(Boolean).join(' · ')}</p>
                        <p className="text-[13px] text-[#637b97]">{prog.description}</p>
                      </div>
                      <Button
                        label="View Details"
                        style="Secondary"
                        className="mt-4 py-2 px-3 text-[13px]"
                        onClick={() => openModal('major-detail', prog)}
                      />
                    </div>
                  ))}
                </div>
                {networkPrograms?.items?.length > 0 && <NetworkStudyAreas programs={networkPrograms} />}
                {guide?.studyAreas?.length > 0 && <HistoricalStudyAreas guide={guide} />}
              </div>
            )}

            {/* Admissions Tab */}
            {activeTab === 'Admissions' && (
              <div className="flex flex-col gap-6">
                <h3 className="text-[22px] font-bold text-[#071b38]">Admissions Guide & Requirements</h3>
                <section className="rounded-16 border border-[#e2ebf3] bg-white p-5">
                  <h4 className="mb-2 font-bold text-[#071b38]">Published undergraduate tuition</h4>
                  {tuition ? <p className="text-xl font-bold text-[#006cf9]">{tuition}</p>
                    : <p className="text-sm text-[#637b97]">{reportedClosed ? 'Current tuition is unconfirmed due to the reported closure.' : 'A current institution-wide fee has not been verified. Ask the admissions office for the exact program fees.'}</p>}
                </section>
                <div className="bg-[#f8fbfe] rounded-16 p-6 border border-[#e2ebf3] flex flex-col gap-4">
                  {admissions.length === 0 && (
                    <p className="text-sm text-[#637b97]">{reportedClosed ? 'Current admission is unconfirmed due to the reported closure.' : 'Institution-specific admission criteria have not been verified.'}</p>
                  )}
                  {!admissions.length && !reportedClosed && generalAdmission && (
                    <div className="rounded-12 bg-white border border-[#e2ebf3] p-4">
                      <h4 className="mb-1 text-sm font-bold text-[#071b38]">General Cambodia entry guidance</h4>
                      <p className="text-sm leading-6 text-[#637b97]">{generalAdmission.text}</p>
                      <a href={generalAdmission.url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm font-semibold text-[#006cf9]">{generalAdmission.title} ↗</a>
                    </div>
                  )}
                  <div className="flex flex-col gap-3 pt-2">
                    {admissions.map(s => (
                      <div key={s.step} className="flex gap-3">
                        <span className="font-bold text-[#006cf9]">{s.step}.</span>
                        <div>
                          <strong className="text-[14px] text-[#071b38] block">{s.title}</strong>
                          <span className="text-[13px] text-[#637b97]">{s.detail}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                {admissionNotes.length > 0 && (
                  <section className="flex flex-col gap-3">
                    <h4 className="text-[18px] font-bold text-[#071b38]">Program fees and admission details</h4>
                    {admissionNotes.map(note => <p key={note} className="text-sm leading-6 text-[#637b97]">{note}</p>)}
                  </section>
                )}
              </div>
            )}

            {/* Scholarships Tab */}
            {activeTab === 'Scholarships' && (
              <div className="flex flex-col gap-4">
                <h3 className="text-[22px] font-bold text-[#071b38]">Scholarships & Financial Aid</h3>
                <div className="grid grid-cols-1 gap-3">
                  <CatalogStatus {...scholarshipList} empty={!scholarshipList.items.length} label="scholarships" />
                  {scholarshipList.items.map(scholarship => <CardScholarship key={scholarship.id} scholarship={scholarship} />)}
                </div>
              </div>
            )}

            {/* Campus Life Tab */}
            {activeTab === 'Campus life' && (
              <div className="flex flex-col gap-4">
                <h3 className="text-[22px] font-bold text-[#071b38]">Student Life & Facilities</h3>
                {facilities.length === 0 && <p className="text-sm text-[#637b97]">No verified facilities are listed.</p>}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                  {facilities.map(f => (
                    <div key={f} className="bg-[#f8fbfe] border border-[#e2ebf3] rounded-12 p-3 text-[13px] font-semibold text-[#071b38] flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#006cf9]" />
                      {f}
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>

          {/* Right Sidebar: Plan your next step */}
          <div className="lg:col-span-4 bg-white rounded-20 p-6 border border-[#e2ebf3] shadow-card flex flex-col gap-5 sticky top-24">
            <h4 className="text-[18px] font-bold text-[#071b38] pb-3 border-b border-slate-100">
              Plan your next step
            </h4>

            <div>
              <span className="text-[12px] font-bold text-[#637b97] uppercase tracking-wider block">Location</span>
              <p className="text-[14px] font-semibold text-[#071b38] mt-0.5">{university.location}</p>
            </div>

            <div>
              <span className="text-[12px] font-bold text-[#637b97] uppercase tracking-wider block">Study options</span>
              <p className="text-[14px] font-semibold text-[#071b38] mt-0.5">{university.programs.length ? `${university.programs.length} listed programs` : guide?.studyAreas?.length ? `${guide.studyAreas.length} study areas in 2021 guide` : 'No verified programs listed'}</p>
            </div>

            <div>
              <span className="text-[12px] font-bold text-[#637b97] uppercase tracking-wider block">Admissions</span>
              <p className="text-[14px] font-semibold text-[#071b38] mt-0.5">Confirm with university intake</p>
            </div>

            <div>
              <span className="text-[12px] font-bold text-[#637b97] uppercase tracking-wider block">Funding & Grants</span>
              <p className="text-[14px] font-semibold text-[#071b38] mt-0.5">Explore available support</p>
            </div>

            {tuition && (
              <div>
                <span className="block text-xs font-bold uppercase tracking-wide text-[#637b97]">Published tuition</span>
                <p className="text-sm font-semibold text-[#071b38]">{tuition}</p>
              </div>
            )}
            {(university.email || university.phone) && (
              <div>
                <span className="block text-xs font-bold uppercase tracking-wide text-[#637b97]">Contact</span>
                {university.email && <p className="break-words text-sm text-[#071b38]">{university.email}</p>}
                {university.phone && <p className="text-sm text-[#071b38]">{university.phone}</p>}
              </div>
            )}
            {university.sourceUrl && (
              <a href={university.sourceUrl} target="_blank" rel="noreferrer" className="text-sm font-semibold text-[#006cf9] hover:underline">
                View information source ↗
              </a>
            )}

            {guide && (
              <div className="border-t border-slate-100 pt-4 flex flex-col gap-2">
                <span className="block text-xs font-bold uppercase tracking-wide text-[#637b97]">2021 guide contacts</span>
                <p className="text-xs text-[#637b97]">Historical directory information. Confirm validity before using. Printed page {guide.printedPage}.</p>
                {guide.websites?.map(value => <p key={value} className="break-words text-sm text-[#071b38]">{value}</p>)}
                {guide.emails?.map(value => <p key={value} className="break-words text-sm text-[#071b38]">{value}</p>)}
                {guide.phones?.map(value => <p key={value} className="break-words text-sm text-[#071b38]">{value}</p>)}
              </div>
            )}
            {reference?.officialSources?.length > 0 && (
              <div className="border-t border-slate-100 pt-4 flex flex-col gap-2">
                <span className="block text-xs font-bold uppercase tracking-wide text-[#637b97]">Official references</span>
                {reference.officialSources.map(source => (
                  <a key={source.url} href={source.url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-[#006cf9] hover:underline">{source.title} ↗</a>
                ))}
              </div>
            )}
            <Button
              label="Explore Scholarships  →"
              style="Primary"
              className="w-full py-3 text-[14px]"
              onClick={() => navigateTo('scholarships')}
            />

          </div>

        </div>

        {/* 6. AI Guidance Banner */}
        <BannerAiGuidance className="mt-6" />

      </div>
    </div>
  );
}

function StudyAreaList({ items }) {
  return <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
    {items.map(item => (
      <li key={item} className="rounded-12 bg-[#f8fbfe] border border-[#e2ebf3] p-3 text-sm text-[#071b38]">{item}</li>
    ))}
  </ul>;
}

function NetworkStudyAreas({ programs }) {
  return <section className="flex flex-col gap-3">
    <h3 className="text-[22px] font-bold text-[#071b38]">University-wide study options</h3>
    <p className="text-sm text-[#637b97]">{programs.scope}</p>
    <StudyAreaList items={programs.items} />
  </section>;
}

function HistoricalStudyAreas({ guide }) {
  return <section className="flex flex-col gap-3">
    <h3 className="text-[22px] font-bold text-[#071b38]">Selected study areas in the 2021 guide</h3>
    <p className="text-sm text-[#637b97]">Selected translated study fields from the MoEYS higher education guide, printed page {guide.printedPage}. Confirm current availability with the institution.</p>
    <StudyAreaList items={guide.studyAreas} />
  </section>;
}
