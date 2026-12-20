import { Navigate, Outlet } from 'react-router-dom';

/**
 * Wraps supplier portal routes — redirects to /supplier/login if no supplier token present.
 */
export function SupplierGuard() {
  const token = localStorage.getItem('kr_supplier_token');
  if (!token) {
    return <Navigate to="/supplier/login" replace />;
  }
  return <Outlet />;
}
