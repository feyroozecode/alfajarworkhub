import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { db } from '../firebase';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { CheckSquare, Clock, Search, ChevronDown, ArrowUpRight } from 'lucide-react';
import { cn } from '../lib/utils';
import { format, isPast, isToday } from 'date-fns';
import { toast } from 'sonner';
import { TaskStatus } from '../types';

const STATUS_OPTIONS: { value: TaskStatus; label: string }[] = [
  { value: 'TODO', label: 'To Do' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'REVIEW', label: 'Review' },
  { value: 'DONE', label: 'Done' },
];

const STATUS_STYLE: Record<TaskStatus, string> = {
  TODO: 'bg-gray-50 text-gray-500 border-gray-200',
  IN_PROGRESS: 'bg-accent/5 text-accent border-accent/20',
  REVIEW: 'bg-warning/5 text-warning border-warning/20',
  DONE: 'bg-success/5 text-success border-success/20',
};

export default function MyTasks() {
  const { tasks, projects, user } = useStore();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'ALL'>('ALL');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const myTasks = tasks
    .filter(t => t.assigneeId === user?.id)
    .filter(t => {
      const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'ALL' || t.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      // Sort: overdue first, then by due date, then by priority
      const aOverdue = a.dueDate && isPast(new Date(a.dueDate)) && a.status !== 'DONE';
      const bOverdue = b.dueDate && isPast(new Date(b.dueDate)) && b.status !== 'DONE';
      if (aOverdue && !bOverdue) return -1;
      if (!aOverdue && bOverdue) return 1;
      if (a.status === 'DONE' && b.status !== 'DONE') return 1;
      if (a.status !== 'DONE' && b.status === 'DONE') return -1;
      return 0;
    });

  const handleStatusChange = async (taskId: string, newStatus: TaskStatus) => {
    setUpdatingId(taskId);
    try {
      await updateDoc(doc(db, 'tasks', taskId), {
        status: newStatus,
        updatedAt: serverTimestamp(),
      });
    } catch {
      toast.error('Update failed');
    } finally {
      setUpdatingId(null);
    }
  };

  const totalMine = tasks.filter(t => t.assigneeId === user?.id).length;
  const doneMine = tasks.filter(t => t.assigneeId === user?.id && t.status === 'DONE').length;
  const overdueMine = tasks.filter(
    t => t.assigneeId === user?.id && t.dueDate && isPast(new Date(t.dueDate)) && t.status !== 'DONE'
  ).length;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">My Tasks</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            {totalMine - doneMine} open · {doneMine} done
            {overdueMine > 0 && (
              <span className="text-danger font-semibold"> · {overdueMine} overdue</span>
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="industrial-input pl-9 py-1.5 w-56 text-sm"
            />
          </div>

          {/* Status filter pills */}
          <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
            {(['ALL', ...STATUS_OPTIONS.map(s => s.value)] as const).map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={cn(
                  'px-3 py-1 rounded-md text-xs font-semibold transition-all',
                  statusFilter === s
                    ? 'bg-white text-ink shadow-sm'
                    : 'text-gray-400 hover:text-gray-600'
                )}
              >
                {s === 'ALL' ? 'All' : STATUS_OPTIONS.find(o => o.value === s)?.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="industrial-card overflow-hidden">
        {/* Header row */}
        <div className="grid grid-cols-12 gap-4 px-6 py-3 text-[10px] font-bold text-gray-400 uppercase tracking-widest bg-gray-50/70 border-b border-line">
          <div className="col-span-5">Task</div>
          <div className="col-span-2">Project</div>
          <div className="col-span-2">Due</div>
          <div className="col-span-1">Priority</div>
          <div className="col-span-2 text-right">Status</div>
        </div>

        <div className="divide-y divide-line/60">
          {myTasks.length > 0 ? (
            myTasks.map(task => {
              const isOverdue = task.dueDate && isPast(new Date(task.dueDate)) && task.status !== 'DONE';
              const isDueToday = task.dueDate && isToday(new Date(task.dueDate));
              const project = projects.find(p => p.id === task.projectId);

              return (
                <div
                  key={task.id}
                  className={cn(
                    'grid grid-cols-12 gap-4 px-6 py-3.5 items-center hover:bg-gray-50/50 transition-colors group',
                    task.status === 'DONE' && 'opacity-50'
                  )}
                >
                  {/* Title */}
                  <div className="col-span-5 flex items-center gap-3">
                    <button
                      onClick={() => handleStatusChange(task.id, task.status === 'DONE' ? 'TODO' : 'DONE')}
                      disabled={updatingId === task.id}
                      className={cn(
                        'w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 transition-all',
                        task.status === 'DONE'
                          ? 'bg-success border-success text-white'
                          : 'border-gray-200 hover:border-success hover:bg-success/5'
                      )}
                    >
                      {task.status === 'DONE' && <CheckSquare size={11} />}
                    </button>
                    <div className="min-w-0">
                      <p className={cn(
                        'text-sm font-medium truncate',
                        task.status === 'DONE' ? 'line-through text-gray-400' : 'text-gray-700'
                      )}>
                        {task.title}
                      </p>
                    </div>
                  </div>

                  {/* Project */}
                  <div className="col-span-2">
                    <button
                      onClick={() => navigate(`/projects/${task.projectId}`)}
                      className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-accent transition-colors"
                    >
                      {project && (
                        <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: project.color }} />
                      )}
                      <span className="truncate">{project?.name || '—'}</span>
                      <ArrowUpRight size={10} className="opacity-0 group-hover:opacity-100 flex-shrink-0" />
                    </button>
                  </div>

                  {/* Due date */}
                  <div className="col-span-2">
                    {task.dueDate ? (
                      <span className={cn(
                        'flex items-center gap-1 text-xs font-medium',
                        isOverdue ? 'text-danger' : isDueToday ? 'text-warning' : 'text-gray-400'
                      )}>
                        <Clock size={12} />
                        {format(new Date(task.dueDate), 'MMM d, yyyy')}
                      </span>
                    ) : (
                      <span className="text-xs text-gray-300 italic">—</span>
                    )}
                  </div>

                  {/* Priority */}
                  <div className="col-span-1">
                    <span className={cn(
                      'text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider',
                      task.priority === 'HIGH' ? 'bg-danger/10 text-danger' :
                      task.priority === 'MEDIUM' ? 'bg-warning/10 text-warning' :
                      'bg-gray-100 text-gray-400'
                    )}>
                      {task.priority.charAt(0)}
                    </span>
                  </div>

                  {/* Status dropdown */}
                  <div className="col-span-2 flex justify-end">
                    <select
                      value={task.status}
                      onChange={e => handleStatusChange(task.id, e.target.value as TaskStatus)}
                      disabled={updatingId === task.id}
                      className={cn(
                        'text-[10px] font-bold px-2 py-1 rounded-lg border cursor-pointer transition-all appearance-none text-center',
                        STATUS_STYLE[task.status],
                        'disabled:opacity-50'
                      )}
                    >
                      {STATUS_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-20 text-center space-y-3">
              <div className="w-14 h-14 bg-gray-50 rounded-full flex items-center justify-center mx-auto">
                <CheckSquare size={28} className="text-gray-200" />
              </div>
              <p className="text-sm text-gray-400">
                {search || statusFilter !== 'ALL'
                  ? 'No tasks match your filters'
                  : 'Your task queue is clear!'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
