import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Landing } from './pages/Landing';
import { StudioPage } from './pages/Studio';
import { GalleryPage } from './pages/Gallery';
import { NotFound } from './pages/NotFound';
import { Nav } from './components/Nav';
import { useLenis } from './motion';
import './base.css';
import './styles.css';

const TITLES: Record<string, string> = {
  '/': 'Fitsy: Resize Photos for Instagram & More (Instasize Clone)',
  '/studio': 'Resize studio · Fitsy',
  '/gallery': 'Your edits · Fitsy',
};
function ScrollManager() {
  useLenis();
  const { pathname, hash } = useLocation();
  useEffect(() => { if (!hash) window.scrollTo(0, 0); document.title = TITLES[pathname] ?? 'Page not found · Fitsy'; }, [pathname, hash]);
  return null;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ScrollManager />
      <a href="#main" className="skip">Skip to content</a>
      <Nav />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/studio" element={<StudioPage />} />
        <Route path="/gallery" element={<GalleryPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
