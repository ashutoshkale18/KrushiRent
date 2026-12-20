import { Outlet } from 'react-router-dom';
import { PublicHeader } from './PublicHeader';
import { PublicFooter } from './PublicFooter';
import { LocationModal } from '@/components/ui/LocationModal';
import { Toaster } from 'react-hot-toast';

export function PublicLayout() {
  return (
    <div className="flex flex-col min-h-dvh">
      <PublicHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
      <LocationModal />
      <Toaster
        position="bottom-center"
        toastOptions={{
          className: 'text-sm font-medium',
          duration: 3000,
        }}
      />
    </div>
  );
}
