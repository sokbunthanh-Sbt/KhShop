import {
  LayoutDashboard,
  Package,
  Tags,
  Truck,
  Warehouse,
  ShoppingCart,
  Users,
  Image,
  UserCircle,
} from 'lucide-react';

export const staffNavGroups = [
  {
    label: 'Main',
    hideLabel: true,
    items: [
      { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard, end: true },
    ],
  },
  {
    label: 'Catalog',
    expandable: true,
    items: [
      { label: 'Products', path: '/admin/products', icon: Package },
      { label: 'Categories', path: '/admin/categories', icon: Tags },
      { label: 'Suppliers', path: '/admin/suppliers', icon: Truck },
    ],
  },
  {
    label: 'Inventory',
    expandable: true,
    items: [
      { label: 'Inventory', path: '/admin/inventory', icon: Warehouse },
    ],
  },
  {
    label: 'Sales',
    expandable: true,
    items: [
      { label: 'Orders', path: '/admin/orders', icon: ShoppingCart },
      { label: 'Customers', path: '/admin/customers', icon: Users },
    ],
  },
  {
    label: 'Store',
    expandable: true,
    items: [
      { label: 'Banners', path: '/admin/store/banners', icon: Image, end: true },
    ],
  },
  {
    label: 'System',
    expandable: true,
    items: [
      { label: 'Account', path: '/admin/account', icon: UserCircle, end: true },
    ],
  },
];
