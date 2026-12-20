import React, { Suspense, lazy } from 'react';
import { createBrowserRouter, RouterProvider, useRouteError } from 'react-router-dom';

// Layouts
import { PublicLayout } from '@/components/layout/PublicLayout';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { AdminGuard } from '@/components/auth/AdminGuard';
import { SuperAdminGuard } from '@/components/auth/SuperAdminGuard';
import { SupplierLayout } from '@/components/layout/SupplierLayout';
import { SupplierGuard } from '@/components/auth/SupplierGuard';
import { Skeleton } from '@/components/ui/Skeleton';

// Fast visual skeleton fallback while route chunks load
function RouteSuspenseWrapper({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="page-container py-10 px-4 space-y-6 animate-pulse">
          <Skeleton className="h-8 w-40 rounded-xl" />
          <Skeleton className="h-40 w-full rounded-3xl" />
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
            <Skeleton className="h-44 rounded-2xl" />
          </div>
        </div>
      }
    >
      {children}
    </Suspense>
  );
}

// Lazy-loaded Public Pages (splits code so farmers don't download admin bundles)
const HomePage = lazy(() => import('@/pages/public/HomePage').then((m) => ({ default: m.HomePage })));
const SearchPage = lazy(() => import('@/pages/public/SearchPage').then((m) => ({ default: m.SearchPage })));
const EquipmentDetailPage = lazy(() =>
  import('@/pages/public/EquipmentDetailPage').then((m) => ({ default: m.EquipmentDetailPage }))
);
const SupplierProfilePage = lazy(() =>
  import('@/pages/public/SupplierProfilePage').then((m) => ({ default: m.SupplierProfilePage }))
);
const RequestEquipmentPage = lazy(() =>
  import('@/pages/public/RequestEquipmentPage').then((m) => ({ default: m.RequestEquipmentPage }))
);
const FarmerTransactionsPage = lazy(() =>
  import('@/pages/public/FarmerTransactionsPage').then((m) => ({ default: m.FarmerTransactionsPage }))
);
const CategoryPage = lazy(() => import('@/pages/public/StubPages').then((m) => ({ default: m.CategoryPage })));
const FavoritesPage = lazy(() => import('@/pages/public/StubPages').then((m) => ({ default: m.FavoritesPage })));
const ProfilePage = lazy(() => import('@/pages/public/StubPages').then((m) => ({ default: m.ProfilePage })));
const AboutPage = lazy(() => import('@/pages/public/StubPages').then((m) => ({ default: m.AboutPage })));
const HowItWorksPage = lazy(() => import('@/pages/public/StubPages').then((m) => ({ default: m.HowItWorksPage })));
const NotFoundPage = lazy(() => import('@/pages/public/StubPages').then((m) => ({ default: m.NotFoundPage })));

// Lazy-loaded Supplier Pages
const SupplierLoginPage = lazy(() =>
  import('@/pages/supplier/SupplierLoginPage').then((m) => ({ default: m.SupplierLoginPage }))
);
const SupplierRegisterPage = lazy(() =>
  import('@/pages/supplier/SupplierRegisterPage').then((m) => ({ default: m.SupplierRegisterPage }))
);
const SupplierDashboardPage = lazy(() =>
  import('@/pages/supplier/SupplierDashboardPage').then((m) => ({ default: m.SupplierDashboardPage }))
);
const SupplierEquipmentPage = lazy(() =>
  import('@/pages/supplier/SupplierEquipmentPage').then((m) => ({ default: m.SupplierEquipmentPage }))
);
const SupplierEquipmentWizardPage = lazy(() =>
  import('@/pages/supplier/SupplierEquipmentWizardPage').then((m) => ({ default: m.SupplierEquipmentWizardPage }))
);
const SupplierRequestsPage = lazy(() =>
  import('@/pages/supplier/SupplierRequestsPage').then((m) => ({ default: m.SupplierRequestsPage }))
);
const SupplierTransactionsPage = lazy(() =>
  import('@/pages/supplier/SupplierTransactionsPage').then((m) => ({ default: m.SupplierTransactionsPage }))
);
const SupplierAvailabilityPage = lazy(() =>
  import('@/pages/supplier/SupplierAvailabilityPage').then((m) => ({ default: m.SupplierAvailabilityPage }))
);
const SupplierAnalyticsPage = lazy(() =>
  import('@/pages/supplier/SupplierAnalyticsPage').then((m) => ({ default: m.SupplierAnalyticsPage }))
);
const SupplierPortalProfilePage = lazy(() =>
  import('@/pages/supplier/SupplierProfilePage').then((m) => ({ default: m.SupplierProfilePage }))
);

