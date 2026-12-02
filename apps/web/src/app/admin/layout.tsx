import type { Metadata } from 'next';
import '../globals.css';

export const metadata: Metadata = { title: 'Administration · AIDE-Tchad', robots: { index: false, follow: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body style={{ fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif' }}>{children}</body>
    </html>
  );
}
