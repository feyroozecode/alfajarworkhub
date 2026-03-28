import { useState, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { useStore } from '../store';
import { Sparkles, Loader2, X, ChevronRight, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';

export default function AISummary() {
  const { tasks, users, projects } = useStore();
  const [summary, setSummary] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const generateSummary = async () => {
    if (loading) return;
    setLoading(true);
    setError(false);

    try {
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
      if (!apiKey) {
        setError(true);
        return;
      }
      const ai = new GoogleGenAI({ apiKey });
      
      const taskContext = tasks.map(t => {
        const project = projects.find(p => p.id === t.projectId)?.name || 'Unknown';
        const assignee = users.find(u => u.id === t.assigneeId)?.name || 'Unassigned';
        return `- [${project}] ${t.title} (${t.status}) - Assigned to: ${assignee}`;
      }).join('\n');

      const userContext = users.map(u => `- ${u.name} (${u.role}) - Last seen: ${u.lastSeenAt}`).join('\n');

      const prompt = `
        You are the AlfajarWorkHub AI Assistant. 
        Analyze the current state of work at AlfajarSoft based on the following data:
        
        TASKS:
        ${taskContext}
        
        PEOPLE:
        ${userContext}
        
        Provide a concise, professional, and "natural" summary of:
        1. What is the team currently focused on?
        2. Who is doing what?
        3. Are there any potential bottlenecks or overdue items?
        4. A quick "vibe check" of the overall progress.
        
        Keep it brief and use a friendly but professional tone. Use markdown for formatting.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      setSummary(response.text || "Unable to generate summary at this time.");
    } catch (err) {
      console.error('AI Summary Error:', err);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && !summary) {
      generateSummary();
    }
  }, [isOpen]);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent/10 text-accent hover:bg-accent/20 transition-all text-xs font-semibold border border-accent/20"
      >
        <Sparkles size={14} className={loading ? "animate-spin" : ""} />
        <span>AI INSIGHTS</span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="fixed inset-0 bg-ink/10 backdrop-blur-[1px] z-40"
            />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-0 mt-2 w-80 max-h-[500px] overflow-hidden bg-white rounded-xl shadow-2xl border border-line z-50 flex flex-col"
            >
              <div className="p-4 border-b border-line flex items-center justify-between bg-gray-50/50">
                <div className="flex items-center gap-2">
                  <Sparkles size={16} className="text-accent" />
                  <h3 className="text-sm font-bold">ALFAJAR AI</h3>
                </div>
                <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-ink">
                  <X size={16} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 custom-scrollbar min-h-[100px]">
                {loading ? (
                  <div className="flex flex-col items-center justify-center py-12 space-y-4 opacity-50">
                    <Loader2 size={24} className="animate-spin text-accent" />
                    <p className="text-[10px] font-bold uppercase tracking-widest">Analyzing Work Hub...</p>
                  </div>
                ) : error ? (
                  <div className="flex flex-col items-center justify-center py-12 space-y-4 text-danger">
                    <AlertCircle size={24} />
                    <p className="text-[10px] font-bold uppercase tracking-widest">Intel Link Failure</p>
                    <button onClick={generateSummary} className="text-[10px] underline">RETRY</button>
                  </div>
                ) : (
                  <div className="prose prose-sm max-w-none prose-p:leading-relaxed prose-p:text-gray-600 prose-headings:text-ink prose-headings:font-bold prose-headings:mt-4 prose-headings:mb-2 text-sm">
                    <Markdown>{summary}</Markdown>
                  </div>
                )}
              </div>

              <div className="p-3 bg-gray-50 border-t border-line text-[9px] font-bold text-gray-400 uppercase text-center tracking-tighter">
                Powered by Gemini 3 Flash
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
