import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Server,
  AlertTriangle,
  Layers,
  Activity,
  FileText,
  Sliders,
  BarChart3,
  Bell,
  Users,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';

const Sidebar = ({ isMobileOpen, onCloseMobile }) => {
  const { isAdmin } = useAuth();

  const navItems = [
    { label: 'Executive Overview', path: '/', icon: LayoutDashboard, badge: null },
    { label: 'Server Monitoring', path: '/servers-dashboard', icon: Server, badge: null },
    { label: 'Alerts & Incidents', path: '/alerts', icon: AlertTriangle, badge: 'Live' },
    { label: 'Infrastructure', path: '/infrastructure', icon: Layers, badge: null },
    { label: 'Service Monitoring', path: '/services', icon: Activity, badge: null },
    { label: 'System Logs', path: '/logs', icon: FileText, badge: null },
    { label: 'Thresholds', path: '/thresholds', icon: Sliders, badge: null },
    { label: 'Reports & Analytics', path: '/reports', icon: BarChart3, badge: null },
    { label: 'Notification Center', path: '/notifications', icon: Bell, badge: null },
  ];

  if (isAdmin) {
    navItems.push({ label: 'User Management', path: '/users', icon: Users, badge: 'Admin' });
  }

  navItems.push({ label: 'Settings & Simulator', path: '/settings', icon: Settings, badge: null });

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B0F19] transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center justify-between px-6 border-b border-slate-200 dark:border-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white flex items-center gap-1">
                Infra<span className="text-cyan-500">Watch</span>
              </div>
              <div className="text-[10px] font-medium tracking-wider text-slate-400 uppercase">
                Observability
              </div>
            </div>
          </div>
          <button
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <div className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Observability Platform
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === '/'}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `group flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-500/15 to-blue-500/10 text-cyan-500 dark:text-cyan-400 border border-cyan-500/20'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
                  }`
                }
              >
                <div className="flex items-center gap-3">
                  <Icon className="w-4 h-4 transition-transform group-hover:scale-110" />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      item.badge === 'Live'
                        ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20 animate-pulse'
                        : 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer Tagline */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800/80">
          <div className="rounded-xl bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-3 text-center">
            <div className="text-[11px] font-bold text-slate-900 dark:text-slate-300">
              InfraWatch v1.0
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 italic">
              Monitor. Detect. Analyze. Respond.
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
