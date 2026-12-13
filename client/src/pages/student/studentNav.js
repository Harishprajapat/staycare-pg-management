import { Home, ClipboardList, User } from 'lucide-react';

export const studentNavItems = [
  { to: '/student', label: 'Home', icon: Home, end: true },
  { to: '/student/complaints', label: 'My Complaints', icon: ClipboardList },
  { to: '/student/profile', label: 'My Profile', icon: User },
];
