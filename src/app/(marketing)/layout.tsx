import { AuthModal } from '@/components/AuthModal';
import { AuthProvider } from '@/components/AuthProvider';
import { BlockTransitionProvider } from '@/components/BlockTransitionProvider';
import { HiqeoHeader } from '@/components/HiqeoHeader';

export default function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <AuthProvider>
      <BlockTransitionProvider>
        <HiqeoHeader />
        <div id="main-content">{children}</div>
        <AuthModal />
      </BlockTransitionProvider>
    </AuthProvider>
  );
}
