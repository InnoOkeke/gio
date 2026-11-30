import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';
import { applyA11y, readA11y } from './a11y/state';
import { Wordmark } from './components/GioMark';
import { ModePicker } from './components/ModePicker';
import { AppStatus } from './components/AppStatus';
import { BedtimeWatcher } from './components/BedtimeWatcher';
import { LangProvider } from './lang';
import { tr } from './lang-state';
import { ModeProvider, useMode } from './mode';
import { OutfitProvider } from './gio/outfit';
import NotFound from './pages/NotFound';
import Studio from './pages/Studio';
// Pages most visits never open load on demand.
const Certificate = lazy(() => import('./pages/Certificate'));
const Classrooms = lazy(() => import('./pages/Classrooms'));
const Mathland = lazy(() => import('./pages/Mathland'));
const Parents = lazy(() => import('./pages/Parents'));
const Privacy = lazy(() => import('./pages/Privacy'));
const Seasonal = lazy(() => import('./pages/Seasonal'));
const Stories = lazy(() => import('./pages/Stories'));
// Gio's Adventure (engine, art and levels) is its own file, so the studio opens without it.
const Adventure = lazy(() => import('./pages/Adventure'));
const AdventureLevel = lazy(() => import('./pages/AdventureLevel'));
const ArFloor = lazy(() => import('./pages/ArFloor'));
const PhotoChallenge = lazy(() => import('./pages/PhotoChallenge'));
const Explore = lazy(() => import('./pages/Explore'));
const Sketchbook = lazy(() => import('./pages/Sketchbook'));
/** A calm full-height placeholder while a page loads, so nothing jumps. */
function PageFallback() {
  return <div className="min-h-full" aria-busy="true" />;
}
import { WindowClassProvider } from './responsive/useWindowClass';

interface ErrorBoundaryState {
  error: Error | null;
}

/** Last line of defence: a friendly screen instead of a blank page if rendering ever fails. */
class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error): void {
    console.error('[GIO] render error', error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="min-h-full flex items-center justify-center p-6">
        <div className="panel max-w-md w-full p-8 text-center flex flex-col items-center gap-4">
          <Wordmark />
          <h1 className="text-[24px] font-black">{tr('error.boundary.title')}</h1>
          <p className="text-[16px] font-semibold text-ink-2">{tr('error.boundary.body')}</p>
          <button type="button" className="btn btn-primary btn-lg" onClick={() => window.location.reload()}>
            {tr('btn.tryAgain')}
          </button>
        </div>
      </div>
    );
  }
}

/** Every studio visit needs an age mode first; the picker appears until one is chosen. */
function StudioGate() {
  const { mode } = useMode();
  return mode ? <Studio /> : <ModePicker />;
}

/** The adventure needs an age mode too: the picker shows until one is chosen. */
function AdventureGate({ children }: { children: ReactNode }) {
  const { mode } = useMode();
  return mode ? <Suspense fallback={<PageFallback />}>{children}</Suspense> : <ModePicker />;
}
export default function App() {
  useEffect(() => {
    applyA11y(readA11y());
  }, []);
  return (
    <WindowClassProvider>
      <AppErrorBoundary>
        <LangProvider>
        <OutfitProvider>
        <ModeProvider>
          <Routes>
            <Route path="/" element={<StudioGate />} />
            <Route path="/p/:slug" element={<StudioGate />} />
            <Route path="/adventure" element={<AdventureGate><Adventure /></AdventureGate>} />
            <Route path="/adventure/:levelId" element={<AdventureGate><AdventureLevel /></AdventureGate>} />
            <Route path="/ar" element={<Suspense fallback={<PageFallback />}><ArFloor /></Suspense>} />
            <Route path="/explore" element={<Suspense fallback={<PageFallback />}><Explore /></Suspense>} />
            <Route path="/photo" element={<Suspense fallback={<PageFallback />}><PhotoChallenge /></Suspense>} />
            <Route path="/sketchbook" element={<Suspense fallback={<PageFallback />}><Sketchbook /></Suspense>} />
            <Route path="/certificate" element={<Suspense fallback={<PageFallback />}><Certificate /></Suspense>} />
            <Route path="/classrooms" element={<Suspense fallback={<PageFallback />}><Classrooms /></Suspense>} />
            <Route path="/mathland" element={<Suspense fallback={<PageFallback />}><Mathland /></Suspense>} />
            <Route path="/parents" element={<Suspense fallback={<PageFallback />}><Parents /></Suspense>} />
            <Route path="/privacy" element={<Suspense fallback={<PageFallback />}><Privacy /></Suspense>} />
            <Route path="/seasonal" element={<Suspense fallback={<PageFallback />}><Seasonal /></Suspense>} />
            <Route path="/stories" element={<Suspense fallback={<PageFallback />}><Stories /></Suspense>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <AppStatus />
          <BedtimeWatcher />
        </ModeProvider>
        </OutfitProvider>
        </LangProvider>
      </AppErrorBoundary>
    </WindowClassProvider>
  );
}
