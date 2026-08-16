"use client";

export default function Footer() {
  return (
    <footer className="sitefooter">
      <span>© 2026 SM WARISUL A. RAFIN</span>
      <nav className="sitefooter__links" aria-label="Links">
        <a href="mailto:contact@warisul.com">Email</a>
        <a href="https://github.com/wari-sul" target="_blank" rel="noreferrer">
          GitHub
        </a>
        <a href="https://www.linkedin.com/in/warisul-rafin" target="_blank" rel="noreferrer">
          LinkedIn
        </a>
        <a href="https://blog.warisul.com" target="_blank" rel="noreferrer">
          Blog
        </a>
        <a href="https://status.athr.app/" target="_blank" rel="noreferrer">
          Service Status
        </a>
      </nav>
    </footer>
  );
}
