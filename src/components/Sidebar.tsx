import { useNavigate, useLocation } from 'react-router-dom';
import { useStore } from '../store';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';
import {
  LayoutDashboard,
  Briefcase,
  CheckSquare,
  Settings,
  LogOut,
  Plus,
  ChevronRight,
  Hash,
} from 'lucide-react';
import { cn } from '../lib/utils';

export default function Sidebar() {
  const { user, projects, channels } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;
  const isProjectActive = (id: string) => location.pathname === `/projects/${id}`;

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/my-tasks', label: 'My Tasks', icon: CheckSquare },
    { path: '/projects', label: 'Projects', icon: Briefcase },
  ];

  const generalChannel = channels.find(c => c.type === 'GENERAL');

  return (
    <div className="w-60 h-full border-r border-line flex flex-col bg-white z-10 flex-shrink-0">
      {/* Logo */}
      <div className="h-14 px-5 flex items-center gap-3 border-b border-line">
        <div className="w-7 h-7 bg-accent rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-sm">
          A
        </div>
        <div>
          <p className="text-sm font-bold tracking-tight leading-none">WorkHub</p>
          <p className="text-[10px] text-gray-400 tracking-wider">AlfajarSoft</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-6 custom-scrollbar">
        {/* Main nav */}
        <div className="space-y-0.5">
          {navItems.map(item => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all group',
                isActive(item.path)
                  ? 'bg-accent text-white shadow-sm shadow-accent/20'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-ink'
              )}
            >
              <item.icon
                size={16}
                className={cn(
                  isActive(item.path) ? 'text-white' : 'text-gray-400 group-hover:text-gray-600'
                )}
              />
              <span className="flex-1 text-left">{item.label}</span>
              {isActive(item.path) && <ChevronRight size={12} className="opacity-70" />}
            </button>
          ))}
        </div>

        {/* Projects */}
        <div>
          <div className="flex items-center justify-between px-3 mb-1.5">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
              Projects
            </span>
            {user?.role === 'ADMIN' && (
              <button
                onClick={() => navigate('/projects')}
                className="text-gray-400 hover:text-accent transition-colors p-0.5 rounded"
                title="New Project"
              >
                <Plus size={13} />
              </button>
            )}
          </div>

          <div className="space-y-0.5">
            {projects.slice(0, 10).map(project => (
              <button
                key={project.id}
                onClick={() => navigate(`/projects/${project.id}`)}
                className={cn(
                  'w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-sm transition-all group',
                  isProjectActive(project.id)
                    ? 'bg-accent/8 text-accent font-semibold'
                    : 'text-gray-600 hover:bg-gray-100 hover:text-ink'
                )}
              >
                <div
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: project.color }}
                />
                <span className="truncate flex-1 text-left text-[13px]">{project.name}</span>
                {project.status === 'PAUSED' && (
                  <span className="text-[9px] text-gray-400 font-bold uppercase">Paused</span>
                )}
              </button>
            ))}

            {projects.length === 0 && (
              <p className="px-3 py-2 text-xs text-gray-400 italic">No projects yet</p>
            )}
          </div>
        </div>

        {/* Channels quick access */}
        {generalChannel && (
          <div>
            <div className="flex items-center px-3 mb-1.5">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                Channels
              </span>
            </div>
            <div className="space-y-0.5">
              <button
                className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[13px] text-gray-600 hover:bg-gray-100 hover:text-ink transition-all"
              >
                <Hash size={13} className="text-gray-400" />
                <span>general</span>
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* User footer */}
      <div className="p-3 border-t border-line">
        <div className="flex items-center gap-2.5 p-2 rounded-xl bg-gray-50 border border-line">
          <div className="w-7 h-7 rounded-full bg-accent text-white flex items-center justify-center font-bold text-xs shadow-sm flex-shrink-0">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-ink truncate leading-tight">{user?.name}</p>
            <p className="text-[9px] text-gray-400 uppercase tracking-wide">{user?.role}</p>
          </div>
          <button
            onClick={() => navigate('/settings')}
            className="p-1 rounded-md text-gray-400 hover:text-ink transition-colors"
            title="Settings"
          >
            <Settings size={14} />
          </button>
          <button
            onClick={() => signOut(auth)}
            className="p-1 rounded-md text-gray-400 hover:text-danger transition-colors"
            title="Logout"
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
