import { create } from 'zustand';
import { User, Project, Task, Channel, Message } from './types';

interface AppState {
  user: User | null;
  setUser: (user: User | null) => void;
  users: User[];
  setUsers: (users: User[]) => void;
  projects: Project[];
  setProjects: (projects: Project[]) => void;
  tasks: Task[];
  setTasks: (tasks: Task[]) => void;
  channels: Channel[];
  setChannels: (channels: Channel[]) => void;
  messages: Record<string, Message[]>;
  setMessages: (channelId: string, messages: Message[]) => void;
  activeChannelId: string | null;
  setActiveChannelId: (id: string | null) => void;
  isAuthReady: boolean;
  setIsAuthReady: (ready: boolean) => void;
}

export const useStore = create<AppState>((set) => ({
  user: null,
  setUser: (user) => set({ user }),
  users: [],
  setUsers: (users) => set({ users }),
  projects: [],
  setProjects: (projects) => set({ projects }),
  tasks: [],
  setTasks: (tasks) => set({ tasks }),
  channels: [],
  setChannels: (channels) => set({ channels }),
  messages: {},
  setMessages: (channelId, messages) => 
    set((state) => ({ 
      messages: { ...state.messages, [channelId]: messages } 
    })),
  activeChannelId: null,
  setActiveChannelId: (id) => set({ activeChannelId: id }),
  isAuthReady: false,
  setIsAuthReady: (ready) => set({ isAuthReady: ready }),
}));
