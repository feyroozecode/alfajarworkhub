export type Role = 'ADMIN' | 'MEMBER';
export type ProjectStatus = 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'ARCHIVED';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'REVIEW' | 'DONE';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH';
export type ChannelType = 'PROJECT' | 'GENERAL' | 'DIRECT';

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  role: Role;
  isActive: boolean;
  lastSeenAt?: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  color: string;
  clientName?: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: Priority;
  position: number;
  dueDate?: string;
  projectId: string;
  assigneeId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Channel {
  id: string;
  name: string;
  type: ChannelType;
  projectId?: string;
  createdAt: string;
}

export interface Message {
  id: string;
  text: string;
  channelId: string;
  senderId: string;
  senderName: string;
  attachmentIds?: string[];
  createdAt: any; // Using any for Firestore timestamp
}

export interface FileMetadata {
  id: string;
  name: string;
  originalName: string;
  mimeType: string;
  size: number;
  path: string;
  clientVisible: boolean;
  projectId?: string;
  uploaderId: string;
  messageId?: string;
  createdAt: string;
}

export interface ClientPortal {
  id: string;
  token: string;
  enabled: boolean;
  showTasks: boolean;
  showFiles: boolean;
  welcomeMessage?: string;
  projectId: string;
}
