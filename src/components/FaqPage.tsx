import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  HelpCircle,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { siteConfig, telHref, whatsappHref } from '@/config/site';
import {
  FAQ_CATEGORIES,
  PATIENT_FAQS,
  type FaqCategoryId,
} from '@/data/patientFaq';
import { CENTRAL_LAB_HUB } from '@/data/serviceCoverage';

export function FaqPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<FaqCategoryId | 'all'>('all');
  const [openIds, setOpenIds] = useState<string[]>([PATIENT_FAQS[0].id]);

  const filteredFaqs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return PATIENT_FAQS.filter((item) => {
      const categoryMatches = selectedCategory === 'all' || item.category === selectedCategory;
      if (!categoryMatches) return false;
      if (!query) return true;
      return (
        item.question.toLowerCase().includes(query) ||
        item.answer.toLowerCase().includes(query) ||
        item.keywords.some((kw) => kw.toLowerCase().includes(query))
      );
    });
  }, [searchQuery, selectedCategory]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const allExpanded =
    filteredFaqs.length > 0 && filteredFaqs.every((item) => openIds.includes(item.id));

  const toggleAllVisible = () => {
    if (allExpanded) {
      setOpenIds([]);
    } else {
      setOpenIds(filteredFaqs.map((item) => item.id));
    }
  };

  const whatsappQuestionUrl = whatsappHref(
    'Hello Sawariya Diagnostic Lab, I have a question about a test, fasting instructions, or home sample collection.',
  );

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-slate-900 flex flex-col">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <a
              href="./"
              className="inline-flex items-center gap-2 min-h-11 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/80 text-xs sm:text-sm font-bold text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-[#1D5B9B] shrink-0" aria-hidden="true" />
              <span>Lab Home</span>
            </a>
            <nav aria-label="Secondary pages" className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-600">
              <a href="./#tests" className="min-h-11 inline-flex items-center px-2.5 hover:text-[#1D5B9B] transition-colors">
                Tests &amp; Prices
              </a>
              <a href="./preparation-guide.html" className="min-h-11 inline-flex items-center px-2.5 hover:text-[#1D5B9B] transition-colors">
                Preparation Guide
              </a>
              <a href="./service-areas.html" className="min-h-11 inline-flex items-center px-2.5 hover:text-[#1D5B9B] transition-colors">
                185+ Service Areas
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={telHref(siteConfig.contact.phone)}
              className="inline-flex items-center gap-1.5 min-h-11 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-[#1D5B9B] hover:bg-blue-50/60 tabular-nums transition-colors"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{siteConfig.contact.phone}</span>
              <span className="sm:hidden">Call Lab</span>
            </a>
            <a
              href="./#home-collection"
              className="inline-flex items-center gap-1.5 min-h-11 px-4 py-2 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors"
            >
              <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Book Home Visit</span>
            </a>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 sm:space-y-10">
        {/* Hero & Search Controls */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-[0_8px_30px_rgb(15,23,42,0.05)] space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border-0 bg-blue-50 px-3 py-1 text-xs font-bold text-[#1D5B9B]">
            <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Patient Help Center • Charkhi Dadri &amp; Corridors</span>
          </div>

          <div className="space-y-2 max-w-3xl">
            <h1 className="text-[clamp(1.65rem,1.2rem+2vw,2.5rem)] font-black text-slate-900 tracking-[-0.025em] leading-[1.08]">
              Patient Questions &amp; Diagnostic Lab FAQs
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-[1.6]">
              Clear answers on doorstep sample collection timings, fasting and medication safety, panel bundle savings, OTP online reports, and patient data rights at {siteConfig.name}.
            </p>
          </div>

          {/* Search Bar */}
          <div className="relative max-w-xl">
            <div className="flex items-center rounded-xl border border-slate-300/90 bg-slate-50/50 px-3 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-600/20 focus-within:border-blue-600 transition-colors">
              <Search className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
              <label htmlFor="faq-search-input" className="sr-only">
                Search patient questions
              </label>
              <input
                id="faq-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search fasting, OTP reports, Loharu, CBC..."
                className="w-full min-h-11 bg-transparent px-2.5 text-sm text-slate-900 placeholder:text-slate-600 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear FAQ search"
                  className="min-h-11 min-w-11 -mr-2 inline-flex items-center justify-center rounded-lg text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Category Filter Chips + Expand/Collapse Control */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="FAQ categories">
              <button
                type="button"
                aria-pressed={selectedCategory === 'all'}
                onClick={() => setSelectedCategory('all')}
                className={`min-h-11 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                  selectedCategory === 'all'
                    ? 'bg-[#1D5B9B] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                }`}
              >
                All Topics ({PATIENT_FAQS.length})
              </button>
              {FAQ_CATEGORIES.map((category) => {
                const active = selectedCategory === category.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedCategory(category.id)}
                    className={`min-h-11 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#1D5B9B] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                    }`}
                  >
                    {category.label}
                  </button>
                );
              })}
            </div>

            {filteredFaqs.length > 0 && (
              <button
                type="button"
                onClick={toggleAllVisible}
                className="min-h-11 px-3 py-2 text-xs font-bold text-[#1D5B9B] hover:underline cursor-pointer"
              >
                {allExpanded ? 'Collapse all' : 'Expand all'}
              </button>
            )}
          </div>
        </section>

        {/* FAQ List */}
        <section aria-labelledby="faq-list-heading" className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 id="faq-list-heading" className="text-sm font-bold text-slate-700 tabular-nums">
              Showing {filteredFaqs.length} {filteredFaqs.length === 1 ? 'question' : 'questions'}
            </h2>
          </div>

          {filteredFaqs.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center space-y-3">
              <p className="text-sm font-bold text-slate-900">
                No matching questions found for &ldquo;{searchQuery}&rdquo;.
              </p>
              <p className="text-xs sm:text-sm text-slate-600">
                Clear the filter or message our lab reception desk directly for immediate clarification.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="min-h-11 px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-[#1D5B9B] cursor-pointer"
              >
                Reset search &amp; filters
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFaqs.map((item) => {
                const isOpen = openIds.includes(item.id);
                const panelId = `faq-panel-${item.id}`;
                const buttonId = `faq-button-${item.id}`;
                const categoryMeta = FAQ_CATEGORIES.find((cat) => cat.id === item.category);
                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_20px_rgb(15,23,42,0.04)] overflow-hidden transition-colors hover:border-[#1D5B9B]/40"
                  >
                    <h3>
                      <button
                        id={buttonId}
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => toggleItem(item.id)}
                        className="w-full min-h-12 px-4 sm:px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer text-slate-900 font-bold text-sm sm:text-[15px] leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                      >
                        <div className="space-y-1 min-w-0">
                          {categoryMeta && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full border-0 bg-slate-100 text-[11px] font-bold text-slate-700">
                              {categoryMeta.label}
                            </span>
                          )}
                          <span className="block">{item.question}</span>
                        </div>
                        <ChevronDown
                          className={`w-4 h-4 text-[#1D5B9B] shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                    </h3>
                    {isOpen && (
                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        className="px-4 sm:px-6 pb-5 pt-3.5 text-xs sm:text-sm text-slate-600 leading-[1.6] border-t border-slate-100 bg-slate-50/50 space-y-2.5 tabular-nums"
                      >
                        <p>{item.answer}</p>
                        {item.relatedLink && (
                          <a
                            href={item.relatedLink.href}
                            className="inline-flex items-center min-h-11 text-xs sm:text-sm font-bold text-[#1D5B9B] hover:underline"
                          >
                            {item.relatedLink.label}
                          </a>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Patient Guides Hub */}
        <section aria-labelledby="helpful-guides-heading" className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-7 shadow-[0_8px_30px_rgb(15,23,42,0.05)] space-y-4">
          <h2 id="helpful-guides-heading" className="text-base sm:text-lg font-black text-slate-900 tracking-[-0.02em]">
            Related Patient Guides &amp; Lab Directories
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs sm:text-sm">
            <a
              href="./preparation-guide.html"
              className="min-h-11 rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-blue-50 hover:border-blue-300 p-3.5 space-y-1 transition-colors block"
            >
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#1D5B9B] shrink-0" aria-hidden="true" />
                <span>Fasting &amp; Chai Guide</span>
              </div>
              <p className="text-xs text-slate-600">Water, chai, medicine rules &amp; evening OPD schedule.</p>
            </a>
            <a
              href="./service-areas.html"
              className="min-h-11 rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-blue-50 hover:border-blue-300 p-3.5 space-y-1 transition-colors block"
            >
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#1D5B9B] shrink-0" aria-hidden="true" />
                <span>185+ Service Areas</span>
              </div>
              <p className="text-xs text-slate-600">Search towns &amp; villages across 13 collection corridors.</p>
            </a>
            <a
              href="./#tests"
              className="min-h-11 rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-blue-50 hover:border-blue-300 p-3.5 space-y-1 transition-colors block"
            >
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#1D5B9B] shrink-0" aria-hidden="true" />
                <span>12 Panels &amp; 90 Tests</span>
              </div>
              <p className="text-xs text-slate-600">Transparent published rates &amp; single-prick panels.</p>
            </a>
            <a
              href="./panel-hemogram.html"
              className="min-h-11 rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-blue-50 hover:border-blue-300 p-3.5 space-y-1 transition-colors block"
            >
              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-[#1D5B9B] shrink-0" aria-hidden="true" />
                <span>Complete Hemogram</span>
              </div>
              <p className="text-xs text-slate-600">16 analytes (CBC + ESR) • ₹300 • Report in 4 hrs.</p>
            </a>
          </div>
        </section>

        {/* Booking & Support CTA */}
        <section className="rounded-2xl bg-[#0A1128] text-white p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-2xl">
            <h2 className="text-lg sm:text-xl font-black tracking-[-0.02em] leading-tight text-white">
              Still Have a Question Before Booking?
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-[1.6]">
              Book directly into our lab software for a doorstep sample visit ({CENTRAL_LAB_HUB.homeCollectionHours}), or message our reception desk on WhatsApp.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="./#home-collection"
              className="inline-flex items-center gap-2 min-h-11 px-5 py-2.5 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs sm:text-sm font-bold transition-colors"
            >
              <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Book Home Collection</span>
            </a>
            {whatsappQuestionUrl && (
              <a
                href={whatsappQuestionUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 min-h-11 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Ask on WhatsApp</span>
              </a>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 px-4 sm:px-6 lg:px-8 text-xs text-slate-600">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            {siteConfig.name} • {CENTRAL_LAB_HUB.address}
          </p>
          <div className="flex flex-wrap items-center gap-4 font-semibold">
            <a href="./" className="min-h-11 inline-flex items-center text-[#1D5B9B] hover:underline">
              Home
            </a>
            <a href="./preparation-guide.html" className="min-h-11 inline-flex items-center text-[#1D5B9B] hover:underline">
              Preparation Guide
            </a>
            <a href="./service-areas.html" className="min-h-11 inline-flex items-center text-[#1D5B9B] hover:underline">
              Service Areas
            </a>
            <a href={`mailto:${siteConfig.contact.email}`} className="min-h-11 inline-flex items-center text-slate-700 hover:underline">
              {siteConfig.contact.email}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default FaqPage;
