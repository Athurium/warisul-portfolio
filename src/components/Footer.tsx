"use client";

export default function Footer() {
  return (
    <footer className="sitefooter">
      <span>© 2026 SM Warisul A. Rafin</span>
      <nav className="sitefooter__links" aria-label="Links">
        <a href="mailto:contact@warisul.com">Email</a>
        <a href="https://status.athr.app/" target="_blank" rel="noopener">
          Service Status<span aria-hidden="true"> ↗</span>
        </a>
      </nav>
    </footer>
  );
}
