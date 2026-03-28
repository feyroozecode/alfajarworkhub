import React, { useState, useEffect } from 'react';
import { FileMetadata } from '../types';
import { storage } from '../firebase';
import { ref, getDownloadURL } from 'firebase/storage';
import { FileText, File as FileIcon, FileImage, FileCode, ExternalLink, AlertCircle } from 'lucide-react';

interface FilePreviewProps {
  file: FileMetadata;
  className?: string;
  key?: string | number;
}

export default function FilePreview({ file, className }: FilePreviewProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [textSnippet, setTextSnippet] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchUrl = async () => {
      try {
        const fileRef = ref(storage, file.path);
        const downloadUrl = await getDownloadURL(fileRef);
        setUrl(downloadUrl);

        if (file.mimeType.startsWith('text/')) {
          const response = await fetch(downloadUrl);
          const text = await response.text();
          setTextSnippet(text.slice(0, 150) + (text.length > 150 ? '...' : ''));
        }
      } catch (err) {
        console.error('Error fetching file preview:', err);
        setError(true);
      }
    };

    fetchUrl();
  }, [file]);

  const isImage = file.mimeType.startsWith('image/');
  const isText = file.mimeType.startsWith('text/');
  const isPdf = file.mimeType === 'application/pdf';

  if (error) {
    return (
      <div className={`flex items-center gap-2 p-2 border border-line/20 bg-danger/5 text-danger font-mono text-[10px] ${className}`}>
        <AlertCircle size={14} /> ERROR LOADING PREVIEW
      </div>
    );
  }

  return (
    <div className={`group relative industrial-card overflow-hidden bg-white/5 hover:border-accent transition-all ${className}`}>
      {isImage && url ? (
        <div className="aspect-video w-full overflow-hidden bg-ink/20">
          <img 
            src={url} 
            alt={file.originalName} 
            className="w-full h-full object-cover transition-transform group-hover:scale-105"
            referrerPolicy="no-referrer"
          />
        </div>
      ) : isText && textSnippet ? (
        <div className="p-3 aspect-video overflow-hidden bg-ink/5 border-b border-line/10">
          <pre className="font-mono text-[8px] opacity-60 whitespace-pre-wrap break-all">
            {textSnippet}
          </pre>
        </div>
      ) : (
        <div className="aspect-video w-full flex items-center justify-center bg-ink/5 border-b border-line/10">
          {isPdf ? <FileText size={32} className="text-danger opacity-50" /> :
           isImage ? <FileImage size={32} className="opacity-50" /> :
           isText ? <FileCode size={32} className="opacity-50" /> :
           <FileIcon size={32} className="opacity-50" />}
        </div>
      )}

      <div className="p-2 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase truncate flex-1 tracking-tight">
            {file.originalName}
          </span>
          {url && (
            <a 
              href={url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="opacity-0 group-hover:opacity-100 transition-opacity hover:text-accent"
            >
              <ExternalLink size={12} />
            </a>
          )}
        </div>
        <div className="flex items-center justify-between font-mono text-[8px] opacity-40 uppercase tracking-widest">
          <span>{(file.size / 1024).toFixed(1)} KB</span>
          <span>{file.mimeType.split('/')[1]}</span>
        </div>
      </div>
    </div>
  );
}
