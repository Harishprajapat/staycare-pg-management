import {
  LayoutDashboard,
  ClipboardCheck,
  Users,
  Building2,
  FileText,
} from 'lucide-react';

export const managementNavItems = [
  { to: '/management', label: 'Dashboard Overview', icon: LayoutDashboard, end: true },
  { to: '/management/complaints', label: 'Complaints', icon: ClipboardCheck },
  { to: '/management/students', label: 'Students', icon: Users },
  { to: '/management/properties', label: 'Properties & Rooms', icon: Building2 },
  { to: '/management/audit-reports', label: 'Audit Reports', icon: FileText },
];
