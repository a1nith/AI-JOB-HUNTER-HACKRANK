import React, { useState } from 'react';
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileCheck2,
  FileText,
  Kanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquareCode,
  PenTool,
  Settings,
  Target,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export type AppRoute =
  | 'dashboard'
  | 'jobs'
  | 'job-details'
  | 'resume-analyzer'
  | 'resume-builder'
  | 'cover-letters'
  | 'tracker'
  | 'interview-prep'
  | 'skill-gap'
  | 'assistant'
  | 'profile';

interface AppShellProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  breadcrumbTitle?: string;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'jobs', label: 'Job Discovery', icon: Compass },
  { id: 'resume-analyzer', label: 'Resume Analyzer', icon: FileCheck2 },
  { id: 'resume-builder', label: 'Resume Builder', icon: FileText },
  { id: 'cover-letters', label: 'Cover Letters', icon: PenTool },
  { id: 'tracker', label: 'Application Tracker', icon: Kanban },
  { id: 'interview-prep', label: 'Interview Coach', icon: MessageSquareCode },
  { id: 'skill-gap', label: 'Skill Gap Analyzer', icon: Target },
  { id: 'assistant', label: 'Career Assistant', icon: MessageCircle },
  { id: 'profile', label: 'Profile & Settings', icon: Settings },
];

export function AppShell({
  activeRoute,
  onNavigate,
  breadcrumbTitle,
  children,
}: AppShellProps) {
  const { profile, user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentItem = NAV_ITEMS.find((i) => i.id === activeRoute);
  const pageTitle = breadcrumbTitle || currentItem?.label || 'Workspace';

  const renderSidebarLinks = (isMobile = false) => (
    <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive =
          activeRoute === item.id || (activeRoute === 'job-details' && item.id === 'jobs');
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              onNavigate(item.id);
              if (isMobile) setMobileOpen(false);
            }}
            title={collapsed && !isMobile ? item.label : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
              isActive
                ? 'bg-[#1E40AF] text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" />
            {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F8F9FB] flex">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-white border-r border-slate-200 sticky top-0 h-screen transition-all duration-150 shrink-0 no-print ${
          collapsed ? 'w-[72px]' : 'w-[248px]'
        }`}
      >
        <div className="h-16 px-4 border-b border-slate-200 flex items-center justify-between gap-2">
          {!collapsed && (
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap truncate cursor-pointer"
            >
              AI Job Hunter
            </button>
          )}
          {collapsed && (
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="mx-auto text-[#1E40AF] cursor-pointer"
              title="AI Job Hunter"
            >
              <Briefcase className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {renderSidebarLinks(false)}

        <div className="p-3 border-t border-slate-200">
          {!collapsed && (
            <div className="px-2 py-2 mb-2">
              <p className="text-xs font-medium text-slate-900 truncate">
                {profile?.fullName || user?.displayName || 'Candidate'}
              </p>
              <p className="text-xs text-slate-500 truncate">{profile?.email || user?.email}</p>
            </div>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            title={collapsed ? 'Sign out' : undefined}
            className="w-full flex items-center gap-3 px-3 py-2 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white h-full border-r border-slate-200 flex flex-col">
            <div className="h-16 px-4 border-b border-slate-200 flex items-center justify-between">
              <span className="font-display text-base font-bold text-slate-900">AI Job Hunter</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebarLinks(true)}
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => void logout()}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">Workspace</span>
              <span className="text-slate-400 hidden sm:inline">/</span>
              <span className="font-medium text-slate-900 truncate">{pageTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('jobs')}
              className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Find Jobs
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-[1280px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
