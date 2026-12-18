import './globals.css';

export const metadata = {
  title: 'ChartForge',
  description: 'Free charting platform',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
