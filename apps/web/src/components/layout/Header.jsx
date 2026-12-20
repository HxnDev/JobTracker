import {
  Briefcase,
  Download,
  LayoutDashboard,
  List,
  LogOut,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

function timeAgo(date) {
  if (!date) return null;
  const secs = Math.round((Date.now() - date.getTime()) / 1000);
  if (secs < 60) return 'just now';
  const mins = Math.round(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  return `${hrs}h ago`;
}

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'applications', label: 'Applications', icon: List },
];

function NavTabs({ view, onViewChange }) {
  return (
    <nav className="flex items-center gap-1 rounded-xl border border-border/70 bg-secondary/30 p-1">
      {TABS.map((tab) => {
        const active = view === tab.id;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            onClick={() => onViewChange(tab.id)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
              active
                ? 'bg-primary/15 text-foreground shadow-inner ring-1 ring-primary/25'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

export function Header({
  sheet,
  canAdd,
  view,
  onViewChange,
  onAdd,
  onRefresh,
  onExport,
  exportDisabled,
  onSignOut,
  loading,
  lastSync,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="container flex h-20 max-w-[1560px] items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/30">
            <Briefcase className="h-5 w-5 text-primary" />
          </div>
          <div className="leading-tight">
            <h1 className="text-sm font-semibold tracking-tight sm:text-base">
              Job Tracker
            </h1>
            <p className="hidden text-xs text-muted-foreground sm:block">
              {sheet}{lastSync ? ` · synced ${timeAgo(lastSync)}` : ''}
            </p>
          </div>
        </div>

        <NavTabs view={view} onViewChange={onViewChange} />

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onExport}
            disabled={exportDisabled}
            aria-label="Export applications"
          >
            <Download className="h-4 w-4" />
            <span className="hidden lg:inline">Export</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Refresh"
          >
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
            <span className="hidden lg:inline">Refresh</span>
          </Button>
          <Button size="sm" disabled={!canAdd} onClick={onAdd}>
            <Plus className="h-4 w-4" />
            <span className="hidden lg:inline">Add job</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            onClick={onSignOut}
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
