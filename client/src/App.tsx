import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppRouter } from './router';
import { LocationProvider } from './hooks/useUserLocation';

// Initialise i18n (side-effect import)
import './i18n';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes fresh
      gcTime: 30 * 60 * 1000, // 30 minutes memory cache
      refetchOnWindowFocus: false,
      networkMode: 'offlineFirst',
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LocationProvider>
        <AppRouter />
      </LocationProvider>
    </QueryClientProvider>
  );
}

export default App;
