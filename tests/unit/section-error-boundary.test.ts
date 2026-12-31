import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createElement, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/components/ui/button', () => ({
  Button: ({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { children?: ReactNode }) =>
    createElement('button', props, children),
}));

import { SectionErrorBoundary } from '../../src/components/ui/SectionErrorBoundary';
import { LoadingSpinner, SectionSkeleton } from '../../src/components/ui/LoadingSpinner';

const root = resolve(process.cwd());
const appSource = readFileSync(resolve(root, 'src/App.tsx'), 'utf8');

describe('SectionErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('transitions to error state via getDerivedStateFromError', () => {
    expect(SectionErrorBoundary.getDerivedStateFromError()).toEqual({ hasError: true });
  });

  it('logs a single sanitized JSON payload in componentDidCatch', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const boundary = new SectionErrorBoundary({ children: createElement('div', null, 'ok') });
    const longMessage = 'SensitiveDetail '.repeat(20);
    const error = new TypeError(longMessage);

    boundary.componentDidCatch(error, { componentStack: '\n    at SecretComponent (src/secret.tsx:10:5)' });

    expect(errorSpy).toHaveBeenCalledTimes(1);
    const logged = errorSpy.mock.calls[0]?.[0];
    expect(typeof logged).toBe('string');

    const parsed = JSON.parse(logged as string) as Record<string, unknown>;
    expect(parsed).toEqual({
      level: 'error',
      event: 'section_error_boundary',
      errorName: 'TypeError',
      message: longMessage.slice(0, 160),
      hasComponentStack: true,
    });
    expect(logged).not.toContain('SecretComponent');
    expect(logged).not.toContain('src/secret.tsx');
  });

  it('reports hasComponentStack false when componentStack is absent', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const boundary = new SectionErrorBoundary({ children: null });

    boundary.componentDidCatch(new Error('Chunk failed'), { componentStack: '' });

    expect(errorSpy).toHaveBeenCalledTimes(1);
    const parsed = JSON.parse(errorSpy.mock.calls[0]?.[0] as string) as Record<string, unknown>;
    expect(parsed.hasComponentStack).toBe(false);
    expect(parsed.errorName).toBe('Error');
    expect(parsed.message).toBe('Chunk failed');
  });

  it('isolates fallback rendering and resets cleanly on retry', () => {
    const child = createElement('section', { id: 'healthy' }, 'Healthy section');
    const boundary = new SectionErrorBoundary({ children: child });

    expect(boundary.render()).toBe(child);

    boundary.state = { hasError: true };
    const fallbackHtml = renderToStaticMarkup(boundary.render() as React.ReactElement);
    expect(fallbackHtml).toContain('role="alert"');
    expect(fallbackHtml).toContain('This section could not load');
    expect(fallbackHtml).toContain('Reload section');

    const setStateSpy = vi.spyOn(boundary, 'setState').mockImplementation((update) => {
      const next = typeof update === 'function' ? update(boundary.state, boundary.props) : update;
      boundary.state = { ...boundary.state, ...next };
    });

    boundary.handleRetry();
    expect(setStateSpy).toHaveBeenCalledWith({ hasError: false });
    expect(boundary.state).toEqual({ hasError: false });
    expect(boundary.render()).toBe(child);
  });
});

describe('LoadingSpinner and SectionSkeleton', () => {
  it('keeps LoadingSpinner backwards-compatible and renders accessible SectionSkeleton', () => {
    const spinnerHtml = renderToStaticMarkup(createElement(LoadingSpinner));
    expect(spinnerHtml).toContain('role="status"');
    expect(spinnerHtml).toContain('Loading…');

    const skeletonHtml = renderToStaticMarkup(
      createElement(SectionSkeleton, {
        minHeightClass: 'min-h-[640px]',
        label: 'Loading test catalog',
        tone: 'dark',
      }),
    );
    expect(skeletonHtml).toContain('role="status"');
    expect(skeletonHtml).toContain('aria-live="polite"');
    expect(skeletonHtml).toContain('aria-label="Loading test catalog"');
    expect(skeletonHtml).toContain('min-h-[640px]');
    expect(skeletonHtml).toContain('animate-pulse');
    expect(skeletonHtml).toContain('bg-[#102A43]');
  });
});

describe('App lazy-section isolation and viewport height', () => {
  it('uses 100dvh fallback and lazy-loads heavy/conditional routes and modals', () => {
    expect(appSource).toContain('min-h-screen min-h-[100dvh]');
    expect(appSource).toMatch(/const HomeCollection = lazy\(/);
    expect(appSource).toMatch(/const ServiceAreasPage = lazy\(/);
    expect(appSource).toMatch(/const PreparationGuidePage = lazy\(/);
    expect(appSource).toMatch(/const FaqPage = lazy\(/);
    expect(appSource).toMatch(/const TestGuidePage = lazy\(/);
  });

  it('wraps each lazy main section in its own SectionErrorBoundary and Suspense', () => {
    for (const section of [
      'HomeCollection',
      'TestCatalog',
      'Team',
      'Contact',
      'Footer',
    ]) {
      const pattern = new RegExp(
        `<SectionErrorBoundary>\\s*<Suspense fallback=\\{<SectionSkeleton[\\s\\S]*?/>\\}>\\s*<${section}\\b`,
      );
      expect(appSource, `${section} should be isolated`).toMatch(pattern);
    }
  });
});
