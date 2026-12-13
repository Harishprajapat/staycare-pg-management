import {
  LayoutDashboard,
  ClipboardList,
  Users,
  Building2,
  FileText,
} from 'lucide-react';

export const managementNavItems = [
  { to: '/management', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/management/complaints', label: 'Complaints', icon: ClipboardList },
  { to: '/management/students', label: 'Residents', icon: Users },
  { to: '/management/properties', label: 'Properties & Rooms', icon: Building2 },
  { to: '/management/audit-reports', label: 'Reports', icon: FileText },
];
