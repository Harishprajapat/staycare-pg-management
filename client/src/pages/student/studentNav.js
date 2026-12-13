import { LayoutDashboard, PlusCircle, ClipboardList, User } from 'lucide-react';

export const studentNavItems = [
  { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/student/submit', label: 'Submit Complaint', icon: PlusCircle },
  { to: '/student/complaints', label: 'My Complaints', icon: ClipboardList },
  { to: '/student/profile', label: 'My Profile', icon: User },
];
