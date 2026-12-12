import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer__brand"><Logo size={26} /> <strong>Fitsy</strong> <span className="mono">EDUCATIONAL CLONE · 2026</span></div>
      <p>
        Inspired by <a href="https://instasize.com" rel="noopener" target="_blank">Instasize</a> (found on{' '}
        <a href="https://arrfounder.com/@hlopez_" rel="noopener" target="_blank">Arrfounder</a>). Not affiliated. Built by{' '}
        <a href="https://payaswini-portfolio-seven.vercel.app/" rel="noopener" target="_blank">Payaswini N</a> ·{' '}
        <a href="https://github.com/payaswini126/instasize-clone" rel="noopener" target="_blank">Source on GitHub</a>
      </p>
    </footer>
  );
}
