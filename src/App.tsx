import { Suspense, lazy, useEffect, useState } from 'react'
import { LazyMotion, domAnimation } from 'framer-motion'
import { siteConfig } from './config/site'
import { Hero } from './components/Hero'
import { ClinicalTrustSection } from './components/ClinicalTrustSection'
import { Services } from './components/Services'
import { ReportDownloadModal } from './components/ui/ReportDownloadModal'
import type { PolicyType } from './components/ui/LegalModal'
import { LoadingSpinner, SectionSkeleton } from './components/ui/LoadingSpinner'
import { SectionErrorBoundary } from './components/ui/SectionErrorBoundary'
import { approvedGuideManifest } from './data/approvedGuideManifest'
import { LOCATION_PAGES_BY_SLUG } from './data/locationPages'
import { PANEL_PAGES_BY_SLUG } from './data/panelPages'
import { WhatsAppButton } from './components/ui/WhatsAppButton'
import { MobileBottomDock } from './components/layout/MobileBottomDock'
import { RequisitionProvider } from './components/requisition/RequisitionContext'
import { RequisitionDrawer } from './components/requisition/RequisitionDrawer'
import { Toaster } from './components/ui/sonner'

// Lazy load heavy, below-the-fold, and conditional components
const HomeCollection = lazy(() => import('./components/HomeCollection').then(module => ({ default: module.HomeCollection })))
const TestCatalog = lazy(() => import('./components/TestCatalog').then(module => ({ default: module.TestCatalog })))
const Team = lazy(() => import('./components/Team').then(module => ({ default: module.Team })))
const Contact = lazy(() => import('./components/Contact').then(module => ({ default: module.Contact })))
const Footer = lazy(() => import('./components/Footer').then(module => ({ default: module.Footer })))
const LegalModal = lazy(() => import('./components/ui/LegalModal').then(module => ({ default: module.LegalModal })))
const TestGuidePage = lazy(() => import('./components/TestGuidePage').then(module => ({ default: module.TestGuidePage })))
const PreparationGuidePage = lazy(() => import('./components/PreparationGuidePage').then(module => ({ default: module.PreparationGuidePage })))
const FaqPage = lazy(() => import('./components/FaqPage').then(module => ({ default: module.FaqPage })))
const ServiceAreasPage = lazy(() => import('./components/ServiceAreasPage').then(module => ({ default: module.ServiceAreasPage })))
import { PatientHelpStrip } from './components/PatientHelpStrip'
const LocationLandingPage = lazy(() => import('./components/LocationLandingPage').then(module => ({ default: module.LocationLandingPage })))
const PanelLandingPage = lazy(() => import('./components/PanelLandingPage').then(module => ({ default: module.PanelLandingPage })))

