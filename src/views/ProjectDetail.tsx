import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useStore } from '../store';
import { db, storage } from '../firebase';
import {
  collection,
  addDoc,
  serverTimestamp,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  onSnapshot,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import {
  Plus,
  Calendar,
  User as UserIcon,
  MessageSquare,
  MoreVertical,
  Trash2,
  Upload,
  Loader2,
  ChevronDown,
  ArrowLeft,
  Clock,
  Flag,
  X,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { format, isPast, isToday } from 'date-fns';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import FilePreview from '../components/FilePreview';
import { FileMetadata, Task, TaskStatus, Priority } from '../types';

const PRIORITY_STYLE: Record<Priority, string> = {
  HIGH: 'bg-danger/10 text-danger',
  MEDIUM: 'bg-warning/10 text-warning',
  LOW: 'bg-gray-100 text-gray-500',
};

const STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: 'To Do',
  IN_PROGRESS: 'In Progress',
  REVIEW: 'Review',
  DONE: 'Done',
};

const COLUMNS: { id: TaskStatus; label: string; color: string }[] = [
  { id: 'TODO', label: 'To Do', color: 'bg-gray-400' },
  { id: 'IN_PROGRESS', label: 'In Progress', color: 'bg-accent' },
  { id: 'REVIEW', label: 'Review', color: 'bg-warning' },
  { id: 'DONE', label: 'Done', color: 'bg-success' },
];

// ─── Task Card ───────────────────────────────────────────────────────────────

function TaskCard({ task, users }: { task: Task; users: any[] }) {
  const [showMenu, setShowMenu] = useState(false);
  const assignee = users.find(u => u.id === task.assigneeId);
  const isOverdue = task.dueDate && isPast(new Date(task.dueDate)) && task.status !== 'DONE';
  const isDueToday = task.dueDate && isToday(new Date(task.dueDate));

  const handleStatusChange = async (newStatus: TaskStatus) => {
    try {
      await updateDoc(doc(db, 'tasks', task.id), {
        status: newStatus,
        updatedAt: serverTimestamp(),
      });
      setShowMenu(false);
    } catch {
      toast.error('Update failed');
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Delete "${task.title}"?`)) return;
    try {
      await deleteDoc(doc(db, 'tasks', task.id));
      toast.success('Task deleted');
    } catch {
      toast.error('Delete failed');
    }
  };

  return (
    <motion.div
      layoutId={task.id}
      className="bg-white border border-line rounded-xl p-4 space-y-3 group hover:border-accent/40 hover:shadow-sm transition-all cursor-default"
    >
      {/* Title + menu */}
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-semibold text-gray-800 leading-snug flex-1">{task.title}</h3>
        <div className="relative">
          <button
            onClick={() => setShowMenu(v => !v)}
            className="opacity-0 group-hover:opacity-100 p-1 hover:bg-gray-100 rounded text-gray-400 transition-all flex-shrink-0"
          >
            <MoreVertical size={14} />
          </button>
          <AnimatePresence>
            {showMenu && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -4 }}
                  className="absolute right-0 top-6 z-20 bg-white border border-line rounded-xl shadow-xl w-40 overflow-hidden py-1"
                >
                  <div className="px-3 py-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    Move to
                  </div>
                  {COLUMNS.map(col => (
                    <button
                      key={col.id}
                      onClick={() => handleStatusChange(col.id)}
                      disabled={task.status === col.id}
                      className={cn(
                        'w-full text-left px-3 py-2 text-sm hover:bg-gray-50 transition-colors flex items-center gap-2',
                        task.status === col.id ? 'text-gray-300 cursor-default' : 'text-gray-700'
                      )}
                    >
                      <div className={cn('w-1.5 h-1.5 rounded-full', col.color)} />
                      {col.label}
                    </button>
                  ))}
                  <div className="border-t border-line mt-1 pt-1">
                    <button
                      onClick={handleDelete}
                      className="w-full text-left px-3 py-2 text-sm text-danger hover:bg-danger/5 transition-colors flex items-center gap-2"
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Meta row */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            'text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider',
            PRIORITY_STYLE[task.priority]
          )}
        >
          {task.priority}
        </span>

        <div className="flex items-center gap-2">
          {task.dueDate && (
            <span
              className={cn(
                'flex items-center gap-1 text-[10px] font-medium',
                isOverdue ? 'text-danger' : isDueToday ? 'text-warning' : 'text-gray-400'
              )}
            >
              <Clock size={11} />
              {format(new Date(task.dueDate), 'MMM d')}
            </span>
          )}
          {assignee ? (
            <div
              className="w-5 h-5 rounded-full bg-accent text-white flex items-center justify-center text-[9px] font-bold shadow-sm"
              title={assignee.name}
            >
              {assignee.name.charAt(0)}
            </div>
          ) : (
            <div className="w-5 h-5 rounded-full bg-gray-100 border border-line flex items-center justify-center">
              <UserIcon size={10} className="text-gray-300" />
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main View ───────────────────────────────────────────────────────────────

export default function ProjectDetail() {
  const { id: projectId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { projects, tasks: allTasks, users, user, channels, setActiveChannelId } = useStore();

  const project = projects.find(p => p.id === projectId);

  // All tasks for this project (not just the current user's)
  const projectTasks = allTasks.filter(t => t.projectId === projectId);

  const [activeTab, setActiveTab] = useState<'TASKS' | 'FILES'>('TASKS');
  const [projectFiles, setProjectFiles] = useState<FileMetadata[]>([]);
  const [showAddTask, setShowAddTask] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    priority: 'MEDIUM' as Priority,
    assigneeId: '',
    dueDate: '',
  });

  // Subscribe to files for this project
  useEffect(() => {
    if (!projectId) return;
    const q = query(collection(db, 'files'), where('projectId', '==', projectId));
    return onSnapshot(q, snap => {
      setProjectFiles(
        snap.docs.map(d => ({ id: d.id, ...d.data() }) as FileMetadata)
          .sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1))
      );
    });
  }, [projectId]);

  if (!project) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4 text-gray-400">
        <p className="text-sm">Project not found.</p>
        <button onClick={() => navigate('/projects')} className="industrial-btn text-sm flex items-center gap-2">
          <ArrowLeft size={14} /> Back to Projects
        </button>
      </div>
    );
  }

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;
    try {
      await addDoc(collection(db, 'tasks'), {
        title: newTask.title.trim(),
        description: newTask.description,
        priority: newTask.priority,
        assigneeId: newTask.assigneeId || null,
        dueDate: newTask.dueDate || null,
        projectId,
        status: 'TODO',
        position: projectTasks.length,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewTask({ title: '', description: '', priority: 'MEDIUM', assigneeId: '', dueDate: '' });
      setShowAddTask(false);
      toast.success('Task added');
    } catch {
      toast.error('Failed to add task');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (file.size > 25 * 1024 * 1024) {
      toast.error('File exceeds 25 MB limit');
      return;
    }

    setIsUploading(true);
    try {
      const fileId = crypto.randomUUID();
      const path = `files/${projectId}/${fileId}_${file.name}`;
      await uploadBytes(ref(storage, path), file);

      await addDoc(collection(db, 'files'), {
        id: fileId,
        name: fileId,
        originalName: file.name,
        mimeType: file.type,
        size: file.size,
        path,
        clientVisible: false,
        projectId,
        uploaderId: user.id,
        createdAt: new Date().toISOString(),
      });
      toast.success('File uploaded');
    } catch {
      toast.error('Upload failed');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const goToChannel = () => {
    const channel = channels.find(c => c.projectId === projectId);
    if (channel) {
      setActiveChannelId(channel.id);
    } else {
      toast.error('Project channel not found');
    }
  };

  const doneCount = projectTasks.filter(t => t.status === 'DONE').length;
  const progressPct = projectTasks.length > 0
    ? Math.round((doneCount / projectTasks.length) * 100)
    : 0;

  return (
    <div className="flex flex-col h-full space-y-5">
      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/projects')}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <ArrowLeft size={18} />
          </button>
          <div
            className="w-11 h-11 rounded-xl flex items-center justify-center shadow-sm border border-line flex-shrink-0"
            style={{ backgroundColor: project.color + '18' }}
          >
            <span className="text-lg font-bold" style={{ color: project.color }}>
              {project.name.charAt(0)}
            </span>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">{project.name}</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-gray-400">
                {project.clientName || 'Internal'}
              </span>
              <span className="w-1 h-1 rounded-full bg-gray-300" />
              <span
                className={cn(
                  'text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider',
                  project.status === 'ACTIVE' ? 'bg-success/10 text-success' : 'bg-gray-100 text-gray-500'
                )}
              >
                {project.status}
              </span>
              {projectTasks.length > 0 && (
                <>
                  <span className="w-1 h-1 rounded-full bg-gray-300" />
                  <span className="text-[11px] text-gray-400">
                    {progressPct}% complete
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={goToChannel}
            className="industrial-btn flex items-center gap-2 text-sm"
          >
            <MessageSquare size={14} /> Chat
          </button>
          <button
            onClick={() => setShowAddTask(true)}
            className="industrial-btn flex items-center gap-2 bg-accent text-white border-accent hover:bg-accent/90 text-sm"
          >
            <Plus size={14} /> New Task
          </button>
        </div>
      </div>

      {/* ── Progress bar ── */}
      {projectTasks.length > 0 && (
        <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.6 }}
            className="h-full rounded-full"
            style={{ backgroundColor: project.color }}
          />
        </div>
      )}

      {/* ── Tabs ── */}
      <div className="flex items-center border-b border-line gap-6">
        {(['TASKS', 'FILES'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              'pb-3 text-sm font-semibold transition-all relative',
              activeTab === tab ? 'text-accent' : 'text-gray-400 hover:text-gray-600'
            )}
          >
            {tab === 'FILES'
              ? `Files ${projectFiles.length > 0 ? `(${projectFiles.length})` : ''}`
              : `Tasks ${projectTasks.length > 0 ? `(${projectTasks.length})` : ''}`}
            {activeTab === tab && (
              <motion.div
                layoutId="project-tab"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent rounded-full"
              />
            )}
          </button>
        ))}
      </div>

      {/* ── Content ── */}
      <div className="flex-1 min-h-0">
        <AnimatePresence mode="wait">
          {activeTab === 'TASKS' ? (
            <motion.div
              key="tasks"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="h-full overflow-x-auto custom-scrollbar pb-4"
            >
              <div className="flex gap-4 h-full min-w-[900px]">
                {COLUMNS.map(col => {
                  const colTasks = projectTasks.filter(t => t.status === col.id);
                  return (
                    <div
                      key={col.id}
                      className="flex-1 min-w-[240px] flex flex-col bg-gray-50/60 rounded-xl border border-line/60"
                    >
                      {/* Column header */}
                      <div className="px-4 py-3 flex items-center justify-between border-b border-line/60">
                        <div className="flex items-center gap-2">
                          <div className={cn('w-2 h-2 rounded-full', col.color)} />
                          <span className="text-sm font-semibold">{col.label}</span>
                          <span className="text-[10px] font-bold bg-white border border-line text-gray-500 px-1.5 py-0.5 rounded-md shadow-sm">
                            {colTasks.length}
                          </span>
                        </div>
                        {col.id === 'TODO' && (
                          <button
                            onClick={() => setShowAddTask(true)}
                            className="p-1 hover:bg-gray-200 rounded-md text-gray-400 hover:text-gray-600 transition-colors"
                          >
                            <Plus size={15} />
                          </button>
                        )}
                      </div>

                      {/* Task list */}
                      <div className="flex-1 overflow-y-auto p-3 space-y-2.5 custom-scrollbar">
                        {colTasks.map(task => (
                          <TaskCard key={task.id} task={task} users={users} />
                        ))}

                        {/* Add task inline form */}
                        {col.id === 'TODO' && showAddTask && (
                          <motion.form
                            initial={{ opacity: 0, scale: 0.97 }}
                            animate={{ opacity: 1, scale: 1 }}
                            onSubmit={handleAddTask}
                            className="bg-white border border-accent/30 rounded-xl p-4 space-y-3 shadow-md"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">New Task</span>
                              <button type="button" onClick={() => setShowAddTask(false)}>
                                <X size={14} className="text-gray-400 hover:text-gray-600" />
                              </button>
                            </div>

                            <input
                              autoFocus
                              required
                              type="text"
                              placeholder="What needs to be done?"
                              value={newTask.title}
                              onChange={e => setNewTask({ ...newTask, title: e.target.value })}
                              className="industrial-input w-full text-sm"
                            />

                            <textarea
                              placeholder="Description (optional)"
                              value={newTask.description}
                              onChange={e => setNewTask({ ...newTask, description: e.target.value })}
                              className="industrial-input w-full text-sm resize-none h-16"
                            />

                            <div className="grid grid-cols-2 gap-2">
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1">
                                  <Flag size={10} /> Priority
                                </label>
                                <select
                                  value={newTask.priority}
                                  onChange={e => setNewTask({ ...newTask, priority: e.target.value as Priority })}
                                  className="industrial-input w-full text-xs"
                                >
                                  <option value="LOW">Low</option>
                                  <option value="MEDIUM">Medium</option>
                                  <option value="HIGH">High</option>
                                </select>
                              </div>
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1">
                                  <UserIcon size={10} /> Assign
                                </label>
                                <select
                                  value={newTask.assigneeId}
                                  onChange={e => setNewTask({ ...newTask, assigneeId: e.target.value })}
                                  className="industrial-input w-full text-xs"
                                >
                                  <option value="">Unassigned</option>
                                  {users.map(u => (
                                    <option key={u.id} value={u.id}>{u.name}</option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-1">
                                <Calendar size={10} /> Due Date
                              </label>
                              <input
                                type="date"
                                value={newTask.dueDate}
                                onChange={e => setNewTask({ ...newTask, dueDate: e.target.value })}
                                className="industrial-input w-full text-xs"
                              />
                            </div>

                            <div className="flex gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => setShowAddTask(false)}
                                className="industrial-btn flex-1 text-xs py-1.5"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="industrial-btn flex-1 bg-accent text-white border-accent hover:bg-accent/90 text-xs py-1.5"
                              >
                                Add Task
                              </button>
                            </div>
                          </motion.form>
                        )}

                        {colTasks.length === 0 && !showAddTask && (
                          <div className="py-8 text-center">
                            <p className="text-xs text-gray-300">Empty</p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="files"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="h-full overflow-y-auto custom-scrollbar"
            >
              {/* Upload button */}
              <div className="flex items-center justify-between mb-5">
                <p className="text-sm text-gray-500">
                  {projectFiles.length > 0
                    ? `${projectFiles.length} file${projectFiles.length !== 1 ? 's' : ''}`
                    : 'No files yet'}
                </p>
                <div>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="industrial-btn flex items-center gap-2 text-sm disabled:opacity-50"
                  >
                    {isUploading ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Upload size={14} />
                    )}
                    {isUploading ? 'Uploading...' : 'Upload File'}
                  </button>
                </div>
              </div>

              {projectFiles.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 pb-8">
                  {projectFiles.map(file => (
                    <FilePreview key={file.id} file={file} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-24 text-gray-300 space-y-3">
                  <Upload size={48} strokeWidth={1} />
                  <div className="text-center">
                    <p className="font-semibold text-gray-400">No files yet</p>
                    <p className="text-sm">Upload files or share them via the project chat.</p>
                  </div>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="industrial-btn text-sm mt-2"
                  >
                    Upload first file
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
