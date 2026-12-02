export default function NotFound() {
  return (
    <html lang="fr">
      <body style={{ fontFamily: 'system-ui, sans-serif', display: 'grid', placeItems: 'center', minHeight: '100vh', margin: 0, background: '#faf9fd', color: '#1d1736' }}>
        <div style={{ textAlign: 'center', padding: 24 }}>
          <h1 style={{ fontSize: 48, margin: 0 }}>404</h1>
          <p>Page introuvable · Page not found · الصفحة غير موجودة</p>
          <p><a href="/" style={{ color: '#4a2c9e' }}>AIDE-Tchad</a></p>
        </div>
      </body>
    </html>
  );
}
