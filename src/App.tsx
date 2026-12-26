import { Suspense, lazy, useEffect, useState } from 'react'
import { LazyMotion, domAnimation } from 'framer-motion'
import { siteConfig } from './config/site'
import { Hero } from './components/Hero'
import { ClinicalTrustSection } from './components/ClinicalTrustSection'
import { Services } from './components/Services'
import { HomeCollection } from './components/HomeCollection'
import { CoverageCheckerModal } from './components/coverage/CoverageCheckerModal'
import { ReportDownloadModal } from './components/ui/ReportDownloadModal'
import { LoadingSpinner } from './components/ui/LoadingSpinner'
import { SectionErrorBoundary } from './components/ui/SectionErrorBoundary'
import { TestGuidePage } from './components/TestGuidePage'
import { approvedGuideManifest } from './data/approvedGuideManifest'
import { WhatsAppButton } from './components/ui/WhatsAppButton'
import { MobileBottomDock } from './components/layout/MobileBottomDock'
import { RequisitionProvider } from './components/requisition/RequisitionContext'
import { RequisitionDrawer } from './components/requisition/RequisitionDrawer'
import { Toaster } from './components/ui/sonner'

// Lazy load HEAVY / Interactive components only
// - TestCatalog: Has lots of list data (~9KB gzipped)
// - Team: Has images
// - Contact: Has Cal.com logic
// - Footer: At the very bottom
const TestCatalog = lazy(() => import('./components/TestCatalog').then(module => ({ default: module.TestCatalog })))
const Team = lazy(() => import('./components/Team').then(module => ({ default: module.Team })))
const PatientFaqSection = lazy(() => import('./components/PatientFaqSection').then(module => ({ default: module.PatientFaqSection })))
const Contact = lazy(() => import('./components/Contact').then(module => ({ default: module.Contact })))
const Footer = lazy(() => import('./components/Footer').then(module => ({ default: module.Footer })))

export default function App() {
  const [coverageModalOpen, setCoverageModalOpen] = useState(false)
  const [coverageInitialQuery, setCoverageInitialQuery] = useState('')
  const [reportModalOpen, setReportModalOpen] = useState(false)

  useEffect(() => {
    const handleOpenCoverage = (event: Event) => {
      const detail = (event as CustomEvent<{ query?: string }>).detail
      setCoverageInitialQuery(detail?.query ?? '')
      setCoverageModalOpen(true)
    }
    window.addEventListener('sawariya:open-coverage', handleOpenCoverage)
    return () => window.removeEventListener('sawariya:open-coverage', handleOpenCoverage)
  }, [])

  const pathname = window.location.pathname.replace(siteConfig.publicBasePath, '').replace(/^\/+/, '')
  const guideMatch = pathname.match(/^guide\/([^/]+?)(-hi)?\.html$/)
  const guide = guideMatch ? approvedGuideManifest.find((item) => item.slug === guideMatch[1]) : undefined
  if (guide) return <TestGuidePage guide={guide} language={guideMatch?.[2] ? 'hi' : 'en'} />

  return (
    <LazyMotion features={domAnimation} strict>
      <RequisitionProvider>
        <div className="min-h-screen bg-background text-foreground pb-0 sm:pb-0 w-full max-w-full relative">
          <a href="#main-content" className="skip-link">Skip to main content</a>
          <main id="main-content" tabIndex={-1} className="relative w-full max-w-full" role="main">
            {/* Critical Path: Load Hero Instantly */}
            <Hero />

            {/* 4-Pillar Central In-House Advantage Strip */}
            <ClinicalTrustSection />

            {/* Lightweight Content: Load with main bundle (Better for 3G) */}
            <Services />
            <HomeCollection />

            {/* Heavy Interactive Sections: Lazy Load */}
            <SectionErrorBoundary>
              <Suspense fallback={<LoadingSpinner />}>
                <TestCatalog />
                <Team />
                <PatientFaqSection />
                <Contact />
                <Footer onOpenReportModal={() => setReportModalOpen(true)} />
              </Suspense>
            </SectionErrorBoundary>
          </main>
          <WhatsAppButton />
          <MobileBottomDock
            isAnyModalOpen={coverageModalOpen || reportModalOpen}
            onOpenReportModal={() => setReportModalOpen(true)}
          />
          <RequisitionDrawer />
          <CoverageCheckerModal
            open={coverageModalOpen}
            onOpenChange={setCoverageModalOpen}
            initialQuery={coverageInitialQuery}
          />
          <ReportDownloadModal
            open={reportModalOpen}
            onOpenChange={setReportModalOpen}
          />
          <Toaster position="bottom-center" />
        </div>
      </RequisitionProvider>
    </LazyMotion>
  )
}
