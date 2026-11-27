import { lazy, Suspense, useEffect } from 'react';
import { Footer, Nav } from './Chrome';
import { Home } from './Home';
import { Brand } from './parts';
import { useRoute, type Route } from './router';

// The studio (with its GIF and video encoders) and the docs load when first opened.
const People = lazy(() => import('../People').then((m) => ({ default: m.People })));
const Docs = lazy(() => import('./Docs').then((m) => ({ default: m.Docs })));

const TITLES: Record<Route, string> = {
  home: 'Amsal · Animated avatars for the web, React and React Native',
  studio: 'Studio · Amsal',
  docs: 'Docs · Amsal',
};

export function App() {
  const { route, section } = useRoute();

  useEffect(() => {
    document.title = TITLES[route];
    document.documentElement.dataset.route = route;
    if (!section) window.scrollTo(0, 0);
    // Only on a change of page: moving between sections scrolls on its own.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  if (route === 'studio') {
    return (
      <Suspense fallback={<div className="loading" role="status">Opening the studio…</div>}>
        <People brand={<Brand />} />
      </Suspense>
    );
  }

  return (
    <div className="site">
      <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); document.getElementById('main')?.scrollIntoView(); }}>
        Skip to content
      </a>
      <Nav route={route} />
      {route === 'docs' ? (
        <Suspense fallback={<div className="loading" role="status">Loading the docs…</div>}>
          <Docs section={section} />
        </Suspense>
      ) : (
        <Home section={section} />
      )}
      <Footer />
    </div>
  );
}
