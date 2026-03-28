import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../store';
import { db, storage } from '../firebase';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  serverTimestamp,
  where,
  getDocs
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Send, Hash, Paperclip, Image as ImageIcon, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';
import { toast } from 'sonner';
import FilePreview from './FilePreview';
import { FileMetadata } from '../types';

export default function ChatPanel() {
  const { user, channels, activeChannelId, setActiveChannelId, messages, setMessages } = useStore();
  const [inputText, setInputText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [fileMetadata, setFileMetadata] = useState<Record<string, FileMetadata>>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!activeChannelId) return;

    const q = query(
      collection(db, 'channels', activeChannelId, 'messages'),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as any[];
      setMessages(activeChannelId, msgs);

      // Fetch file metadata for attachments
      const allAttachmentIds = msgs.flatMap(m => m.attachmentIds || []);
      const newAttachmentIds = allAttachmentIds.filter(id => !fileMetadata[id]);

      if (newAttachmentIds.length > 0) {
        // Firestore 'in' query limit is 10, so we might need to chunk if there are many
        // For simplicity, we'll fetch them individually or in small batches
        const filesRef = collection(db, 'files');
        const qFiles = query(filesRef, where('id', 'in', newAttachmentIds.slice(0, 10)));
        const filesSnap = await getDocs(qFiles);
        const newMeta: Record<string, FileMetadata> = {};
        filesSnap.docs.forEach(doc => {
          newMeta[doc.id] = { id: doc.id, ...doc.data() } as FileMetadata;
        });
        setFileMetadata(prev => ({ ...prev, ...newMeta }));
      }
    });

    return () => unsubscribe();
  }, [activeChannelId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, activeChannelId]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeChannelId || !user) return;

    try {
      await addDoc(collection(db, 'channels', activeChannelId, 'messages'), {
        text: inputText,
        senderId: user.id,
        senderName: user.name,
        createdAt: serverTimestamp(),
      });
      setInputText('');
    } catch (err) {
      console.error('Error sending message:', err);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeChannelId || !user) return;

    setIsUploading(true);
    try {
      const fileId = crypto.randomUUID();
      const path = `files/${activeChannelId}/${fileId}_${file.name}`;
      const fileRef = ref(storage, path);

      await uploadBytes(fileRef, file);
      
      const channel = channels.find(c => c.id === activeChannelId);
      
      const metadata: Omit<FileMetadata, 'id'> = {
        name: fileId,
        originalName: file.name,
        mimeType: file.type,
        size: file.size,
        path: path,
        clientVisible: true,
        uploaderId: user.id,
        projectId: channel?.projectId,
        createdAt: new Date().toISOString(),
      };

      const docRef = await addDoc(collection(db, 'files'), {
        ...metadata,
        id: fileId // Store ID explicitly for easy querying
      });

      await addDoc(collection(db, 'channels', activeChannelId, 'messages'), {
        text: `Shared a file: ${file.name}`,
        senderId: user.id,
        senderName: user.name,
        attachmentIds: [fileId],
        createdAt: serverTimestamp(),
      });

      toast.success('File uploaded');
    } catch (err) {
      console.error('Upload error:', err);
      toast.error('Failed to upload file');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const currentMessages = activeChannelId ? messages[activeChannelId] || [] : [];

  return (
    <div className="w-80 h-full border-l border-line flex flex-col bg-white shadow-sm">
      <div className="p-4 border-b border-line flex items-center justify-between bg-gray-50/50">
        <div className="flex items-center gap-2">
          <Hash size={16} className="text-gray-400" />
          <h2 className="text-sm font-bold tracking-tight">Communications</h2>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-success shadow-sm shadow-success/20" />
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Live</span>
        </div>
      </div>

      <div className="flex-1 flex flex-col min-h-0">
        <div className="p-2 border-b border-line bg-gray-50 overflow-x-auto custom-scrollbar">
          <div className="flex gap-1.5">
            {channels.map(channel => (
              <button
                key={channel.id}
                onClick={() => setActiveChannelId(channel.id)}
                className={cn(
                  "flex-shrink-0 px-3 py-1.5 text-[10px] font-bold uppercase rounded-lg transition-all border",
                  activeChannelId === channel.id 
                    ? "bg-accent text-white border-accent shadow-sm" 
                    : "bg-white text-gray-500 border-line hover:bg-gray-100"
                )}
              >
                {channel.type === 'DIRECT' ? '@' : '#'} {channel.name}
              </button>
            ))}
          </div>
        </div>

        <div 
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-4 space-y-6 custom-scrollbar"
        >
          {activeChannelId ? (
            currentMessages.map((msg, i) => {
              const isMe = msg.senderId === user?.id;
              const showHeader = i === 0 || currentMessages[i-1].senderId !== msg.senderId;

              return (
                <div key={msg.id} className={cn("flex flex-col", isMe ? "items-end" : "items-start")}>
                  {showHeader && (
                    <div className={cn("flex items-center gap-2 mb-1.5", isMe ? "flex-row-reverse" : "flex-row")}>
                      <div className="w-6 h-6 rounded-lg bg-gray-100 flex items-center justify-center text-[10px] font-bold text-gray-600 border border-line">
                        {msg.senderName.charAt(0)}
                      </div>
                      <span className="text-[10px] font-bold text-gray-400">{msg.senderName}</span>
                      <span className="text-[9px] text-gray-300">
                        {msg.createdAt?.seconds ? format(new Date(msg.createdAt.seconds * 1000), 'HH:mm') : '...'}
                      </span>
                    </div>
                  )}
                  <div className={cn(
                    "px-4 py-2.5 rounded-2xl text-sm shadow-sm max-w-[90%] space-y-2",
                    isMe 
                      ? "bg-accent text-white rounded-tr-none" 
                      : "bg-gray-100 text-gray-800 rounded-tl-none border border-line/50"
                  )}>
                    <div className="leading-relaxed">{msg.text}</div>
                    {msg.attachmentIds?.map(id => (
                      fileMetadata[id] && (
                        <FilePreview 
                          key={id} 
                          file={fileMetadata[id]} 
                          className="w-full mt-2 rounded-xl overflow-hidden border border-white/20" 
                        />
                      )
                    ))}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-gray-300 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center border border-line">
                <Hash size={32} strokeWidth={1.5} />
              </div>
              <div>
                <p className="font-bold text-gray-400">Select a channel</p>
                <p className="text-[10px] uppercase tracking-widest">to begin transmission</p>
              </div>
            </div>
          )}
        </div>

        {activeChannelId && (
          <div className="p-4 border-t border-line bg-white">
            <form onSubmit={handleSendMessage} className="space-y-3">
              <div className="relative">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Type a message..."
                  className="industrial-input w-full pr-12 py-3 rounded-xl bg-gray-50 border-line focus:bg-white transition-all"
                />
                <button 
                  type="submit"
                  disabled={isUploading || !inputText.trim()}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-accent text-white flex items-center justify-center hover:bg-accent/90 transition-all disabled:opacity-30 disabled:grayscale shadow-sm"
                >
                  {isUploading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                </button>
              </div>
              <div className="flex items-center gap-4 px-1">
                <input 
                  type="file" 
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <button 
                  type="button" 
                  onClick={() => fileInputRef.current?.click()}
                  className="text-gray-400 hover:text-accent transition-colors flex items-center gap-1.5"
                >
                  <Paperclip size={16} />
                  <span className="text-[10px] font-bold uppercase tracking-widest">Attach</span>
                </button>
                <button 
                  type="button" 
                  onClick={() => fileInputRef.current?.click()}
                  className="text-gray-400 hover:text-accent transition-colors flex items-center gap-1.5"
                >
                  <ImageIcon size={16} />
                  <span className="text-[10px] font-bold uppercase tracking-widest">Image</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
