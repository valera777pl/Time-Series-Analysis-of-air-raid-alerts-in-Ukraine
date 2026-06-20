import './globals.css';

export const metadata = {
  title: 'Air Raid Alert Analytics | Аналітика повітряних тривог України',
  description: 'Інтерактивний дашборд аналізу повітряних тривог в Україні. Тренди, розподіл за часом, тривалість тривог по регіонах.',
  keywords: ['ukraine', 'air raid', 'alerts', 'analytics', 'dashboard', 'тривога', 'аналітика'],
  openGraph: {
    title: 'Air Raid Alert Analytics 🇺🇦',
    description: 'Аналітика повітряних тривог України — тренди, теплові карти, тривалість',
    type: 'website',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="uk">
      <head>
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🛡️</text></svg>" />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
