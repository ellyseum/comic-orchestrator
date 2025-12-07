import { NavLink } from 'react-router-dom';
import { Home, BookOpen, Users, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { to: '/', icon: Home, label: 'Dashboard' },
  { to: '/issues', icon: BookOpen, label: 'Issues' },
  { to: '/issues/new', icon: Plus, label: 'New Issue' },
  { to: '/characters', icon: Users, label: 'Characters' },
];

export function Sidebar() {
  return (
    <aside className="w-64 border-r bg-muted/40 min-h-[calc(100vh-3.5rem)]">
      <nav className="flex flex-col gap-2 p-4">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )
            }
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