// Lazy-loaded Admin Pages
const AdminLoginPage = lazy(() =>
  import('@/pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminSuppliersPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminSuppliersPage }))
);
const AdminEquipmentPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminEquipmentPage }))
);
const AdminCategoriesPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminCategoriesPage }))
);
const AdminLocationsPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminLocationsPage }))
);
const AdminImportPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminImportPage }))
);
const AdminRequestsPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminRequestsPage }))
);
const AdminAnalyticsPage = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminAnalyticsPage }))
);
const AdminTransactionsPage = lazy(() =>
  import('@/pages/admin/AdminTransactionsPage').then((m) => ({ default: m.AdminTransactionsPage }))
);
const AdminUsersPage = lazy(() =>
  import('@/pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);

function RouteErrorBoundary() {
  const error = useRouteError() as Error | undefined;
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="max-w-md w-full bg-white rounded-2xl border border-gray-200 p-6 text-center space-y-4 shadow-sm">
        <h1 className="text-lg font-bold text-gray-900">Something went wrong</h1>
        <p className="text-sm text-gray-600">
          {error?.message || 'An unexpected error occurred while loading this page.'}
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold hover:bg-brand-700"
          >
            Reload Page
          </button>
          <a
            href="/"
            className="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 text-xs font-bold hover:bg-gray-200"
          >
            Go Home
          </a>
        </div>
      </div>
    </div>
  );
}

const router = createBrowserRouter([
  // ---- Public routes (with header + footer) ----
  {
    element: <PublicLayout />,
    errorElement: <RouteErrorBoundary />,
    children: [
      {
        path: '/',
        element: (
          <RouteSuspenseWrapper>
            <HomePage />
          </RouteSuspenseWrapper>
        ),
      },
      {
        path: '/search',
        element: (
          <RouteSuspenseWrapper>
            <SearchPage />
          </RouteSuspenseWrapper>
        ),
      },
      {
        path: '/equipment/:id',
        element: (
          <RouteSuspenseWrapper>
            <EquipmentDetailPage />
          </RouteSuspenseWrapper>
        ),
      },
      {
        path: '/supplier/:id',
        element: (
          <RouteSuspenseWrapper>
            <SupplierProfilePage />
          </RouteSuspenseWrapper>
        ),
      },
      {
        path: '/categories/:category',
        element: (
          <RouteSuspenseWrapper>
            <CategoryPage />
          </RouteSuspenseWrapper>
        ),
      },
      {
        path: '/favorites',
        element: (
          <RouteSuspenseWrapper>
            <FavoritesPage />
          </RouteSuspenseWrapper>
        ),
      },
      {
        path: '/profile',
        element: (
          <RouteSuspenseWrapper>
            <ProfilePage />
          </RouteSuspenseWrapper>
        ),
      },
      {
        path: '/request-equipment',
        element: (
          <RouteSuspenseWrapper>
            <RequestEquipmentPage />
          </RouteSuspenseWrapper>
        ),
      },
      {
        path: '/my-transactions',
        element: (
          <RouteSuspenseWrapper>
            <FarmerTransactionsPage />
          </RouteSuspenseWrapper>
        ),
      },
      {
        // Legacy alias — redirects old bookmarks to the new transactions page
        path: '/my-rentals',
        element: (
          <RouteSuspenseWrapper>
            <FarmerTransactionsPage />
          </RouteSuspenseWrapper>
        ),
      },
      {
        path: '/about',
        element: (
          <RouteSuspenseWrapper>
            <AboutPage />
          </RouteSuspenseWrapper>
        ),
      },
      {
        path: '/how-it-works',
        element: (
          <RouteSuspenseWrapper>
            <HowItWorksPage />
          </RouteSuspenseWrapper>
        ),
      },
      {
        path: '*',
        element: (
          <RouteSuspenseWrapper>
            <NotFoundPage />
          </RouteSuspenseWrapper>
        ),
      },
    ],
  },

  // ---- Supplier Auth (standalone) ----
  {
    path: '/supplier/login',
    element: (
      <RouteSuspenseWrapper>
        <SupplierLoginPage />
      </RouteSuspenseWrapper>
    ),
  },
  {
    path: '/supplier/register',
    element: (
      <RouteSuspenseWrapper>
        <SupplierRegisterPage />
      </RouteSuspenseWrapper>
    ),
  },

  // ---- Supplier Protected Portal (with SupplierLayout) ----
  {
    element: <SupplierGuard />,
    children: [
      {
        element: <SupplierLayout />,
        children: [
          {
            path: '/supplier',
            element: (
              <RouteSuspenseWrapper>
                <SupplierDashboardPage />
              </RouteSuspenseWrapper>
            ),
          },
          {
            path: '/supplier/equipment',
            element: (
              <RouteSuspenseWrapper>
                <SupplierEquipmentPage />
              </RouteSuspenseWrapper>
            ),
          },
          {
            path: '/supplier/equipment/new',
            element: (
              <RouteSuspenseWrapper>
                <SupplierEquipmentWizardPage />
              </RouteSuspenseWrapper>
            ),
          },
          {
            path: '/supplier/equipment/:id/edit',
            element: (
              <RouteSuspenseWrapper>
                <SupplierEquipmentWizardPage />
              </RouteSuspenseWrapper>
            ),
          },
          {
            path: '/supplier/requests',
            element: (
              <RouteSuspenseWrapper>
                <SupplierRequestsPage />
              </RouteSuspenseWrapper>
            ),
          },
          {
            path: '/supplier/deals',
            element: (
              <RouteSuspenseWrapper>
                <SupplierRequestsPage />
              </RouteSuspenseWrapper>
            ),
          },
          {
            path: '/supplier/transactions',
            element: (
              <RouteSuspenseWrapper>
                <SupplierTransactionsPage />
              </RouteSuspenseWrapper>
            ),
          },
          {
            path: '/supplier/availability',
            element: (
              <RouteSuspenseWrapper>
                <SupplierAvailabilityPage />
              </RouteSuspenseWrapper>
            ),
          },
          {
            path: '/supplier/analytics',
            element: (
              <RouteSuspenseWrapper>
                <SupplierAnalyticsPage />
              </RouteSuspenseWrapper>
            ),
          },
          {
            path: '/supplier/profile',
            element: (
              <RouteSuspenseWrapper>
                <SupplierPortalProfilePage />
              </RouteSuspenseWrapper>
            ),
          },
        ],
      },
    ],
  },

  // ---- Admin login (standalone, no sidebar) ----
  {
    path: '/admin/login',
    element: (
      <RouteSuspenseWrapper>
        <AdminLoginPage />
      </RouteSuspenseWrapper>
    ),
  },

  // ---- Admin routes (protected, with sidebar) ----
  {
    element: <AdminGuard />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          {
            path: '/admin',
            element: (
              <RouteSuspenseWrapper>
                <AdminDashboardPage />
              </RouteSuspenseWrapper>
            ),
          },
          {
            path: '/admin/suppliers',
            element: (
              <RouteSuspenseWrapper>
                <AdminSuppliersPage />
              </RouteSuspenseWrapper>
            ),
          },
          {
            path: '/admin/equipment',
            element: (
              <RouteSuspenseWrapper>
                <AdminEquipmentPage />
              </RouteSuspenseWrapper>
            ),
          },
          {
            path: '/admin/categories',
            element: (
              <RouteSuspenseWrapper>
                <AdminCategoriesPage />
              </RouteSuspenseWrapper>
            ),
          },
          {
            path: '/admin/locations',
            element: (
              <RouteSuspenseWrapper>
                <AdminLocationsPage />
              </RouteSuspenseWrapper>
            ),
          },
          {
            path: '/admin/import',
            element: (
              <RouteSuspenseWrapper>
                <AdminImportPage />
              </RouteSuspenseWrapper>
            ),
          },
          {
            path: '/admin/requests',
            element: (
              <RouteSuspenseWrapper>
                <AdminRequestsPage />
              </RouteSuspenseWrapper>
            ),
          },
          {
            path: '/admin/analytics',
            element: (
              <RouteSuspenseWrapper>
                <AdminAnalyticsPage />
              </RouteSuspenseWrapper>
            ),
          },
          {
            path: '/admin/transactions',
            element: (
              <RouteSuspenseWrapper>
                <AdminTransactionsPage />
              </RouteSuspenseWrapper>
            ),
          },
          {
            element: <SuperAdminGuard />,
            children: [
              {
                path: '/admin/admins',
                element: (
                  <RouteSuspenseWrapper>
                    <AdminUsersPage />
                  </RouteSuspenseWrapper>
                ),
              },
            ],
          },
        ],
      },
    ],
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
