import { Link } from 'react-router-dom';
import { useEffect } from 'react';

export function NotFound() {
  useEffect(() => {
    const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.appendChild(m);
    return () => m.remove();
  }, []);
  return (
    <main id="main" className="notfound">
      <p className="mono kicker">ERROR 404 · FRAME NOT FOUND</p>
      <h1 className="studio__title">This page got cropped out.</h1>
      <p><Link className="btn btn--orange" to="/">Back to Fitsy</Link> <Link className="btn btn--ghost" to="/studio">Open the studio</Link></p>
    </main>
  );
}
