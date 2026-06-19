import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Calendar, Users, Plus, UserPlus, LayoutDashboard, Wallet } from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();

  const navItems = [
    { path: '/', label: '场次看板', icon: LayoutDashboard },
    { path: '/sessions/new', label: '创建场次', icon: Plus },
    { path: '/waitlist', label: '候补池', icon: UserPlus },
    { path: '/roster', label: '名单确认', icon: Users },
    { path: '/payment', label: '收款跟进', icon: Wallet },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
        <div className="p-6 border-b border-slate-200">
          <h1 className="text-xl font-bold text-primary-700 flex items-center gap-2">
            <Calendar className="w-6 h-6" />
            巡本工作台
          </h1>
          <p className="text-sm text-slate-500 mt-1">跨城巡本统一管理</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path || 
              (item.path !== '/' && location.pathname.startsWith(item.path));
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200">
          <div className="bg-slate-50 rounded-lg p-4">
            <p className="text-xs text-slate-500">当前门店</p>
            <p className="text-sm font-medium text-slate-800">迷境剧本杀·静安店</p>
            <p className="text-xs text-slate-500 mt-1">上海市 · 巡演发行</p>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
