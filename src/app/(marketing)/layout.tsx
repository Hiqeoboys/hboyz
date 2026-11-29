import { AuthModal } from '@/components/AuthModal';
import { AuthProvider } from '@/components/AuthProvider';
import { BlockTransitionProvider } from '@/components/BlockTransitionProvider';
import { HiqeoHeader } from '@/components/HiqeoHeader';
import { TopographicPreloader } from '@/components/TopographicPreloader';

export default function MarketingLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <TopographicPreloaderWrapper>
      <AuthProvider>
        <BlockTransitionProvider>
          <HiqeoHeader />
          <div id="main-content">{children}</div>
          <AuthModal />
        </BlockTransitionProvider>
      </AuthProvider>
    </TopographicPreloaderWrapper>
  );
}

function TopographicPreloaderWrapper({ children }: { children: React.ReactNode }) {
  return (
    <>
      <TopographicPreloader />
      {children}
    </>
  );
}
