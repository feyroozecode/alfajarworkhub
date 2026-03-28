import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot, collection, query, orderBy, addDoc, serverTimestamp, getDocs, where } from 'firebase/firestore';
import { auth, db } from './firebase';
import { useStore } from './store';
import { signOut } from 'firebase/auth';

import Auth from './components/Auth';
import Sidebar from './components/Sidebar';
import ChatPanel from './components/ChatPanel';
import Dashboard from './views/Dashboard';
import Projects from './views/Projects';
import MyTasks from './views/MyTasks';
import ProjectDetail from './views/ProjectDetail';
import Settings from './views/Settings';
import { Toaster } from 'sonner';
import { motion, AnimatePresence } from 'motion/react';
import AISummary from './components/AISummary';
import { MessageSquare, Bell, ChevronRight, Search, LogOut } from 'lucide-react';

// ─── Authenticated Layout ────────────────────────────────────────────────────

function AppLayout() {
  const { user, projects } = useStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [chatOpen, setChatOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const getTitle = () => {
    const p = location.pathname;
    if (p === '/' || p === '/dashboard') return 'Dashboard';
    if (p === '/projects') return 'Projects';
    if (p === '/my-tasks') return 'My Tasks';
    if (p === '/settings') return 'Settings';
    if (p.startsWith('/projects/')) {
      const id = p.split('/')[2];
      return projects.find(pr => pr.id === id)?.name || 'Project';
    }
    return 'WorkHub';
  };

  return (
    <div className="h-screen flex bg-bg overflow-hidden selection:bg-accent/30">
      <Sidebar />

      <main className="flex-1 flex flex-col min-w-0 relative">
        {/* ── Header ── */}
        <header className="h-14 border-b border-line flex items-center justify-between px-6 bg-white z-10 gap-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <span className="text-gray-400 text-xs">AlfajarSoft</span>
            <ChevronRight size={14} className="text-gray-300" />
            <span>{getTitle()}</span>
          </div>

          <div className="flex-1 max-w-sm mx-4 hidden md:block">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                type="text"
                placeholder="Search tasks, projects..."
                className="industrial-input w-full pl-9 py-1.5 text-sm bg-gray-50 focus:bg-white"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <AISummary />
            <button
              onClick={() => setChatOpen(o => !o)}
              className={`relative p-2 rounded-lg transition-all ${chatOpen ? 'bg-accent text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
            >
              <MessageSquare size={17} />
            </button>
            <div
              className="flex items-center gap-2 cursor-pointer group"
              onClick={() => navigate('/settings')}
            >
              <div className="w-8 h-8 rounded-full bg-accent text-white flex items-center justify-center text-xs font-bold shadow-sm">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        {/* ── Page content ── */}
        <div className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="p-6 md:p-8 h-full"
            >
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/projects" element={<Projects />} />
                <Route path="/projects/:id" element={<ProjectDetail />} />
                <Route path="/my-tasks" element={<MyTasks />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* ── Collapsible Chat Panel ── */}
      <AnimatePresence>
        {chatOpen && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 320, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className="overflow-hidden flex-shrink-0"
          >
            <ChatPanel />
          </motion.div>
        )}
      </AnimatePresence>

      <Toaster position="bottom-right" />
    </div>
  );
}

// ─── Data Bootstrap ──────────────────────────────────────────────────────────

function DataBootstrap({ children }: { children: React.ReactNode }) {
  const { user, setProjects, setTasks, setChannels, setUsers } = useStore();

  useEffect(() => {
    if (!user) return;

    // All projects
    const unsubProjects = onSnapshot(
      query(collection(db, 'projects'), orderBy('createdAt', 'desc')),
      snap => setProjects(snap.docs.map(d => ({ id: d.id, ...d.data() })) as any)
    );

    // All tasks (not just mine — needed for kanban boards)
    const unsubTasks = onSnapshot(
      query(collection(db, 'tasks'), orderBy('createdAt', 'desc')),
      snap => setTasks(snap.docs.map(d => ({ id: d.id, ...d.data() })) as any)
    );

    // Channels
    const unsubChannels = onSnapshot(
      query(collection(db, 'channels'), orderBy('createdAt', 'desc')),
      snap => setChannels(snap.docs.map(d => ({ id: d.id, ...d.data() })) as any)
    );

    // All users
    const unsubUsers = onSnapshot(
      query(collection(db, 'users')),
      snap => setUsers(snap.docs.map(d => ({ id: d.id, ...d.data() })) as any)
    );

    // Seed #general channel if none exists
    getDocs(query(collection(db, 'channels'), where('type', '==', 'GENERAL'))).then(snap => {
      if (snap.empty) {
        addDoc(collection(db, 'channels'), {
          name: 'general',
          type: 'GENERAL',
          createdAt: serverTimestamp(),
        });
      }
    });

    return () => {
      unsubProjects();
      unsubTasks();
      unsubChannels();
      unsubUsers();
    };
  }, [user]);

  return <>{children}</>;
}

// ─── Root ────────────────────────────────────────────────────────────────────

export default function App() {
  const { user, setUser, isAuthReady, setIsAuthReady } = useStore();

  useEffect(() => {
    let unsubUser: (() => void) | undefined;

    const unsubAuth = onAuthStateChanged(auth, firebaseUser => {
      if (unsubUser) unsubUser();

      if (firebaseUser) {
        unsubUser = onSnapshot(doc(db, 'users', firebaseUser.uid), snap => {
          setUser(snap.exists() ? ({ id: snap.id, ...snap.data() } as any) : null);
          setIsAuthReady(true);
        }, () => setIsAuthReady(true));
      } else {
        setUser(null);
        setIsAuthReady(true);
      }
    });

    return () => {
      unsubAuth();
      if (unsubUser) unsubUser();
    };
  }, []);

  if (!isAuthReady) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-white font-bold text-lg shadow-md">A</div>
          <div className="text-xs text-gray-400 animate-pulse">Loading WorkHub...</div>
        </div>
      </div>
    );
  }

  if (!user) return <Auth />;

  return (
    <BrowserRouter>
      <DataBootstrap>
        <AppLayout />
      </DataBootstrap>
    </BrowserRouter>
  );
}
