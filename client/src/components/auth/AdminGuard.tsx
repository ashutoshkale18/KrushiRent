import { Navigate, Outlet } from 'react-router-dom';

/**
 * Wraps admin routes — redirects to /admin/login if no token present or role is not admin/super_admin.
 */
export function AdminGuard() {
  const token = localStorage.getItem('kr_access_token');
  const adminRaw = localStorage.getItem('kr_admin');

  if (!token || !adminRaw) {
    return <Navigate to="/admin/login" replace />;
  }

  let isAuthorized = false;
  try {
    const admin = JSON.parse(adminRaw);
    if (admin && ["admin", "super_admin"].includes(admin.role)) {
      isAuthorized = true;
    }
  } catch {
    isAuthorized = false;
  }
  if (!isAuthorized) {
    return <Navigate to="/admin/login" replace />;
  }

  return <Outlet />;
}
