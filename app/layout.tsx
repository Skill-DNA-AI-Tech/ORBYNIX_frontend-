import type { Metadata } from 'next';
import { AuthProvider } from '@/components/auth-client';
import './globals.css';

export const metadata: Metadata = { title: 'ORBYNIX · Live Operations', description: 'ORBYNIX AI Business Operating System · Powered by Skill DNA Tech AI.', icons: { icon: '/orbynix-app-icon.png', apple: '/orbynix-app-icon.png' } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body><AuthProvider>{children}</AuthProvider></body></html>; }
