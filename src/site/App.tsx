import { lazy, Suspense, useEffect, type ComponentType } from 'react';
import { Footer, Nav } from './Chrome';
import { Home } from './Home';
import { Brand } from './parts';
import { useRoute, type Route } from './router';

/**
 * A page loaded when first opened. Loading can fail: after a deploy an open tab asks for files
 * that no longer exist, and a dev server that just re-bundled its dependencies refuses the old
 * ones. So a failure (or a load that hangs) reloads the page once to pick up the new files, and
 * if that fails too, says so with a button instead of waiting forever.
 */
function lazyPage<P extends object>(name: string, load: () => Promise<ComponentType<P>>) {
  return lazy(async () => {
    const key = `amsal:reloaded:${name}`;
    try {
      const page = await Promise.race([
        load(),
        new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error('timed out')), 20000)),
      ]);
      sessionStorage.removeItem(key);
      return { default: page };
    } catch {
      if (!sessionStorage.getItem(key)) {
        sessionStorage.setItem(key, '1');
        window.location.reload();
        return new Promise<never>(() => {});
      }
      sessionStorage.removeItem(key);
      return { default: LoadFailed as ComponentType<P> };
    }
  });
}

function LoadFailed() {
  return (
    <div className="loading" role="alert">
      <p>This page couldn’t load.</p>
      <button type="button" className="btn btn-lime" onClick={() => window.location.reload()}>Reload</button>
    </div>
  );
}

// The studio (with its GIF and video encoders) and the docs load when first opened.
const People = lazyPage('studio', () => import('../People').then((m) => m.People));
const Docs = lazyPage('docs', () => import('./Docs').then((m) => m.Docs));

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
