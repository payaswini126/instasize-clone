import { NavLink, Link } from 'react-router-dom';
import { useMagnetic, useScrolled } from '../motion';
import { Logo } from './Logo';

export function Nav() {
  const scrolled = useScrolled();
  const cta = useMagnetic<HTMLAnchorElement>(0.2);
  return (
    <header className={`nav ${scrolled ? 'nav--small' : ''}`}>
      <Link to="/" className="nav__brand" aria-label="Fitsy home"><Logo /><span>Fitsy</span></Link>
      <nav aria-label="Main">
        <NavLink to="/studio" className="nav__link">Studio</NavLink>
        <NavLink to="/gallery" className="nav__link">Gallery</NavLink>
        <a href="/#formats" className="nav__link nav__link--wide">Formats</a>
      </nav>
      <Link ref={cta} to="/studio" className="btn btn--ink nav__cta">Resize a photo</Link>
    </header>
  );
}
