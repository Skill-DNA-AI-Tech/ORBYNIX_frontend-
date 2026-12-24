import type { Metadata } from 'next';
import { DownloadClient } from '@/components/download-client';
import { Shell } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Download Android App · ORBYNIX',
  description:
    'Download the official ORBYNIX native Android APK directly. View version details, SHA-256 checksum, and install instructions.',
};

export default function DownloadPage() {
  return (
    <Shell title="Download App">
      <DownloadClient />
    </Shell>
  );
}
