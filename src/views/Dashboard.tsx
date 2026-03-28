import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { db } from '../firebase';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import {
  CheckSquare,
  Briefcase,
  Clock,
  ArrowUpRight,
  Plus,
  MessageSquare,
  Settings,
  AlertTriangle,
  TrendingUp,
  Users,
} from 'lucide-react';
import { format, isToday, isPast, isYesterday } from 'date-fns';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

interface ActivityEvent {
  id: string;
  type: 'task_updated' | 'file_uploaded' | 'task_created' | 'message_sent';
  text: string;
  createdAt: any;
  projectName?: string;
}

function timeLabel(ts: any): string {
  if (!ts) return '';
  const date = ts.seconds ? new Date(ts.seconds * 1000) : new Date(ts);
  if (isToday(date)) return format(date, 'HH:mm');
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'MMM d');
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, projects, tasks, users } = useStore();
  const [recentActivity, setRecentActivity] = useState<ActivityEvent[]>([]);

  // Live activity feed: watch recent tasks for updates
  useEffect(() => {
    const q = query(
      collection(db, 'tasks'),
      orderBy('updatedAt', 'desc'),
      limit(10)
    );
    return onSnapshot(q, snap => {
      const events: ActivityEvent[] = snap.docs.map(d => {
        const data = d.data();
        const assignee = users.find(u => u.id === data.assigneeId);
        const project = projects.find(p => p.id === data.projectId);
        const who = assignee?.name || 'Someone';
        const verb = data.status === 'DONE' ? 'completed' : data.status === 'IN_PROGRESS' ? 'started' : 'updated';
        return {
          id: d.id,
          type: 'task_updated',
          text: `${who} ${verb} "${data.title}"`,
          createdAt: data.updatedAt,
          projectName: project?.name,
        };
      });
      setRecentActivity(events);
    });
  }, [users, projects]);

  // My tasks due today or overdue
  const myTasks = tasks.filter(t => t.assigneeId === user?.id && t.status !== 'DONE');
  const urgentTasks = myTasks.filter(t => {
    if (!t.dueDate) return false;
    return isPast(new Date(t.dueDate)) || isToday(new Date(t.dueDate));
  });

  const activeProjects = projects.filter(p => p.status === 'ACTIVE');

  const projectProgress = (projectId: string) => {
    const all = tasks.filter(t => t.projectId === projectId);
    const done = all.filter(t => t.status === 'DONE').length;
    return { total: all.length, done, pct: all.length > 0 ? Math.round((done / all.length) * 100) : 0 };
  };

  const totalTasks = tasks.length;
  const doneTasks = tasks.filter(t => t.status === 'DONE').length;
  const overdueTasks = tasks.filter(
    t => t.dueDate && isPast(new Date(t.dueDate)) && t.status !== 'DONE'
  ).length;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Greeting */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'},{' '}
            {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-sm text-gray-400 mt-0.5">
            {format(new Date(), 'EEEE, MMMM d')} · {myTasks.length} task{myTasks.length !== 1 ? 's' : ''} remaining
          </p>
        </div>
        <div className="hidden md:flex items-center gap-2 text-xs text-gray-400">
          <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
          All systems operational
        </div>
      </div>

      {/* ── KPI row ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Active Projects', value: activeProjects.length, icon: Briefcase, color: 'text-accent' },
          { label: 'My Open Tasks', value: myTasks.length, icon: CheckSquare, color: 'text-accent' },
          { label: 'Completed', value: doneTasks, icon: TrendingUp, color: 'text-success' },
          { label: 'Overdue', value: overdueTasks, icon: AlertTriangle, color: overdueTasks > 0 ? 'text-danger' : 'text-gray-400' },
        ].map(kpi => (
          <div key={kpi.label} className="industrial-card p-4 flex items-center gap-4">
            <div className={cn('p-2 rounded-lg bg-gray-50', kpi.color)}>
              <kpi.icon size={20} />
            </div>
            <div>
              <p className="text-2xl font-bold tracking-tight">{kpi.value}</p>
              <p className="text-[11px] text-gray-400 font-medium">{kpi.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Main 3-col grid ── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* My Tasks */}
        <div className="industrial-card flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-line">
            <h2 className="text-sm font-bold">My Tasks</h2>
            <CheckSquare size={16} className="text-accent" />
          </div>
          <div className="flex-1 divide-y divide-line/60">
            {urgentTasks.length > 0 && (
              <div className="px-5 py-2.5 bg-danger/5 flex items-center gap-2 text-xs font-semibold text-danger">
                <AlertTriangle size={13} /> {urgentTasks.length} overdue or due today
              </div>
            )}
            {myTasks.slice(0, 6).map(task => {
              const isOverdue = task.dueDate && isPast(new Date(task.dueDate));
              const isDue = task.dueDate && isToday(new Date(task.dueDate));
              return (
                <div
                  key={task.id}
                  onClick={() => navigate(`/projects/${task.projectId}`)}
                  className="px-5 py-3 flex items-start gap-3 hover:bg-gray-50/70 cursor-pointer group transition-colors"
                >
                  <div className={cn(
                    'mt-1 w-2 h-2 rounded-full flex-shrink-0',
                    task.priority === 'HIGH' ? 'bg-danger' :
                    task.priority === 'MEDIUM' ? 'bg-warning' : 'bg-gray-300'
                  )} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-700 font-medium group-hover:text-accent transition-colors truncate">
                      {task.title}
                    </p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[10px] text-gray-400">
                        {projects.find(p => p.id === task.projectId)?.name}
                      </span>
                      {task.dueDate && (
                        <span className={cn(
                          'text-[10px] font-semibold flex items-center gap-0.5',
                          isOverdue ? 'text-danger' : isDue ? 'text-warning' : 'text-gray-400'
                        )}>
                          · <Clock size={9} /> {format(new Date(task.dueDate), 'MMM d')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            {myTasks.length === 0 && (
              <div className="px-5 py-8 text-center text-sm text-gray-400">
                No pending tasks.
              </div>
            )}
          </div>
          <div className="p-4 border-t border-line">
            <button
              onClick={() => navigate('/my-tasks')}
              className="industrial-btn w-full flex items-center justify-center gap-2 text-xs font-semibold"
            >
              View All My Tasks <ArrowUpRight size={13} />
            </button>
          </div>
        </div>

        {/* Active Projects */}
        <div className="industrial-card flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-line">
            <h2 className="text-sm font-bold">Active Projects</h2>
            <Briefcase size={16} className="text-accent" />
          </div>
          <div className="flex-1 divide-y divide-line/60">
            {activeProjects.slice(0, 5).map(project => {
              const { total, done, pct } = projectProgress(project.id);
              return (
                <div
                  key={project.id}
                  onClick={() => navigate(`/projects/${project.id}`)}
                  className="px-5 py-3.5 space-y-2 hover:bg-gray-50/70 cursor-pointer group transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: project.color }} />
                      <p className="text-sm font-medium text-gray-700 group-hover:text-accent transition-colors truncate">
                        {project.name}
                      </p>
                    </div>
                    <span className="text-[10px] text-gray-400 font-semibold flex-shrink-0">
                      {done}/{total}
                    </span>
                  </div>
                  <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.5 }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: project.color }}
                    />
                  </div>
                </div>
              );
            })}
            {activeProjects.length === 0 && (
              <div className="px-5 py-8 text-center text-sm text-gray-400">
                No active projects.
              </div>
            )}
          </div>
          <div className="p-4 border-t border-line">
            <button
              onClick={() => navigate('/projects')}
              className="industrial-btn w-full flex items-center justify-center gap-2 text-xs font-semibold"
            >
              All Projects <ArrowUpRight size={13} />
            </button>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="industrial-card flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-line">
            <h2 className="text-sm font-bold">Recent Activity</h2>
            <Clock size={16} className="text-accent" />
          </div>
          <div className="flex-1 divide-y divide-line/60 overflow-y-auto custom-scrollbar">
            {recentActivity.length > 0 ? (
              recentActivity.map(event => (
                <div key={event.id} className="px-5 py-3 flex items-start gap-3">
                  <span className="text-[10px] font-semibold text-gray-300 mt-0.5 flex-shrink-0 w-10 text-right">
                    {timeLabel(event.createdAt)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-600 leading-relaxed">{event.text}</p>
                    {event.projectName && (
                      <p className="text-[10px] text-gray-400 mt-0.5">{event.projectName}</p>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="px-5 py-8 text-center text-sm text-gray-400">
                No recent activity.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Quick Actions ── */}
      <div>
        <h2 className="text-sm font-bold mb-3 text-gray-500 uppercase tracking-wider">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            {
              icon: Plus,
              label: 'New Project',
              description: 'Start a new work stream',
              onClick: () => navigate('/projects'),
              accent: true,
            },
            {
              icon: CheckSquare,
              label: 'My Tasks',
              description: 'View your task queue',
              onClick: () => navigate('/my-tasks'),
            },
            {
              icon: MessageSquare,
              label: 'Open Chat',
              description: 'Team communications',
              onClick: () => {}, // triggers chat toggle via header button
            },
            {
              icon: Settings,
              label: 'Settings',
              description: 'Manage account & team',
              onClick: () => navigate('/settings'),
            },
          ].map(action => (
            <button
              key={action.label}
              onClick={action.onClick}
              className={cn(
                'industrial-card p-5 flex flex-col items-start gap-3 hover:border-accent/40 hover:shadow-md transition-all text-left group',
                action.accent && 'border-accent/20 bg-accent/[0.02]'
              )}
            >
              <div className={cn(
                'p-2 rounded-lg transition-all',
                action.accent
                  ? 'bg-accent/10 text-accent group-hover:bg-accent group-hover:text-white'
                  : 'bg-gray-100 text-gray-500 group-hover:bg-accent group-hover:text-white'
              )}>
                <action.icon size={18} />
              </div>
              <div>
                <p className="text-sm font-semibold">{action.label}</p>
                <p className="text-[11px] text-gray-400 mt-0.5">{action.description}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
