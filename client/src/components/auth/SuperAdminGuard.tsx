import { Navigate, Outlet } from 'react-router-dom';

/**
 * Wraps Super-Admin exclusive routes.
 * Redirects to /admin/login if not authenticated, or to /admin dashboard if user lacks super_admin role.
 */
export function SuperAdminGuard() {
  const token = localStorage.getItem('kr_access_token');
  if (!token) {
    return <Navigate to="/admin/login" replace />;
  }

  const adminRaw = localStorage.getItem('kr_admin');
  let isSuperAdmin = false;
  try {
    const admin = adminRaw ? JSON.parse(adminRaw) : null;
    if (admin && admin.role === "super_admin") {
      isSuperAdmin = true;
    }
  } catch {
    isSuperAdmin = false;
  }
  if (!isSuperAdmin) {
    return <Navigate to="/admin" replace />;
  }

  return <Outlet />;
}
