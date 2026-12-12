import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = { title: 'ORBYNIX · Business Operating System', description: 'A calm, intelligent workspace for modern teams.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