export default function App() {
  const [reportModalOpen, setReportModalOpen] = useState(false)
  const [legalModalType, setLegalModalType] = useState<PolicyType>(null)

  useEffect(() => {
    const handleOpenLegal = (event: Event) => {
      const policyType = (event as CustomEvent<PolicyType>).detail
      if (policyType === 'privacy' || policyType === 'terms' || policyType === 'charter') {
        setLegalModalType(policyType)
      }
    }
    window.addEventListener('sawariya:open-legal', handleOpenLegal)
    return () => {
      window.removeEventListener('sawariya:open-legal', handleOpenLegal)
    }
  }, [])

  const pathname = window.location.pathname.replace(siteConfig.publicBasePath, '').replace(/^\/+/, '')
  const normalizedRoute = pathname.replace(/\/+$/, '').replace(/\.html$/i, '')
  const guideMatch = pathname.match(/^guide\/([^/]+?)(-hi)?(?:\.html)?\/?$/i)
  const guide = guideMatch ? approvedGuideManifest.find((item) => item.slug === guideMatch[1]) : undefined
  if (guide) {
    return (
      <SectionErrorBoundary>
        <Suspense fallback={<LoadingSpinner />}>
          <TestGuidePage guide={guide} language={guideMatch?.[2] ? 'hi' : 'en'} />
        </Suspense>
      </SectionErrorBoundary>
    )
  }

  if (normalizedRoute === 'preparation-guide') {
    return (
      <LazyMotion features={domAnimation} strict>
        <SectionErrorBoundary>
          <Suspense fallback={<LoadingSpinner />}>
            <PreparationGuidePage />
          </Suspense>
        </SectionErrorBoundary>
      </LazyMotion>
    )
  }

  if (normalizedRoute === 'faq') {
    return (
      <LazyMotion features={domAnimation} strict>
        <SectionErrorBoundary>
          <Suspense fallback={<LoadingSpinner />}>
            <FaqPage />
          </Suspense>
        </SectionErrorBoundary>
      </LazyMotion>
    )
  }

  if (normalizedRoute === 'service-areas') {
    return (
      <LazyMotion features={domAnimation} strict>
        <RequisitionProvider>
          <SectionErrorBoundary>
            <Suspense fallback={<LoadingSpinner />}>
              <ServiceAreasPage />
            </Suspense>
          </SectionErrorBoundary>
          <RequisitionDrawer />
        </RequisitionProvider>
      </LazyMotion>
    )
  }

  const locationSpec = LOCATION_PAGES_BY_SLUG.get(normalizedRoute)
  if (locationSpec) {
    return (
      <LazyMotion features={domAnimation} strict>
        <SectionErrorBoundary>
          <Suspense fallback={<LoadingSpinner />}>
            <LocationLandingPage spec={locationSpec} />
          </Suspense>
        </SectionErrorBoundary>
      </LazyMotion>
    )
  }

  const panelSpec = PANEL_PAGES_BY_SLUG.get(normalizedRoute)
  if (panelSpec) {
    return (
      <LazyMotion features={domAnimation} strict>
        <RequisitionProvider>
          <SectionErrorBoundary>
            <Suspense fallback={<LoadingSpinner />}>
              <PanelLandingPage spec={panelSpec} />
            </Suspense>
          </SectionErrorBoundary>
          <RequisitionDrawer />
          <Toaster position="bottom-center" />
        </RequisitionProvider>
      </LazyMotion>
    )
  }

  return (
    <LazyMotion features={domAnimation} strict>
      <RequisitionProvider>
        <div className="min-h-screen min-h-[100dvh] bg-background text-foreground pb-0 sm:pb-0 w-full max-w-full relative">
          <a href="#main-content" className="skip-link">Skip to main content</a>
          <main id="main-content" tabIndex={-1} className="relative w-full max-w-full" role="main">
            {/* Critical Path: Load Hero Instantly */}
            <Hero />

            {/* 4-Pillar Central In-House Advantage Strip */}
            <ClinicalTrustSection />

            {/* Lightweight Content: Load with main bundle (Better for 3G) */}
            <Services />

            {/* Below-the-fold & Heavy Interactive Sections: Isolated Lazy Load */}
            <SectionErrorBoundary>
              <Suspense fallback={<SectionSkeleton minHeightClass="min-h-[560px]" label="Loading home sample collection" />}>
                <HomeCollection />
              </Suspense>
            </SectionErrorBoundary>

            <SectionErrorBoundary>
              <Suspense fallback={<SectionSkeleton minHeightClass="min-h-[640px]" label="Loading test catalog" />}>
                <TestCatalog />
              </Suspense>
            </SectionErrorBoundary>

            <SectionErrorBoundary>
              <Suspense fallback={<SectionSkeleton minHeightClass="min-h-[260px]" label="Loading laboratory team" />}>
                <Team />
              </Suspense>
            </SectionErrorBoundary>

            <PatientHelpStrip />

            <SectionErrorBoundary>
              <Suspense fallback={<SectionSkeleton minHeightClass="min-h-[560px]" label="Loading contact and location" />}>
                <Contact />
              </Suspense>
            </SectionErrorBoundary>

            <SectionErrorBoundary>
              <Suspense fallback={<SectionSkeleton minHeightClass="min-h-[360px]" label="Loading footer" tone="dark" />}>
                <Footer onOpenReportModal={() => setReportModalOpen(true)} />
              </Suspense>
            </SectionErrorBoundary>
          </main>
          <WhatsAppButton />
          <MobileBottomDock
            isAnyModalOpen={reportModalOpen || Boolean(legalModalType)}
            onOpenReportModal={() => setReportModalOpen(true)}
          />
          <RequisitionDrawer />
          <ReportDownloadModal
            open={reportModalOpen}
            onOpenChange={setReportModalOpen}
          />
          {legalModalType && (
            <SectionErrorBoundary>
              <Suspense fallback={null}>
                <LegalModal
                  type={legalModalType}
                  onClose={() => setLegalModalType(null)}
                />
              </Suspense>
            </SectionErrorBoundary>
          )}
          <Toaster position="bottom-center" />
        </div>
      </RequisitionProvider>
    </LazyMotion>
  )
}
