import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Plus, Search, MoreVertical, Briefcase, CheckSquare, Users } from 'lucide-react';
import { cn } from '../lib/utils';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import { ProjectStatus } from '../types';

const STATUS_COLORS: Record<ProjectStatus, string> = {
  ACTIVE: 'bg-success/10 text-success border-success/20',
  PAUSED: 'bg-warning/10 text-warning border-warning/20',
  COMPLETED: 'bg-gray-100 text-gray-500 border-gray-200',
  ARCHIVED: 'bg-gray-100 text-gray-400 border-gray-200',
};

const COLOR_PRESETS = ['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#F97316'];

export default function Projects() {
  const { projects, tasks, user } = useStore();
  const navigate = useNavigate();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | 'ALL'>('ALL');
  const [newProject, setNewProject] = useState({
    name: '',
    description: '',
    color: '#3B82F6',
    clientName: '',
  });

  const filtered = projects.filter(p => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.clientName?.toLowerCase().includes(search.toLowerCase()) ?? false);
    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProject.name.trim()) return;

    try {
      const docRef = await addDoc(collection(db, 'projects'), {
        ...newProject,
        status: 'ACTIVE',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await addDoc(collection(db, 'channels'), {
        name: newProject.name,
        type: 'PROJECT',
        projectId: docRef.id,
        createdAt: serverTimestamp(),
      });

      toast.success(`"${newProject.name}" created`);
      setShowCreateModal(false);
      setNewProject({ name: '', description: '', color: '#3B82F6', clientName: '' });
      navigate(`/projects/${docRef.id}`);
    } catch {
      toast.error('Failed to create project');
    }
  };

  const taskCount = (projectId: string) => tasks.filter(t => t.projectId === projectId).length;
  const doneCount = (projectId: string) =>
    tasks.filter(t => t.projectId === projectId && t.status === 'DONE').length;
  const progress = (projectId: string) => {
    const total = taskCount(projectId);
    return total === 0 ? 0 : Math.round((doneCount(projectId) / total) * 100);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Projects</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {projects.length} project{projects.length !== 1 ? 's' : ''} ·{' '}
            {projects.filter(p => p.status === 'ACTIVE').length} active
          </p>
        </div>
        <div className="flex gap-2 items-center">
          {/* Status filter */}
          <div className="hidden md:flex gap-1 bg-gray-100 p-1 rounded-lg">
            {(['ALL', 'ACTIVE', 'PAUSED', 'COMPLETED'] as const).map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={cn(
                  'px-3 py-1 rounded-md text-xs font-semibold transition-all',
                  statusFilter === s
                    ? 'bg-white text-ink shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                )}
              >
                {s === 'ALL' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search..."
              className="industrial-input pl-9 py-1.5 w-48 text-sm"
            />
          </div>

          {user?.role === 'ADMIN' && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="industrial-btn flex items-center gap-2 bg-accent text-white border-accent hover:bg-accent/90 py-1.5"
            >
              <Plus size={15} />
              New Project
            </button>
          )}
        </div>
      </div>

      {/* Grid */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(project => (
            <motion.div
              key={project.id}
              whileHover={{ y: -3, boxShadow: '0 8px 30px rgba(0,0,0,0.08)' }}
              transition={{ duration: 0.15 }}
              onClick={() => navigate(`/projects/${project.id}`)}
              className="industrial-card cursor-pointer group overflow-hidden"
            >
              {/* Color bar */}
              <div className="h-1.5 w-full" style={{ backgroundColor: project.color }} />

              <div className="p-5 space-y-4">
                {/* Title row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 flex-1 min-w-0">
                    <h3 className="text-base font-bold group-hover:text-accent transition-colors truncate">
                      {project.name}
                    </h3>
                    <p className="text-[11px] text-gray-400 font-medium">
                      {project.clientName || 'Internal Project'}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border flex-shrink-0',
                      STATUS_COLORS[project.status]
                    )}
                  >
                    {project.status}
                  </span>
                </div>

                {/* Description */}
                <p className="text-[13px] text-gray-500 line-clamp-2 min-h-[36px] leading-relaxed">
                  {project.description || 'No description.'}
                </p>

                {/* Progress bar */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-semibold text-gray-400">
                    <span>Progress</span>
                    <span>{doneCount(project.id)} / {taskCount(project.id)} tasks</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${progress(project.id)}%` }}
                      transition={{ duration: 0.6, delay: 0.1 }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: project.color }}
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 space-y-3">
          <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto">
            <Briefcase size={28} className="text-gray-300" />
          </div>
          <p className="font-semibold text-gray-400">
            {search || statusFilter !== 'ALL' ? 'No projects match your filters' : 'No projects yet'}
          </p>
          {user?.role === 'ADMIN' && !search && statusFilter === 'ALL' && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="industrial-btn text-sm mx-auto flex items-center gap-2"
            >
              <Plus size={14} /> Create your first project
            </button>
          )}
        </div>
      )}

      {/* Create Project Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 bg-ink/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 16 }}
              className="industrial-card bg-white p-7 max-w-md w-full space-y-5 shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div>
                <h2 className="text-xl font-bold">New Project</h2>
                <p className="text-sm text-gray-400 mt-0.5">Define a new work stream.</p>
              </div>

              <form onSubmit={handleCreateProject} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Project Name *
                  </label>
                  <input
                    required
                    autoFocus
                    type="text"
                    value={newProject.name}
                    onChange={e => setNewProject({ ...newProject, name: e.target.value })}
                    className="industrial-input w-full"
                    placeholder="e.g. Project Phoenix"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Client Name
                  </label>
                  <input
                    type="text"
                    value={newProject.clientName}
                    onChange={e => setNewProject({ ...newProject, clientName: e.target.value })}
                    className="industrial-input w-full"
                    placeholder="Leave blank for internal"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Description
                  </label>
                  <textarea
                    value={newProject.description}
                    onChange={e => setNewProject({ ...newProject, description: e.target.value })}
                    className="industrial-input w-full h-20 resize-none"
                    placeholder="What is this project about?"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Color
                  </label>
                  <div className="flex gap-2 flex-wrap">
                    {COLOR_PRESETS.map(c => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewProject({ ...newProject, color: c })}
                        className={cn(
                          'w-7 h-7 rounded-full border-2 transition-all',
                          newProject.color === c
                            ? 'scale-125 border-ink shadow-md'
                            : 'border-transparent opacity-60 hover:opacity-100 hover:scale-110'
                        )}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="industrial-btn flex-1"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="industrial-btn flex-1 bg-accent text-white border-accent hover:bg-accent/90"
                  >
                    Create Project
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
