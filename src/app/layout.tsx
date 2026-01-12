import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Letter Glitch',
  description: 'A mesmerizing letter glitch visual effect',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-TW">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
