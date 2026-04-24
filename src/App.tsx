
import { Suspense, lazy } from 'react';
import { ThemeProvider } from '@/components/theme-provider';
import { UILanguageProvider } from '@/providers/ui-language-provider';
import LoadingSpinner from '@/components/LoadingSpinner';
import { Toaster } from '@/components/ui/sonner';

const Index = lazy(() => import('@/pages/Index'));

function App() {
  return (
    <UILanguageProvider>
      <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
        <Suspense fallback={<LoadingSpinner />}>
          <Index />
        </Suspense>
        <Toaster />
      </ThemeProvider>
    </UILanguageProvider>
  );
}

export default App;
