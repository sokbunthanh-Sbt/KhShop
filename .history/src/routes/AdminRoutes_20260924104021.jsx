import { lazy, Suspense } from 'react';
import { Route, Routes, Navigate } from 'react-router-dom';
import AdminLayout from '../layouts/AdminLayout';
import AdminRoute from '../components/admin/route/AdminRoute';
import AdminOnlyRoute from '../components/admin/route/AdminOnlyRoute';
import LoginLoading from '../components/common/Loading';

const AdminLogin = lazy(() => import('../pages/admin/login/Login'));
const Dashboard = lazy(() => import('../pages/admin/Dashboard'));
const Products = lazy(() => import('../pages/admin/products/Products'));
const AddProduct = lazy(() => import('../pages/admin/products/AddProduct'));
const EditProduct = lazy(() => import('../pages/admin/products/EditProduct'));
const ProductDetail = lazy(() => import('../pages/admin/products/ProductDetail'));
const Categories = lazy(() => import('../pages/admin/categories/Categories'));
const CreateCategory = lazy(() => import('../pages/admin/categories/CreateCategory'));
const EditCategory = lazy(() => import('../pages/admin/categories/EditCategory'));
const Orders = lazy(() => import('../pages/admin/orders/Orders'));
const OrderDetails = lazy(() => import('../pages/admin/orders/OrderDetails'));
const Customers = lazy(() => import('../pages/admin/customers/Customers'));
const CustomerDetails = lazy(() => import('../pages/admin/customers/CustomerDetails'));
const Inventory = lazy(() => import('../pages/admin/inventory/Inventory'));
const LowStock = lazy(() => import('../pages/admin/inventory/LowStock'));
const SalesReport = lazy(() => import('../pages/admin/reports/SalesReport'));
const ProductReport = lazy(() => import('../pages/admin/reports/ProductReport'));
const CustomerReport = lazy(() => import('../pages/admin/reports/CustomerReport'));
const ProfitLossReport = lazy(() => import('../pages/admin/reports/ProfitLossReport'));
const Banners = lazy(() => import('../pages/admin/store/Banners'));
const CreateBanner = lazy(() => import('../pages/admin/store/CreateBanner'));
const EditBanner = lazy(() => import('../pages/admin/store/EditBanner'));
const Settings = lazy(() => import('../pages/admin/settings/Settings'));
const AdminUsers = lazy(() => import('../pages/admin/settings/AdminUsers'));
const CreateAdminUser = lazy(() => import('../pages/admin/settings/CreateAdminUser'));
const EditAdminUser = lazy(() => import('../pages/admin/settings/EditAdminUser'));
const AdminUserDetail = lazy(() => import('../pages/admin/settings/AdminUserDetail'));
const Suppliers = lazy(() => import('../pages/admin/suppliers/Suppliers'));
const SupplierDetail = lazy(() => import('../pages/admin/suppliers/SupplierDetail'));
const CreateSupplier = lazy(() => import('../pages/admin/suppliers/CreateSupplier'));
const EditSupplier = lazy(() => import('../pages/admin/suppliers/EditSupplier'));
const AdminAccount = lazy(() => import('../pages/admin/account/AdminAccount'));
const Notifications = lazy(() => import('../pages/admin/notifications/Notifications'));

const Load = ({ children }) => (
  <Suspense fallback={<LoginLoading />}>{children}</Suspense>
);

export const AdminRoutes = () => {
  return (
    <Routes>
      <Route path="/admin/login" element={<Load><AdminLogin /></Load>} />

      <Route
        path="/admin"
        element={
          <AdminRoute>
            <AdminLayout />
          </AdminRoute>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<Load><Dashboard /></Load>} />
        <Route path="notifications" element={<Load><Notifications /></Load>} />
        <Route path="products" element={<Load><Products /></Load>} />
        <Route path="products/create" element={<Load><AddProduct /></Load>} />
        <Route path="products/:id" element={<Load><ProductDetail /></Load>} />
        <Route path="products/:id/edit" element={<Load><EditProduct /></Load>} />
        <Route path="categories" element={<Load><Categories /></Load>} />
        <Route path="categories/create" element={<Load><CreateCategory /></Load>} />
        <Route path="categories/:id/edit" element={<Load><EditCategory /></Load>} />
        <Route path="orders" element={<Load><Orders /></Load>} />
        <Route path="orders/:id" element={<Load><OrderDetails /></Load>} />
        <Route path="customers" element={<Load><Customers /></Load>} />
        <Route path="customers/:id" element={<Load><CustomerDetails /></Load>} />
        <Route path="inventory" element={<Load><Inventory /></Load>} />
        <Route path="inventory/low-stock" element={<Load><LowStock /></Load>} />
        <Route path="reports" element={<AdminOnlyRoute><Navigate to="/admin/reports/sales" replace /></AdminOnlyRoute>} />
        <Route path="reports/sales" element={<AdminOnlyRoute><Load><SalesReport /></Load></AdminOnlyRoute>} />
        <Route path="reports/products" element={<AdminOnlyRoute><Load><ProductReport /></Load></AdminOnlyRoute>} />
        <Route path="reports/customers" element={<AdminOnlyRoute><Load><CustomerReport /></Load></AdminOnlyRoute>} />
        <Route path="reports/profit-loss" element={<AdminOnlyRoute><Load><ProfitLossReport /></Load></AdminOnlyRoute>} />
        <Route path="store" element={<Navigate to="/admin/store/banners" replace />} />
        <Route path="store/banners" element={<Load><Banners /></Load>} />
        <Route path="store/banners/create" element={<Load><CreateBanner /></Load>} />
        <Route path="store/banners/:id/edit" element={<Load><EditBanner /></Load>} />
        <Route path="settings" element={<AdminOnlyRoute><Load><Settings /></Load></AdminOnlyRoute>} />
        <Route path="settings/admin-users" element={<AdminOnlyRoute><Load><AdminUsers /></Load></AdminOnlyRoute>} />
        <Route path="settings/admin-users/create" element={<AdminOnlyRoute><Load><CreateAdminUser /></Load></AdminOnlyRoute>} />
        <Route path="settings/admin-users/:id" element={<AdminOnlyRoute><Load><AdminUserDetail /></Load></AdminOnlyRoute>} />
        <Route path="settings/admin-users/:id/edit" element={<AdminOnlyRoute><Load><EditAdminUser /></Load></AdminOnlyRoute>} />
        <Route path="suppliers" element={<Load><Suppliers /></Load>} />
        <Route path="suppliers/create" element={<Load><CreateSupplier /></Load>} />
        <Route path="suppliers/:id" element={<Load><SupplierDetail /></Load>} />
        <Route path="suppliers/:id/edit" element={<Load><EditSupplier /></Load>} />
        <Route path="account" element={<Load><AdminAccount /></Load>} />
      </Route>
    </Routes>
  );
};

export default AdminRoutes;
