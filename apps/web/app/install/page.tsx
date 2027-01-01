import type { Metadata } from 'next';
import InstallPageClient from './InstallPageClient';

export const metadata: Metadata = {
  title: 'Install KejaLens App',
  description:
    'Install the KejaLens app on your Android, iPhone, or desktop for fast, offline-ready property browsing across Kenya.',
};

export default function InstallPage() {
  return <InstallPageClient />;
}
