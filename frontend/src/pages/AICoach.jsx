import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import GlassCard from '../components/UI/GlassCard';
import EmptyState from '../components/UI/EmptyState';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageSquare, 
  Send, 
  Sparkles, 
  Plus,
  Compass,
  Cpu,
  Brain,
  TrendingUp
} from 'lucide-react';
import toast from 'react-hot-toast';

const AICoach = () => {
  const navigate = useNavigate();
  const { twin } = useAuth();
  
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [sending, setSending] = useState(false);
  
  const chatEndRef = useRef(null);

  const loadSessions = async (selectLatest = true) => {
    try {
      setLoadingSessions(true);
      const res = await api.get('/coach/sessions');
      setSessions(res.data);
      if (selectLatest && res.data.length > 0) {
        loadSessionDetails(res.data[0].id);
      }
    } catch (err) {
      console.error("Failed to load chat sessions:", err);
      toast.error("Could not load coaching sessions.");
    } finally {
      setLoadingSessions(false);
    }
  };

  const loadSessionDetails = async (sessionId) => {
    try {
      const res = await api.get(`/coach/session/${sessionId}`);
      setActiveSession(res.data);
      setMessages(res.data.messages || []);
    } catch (err) {
      console.error("Failed to load session details:", err);
      toast.error("Failed to load conversation history.");
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  // Auto-scroll to bottom of chat on new messages or during generation
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleCreateSession = async () => {
    try {
      const res = await api.post('/coach/session');
      const newSession = res.data;
      setSessions(prev => [newSession, ...prev]);
      setActiveSession(newSession);
      setMessages(newSession.messages || []);
      toast.success("New career consulting session started.");
    } catch (err) {
      console.error("Failed to create session:", err);
      toast.error("Failed to spin up new session.");
    }
  };

  const handleSendMessage = async (textToSend) => {
    const text = textToSend || inputValue;
    if (!text || !text.trim() || !activeSession || sending) return;
    
    if (!textToSend) {
      setInputValue('');
    }

    setSending(true);
    
    // Add user message optimistically and append a model placeholder for streaming
    const userMsg = { role: 'user', content: text.trim() };
    const aiStreamingMsg = { role: 'model', content: '', isStreaming: true };
    setMessages(prev => [...prev, userMsg, aiStreamingMsg]);

    try {
      const token = localStorage.getItem('skilltwin_token');
      const response = await fetch(`/api/coach/chat/${activeSession.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({ content: text.trim() })
      });

      if (!response.ok) {
        throw new Error("Failed to stream response from career coach");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let done = false;
      let accumulated = "";

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunk = decoder.decode(value, { stream: !done });
          accumulated += chunk;
          
          // Update the streaming message in real-time
          setMessages(prev => {
            const updated = [...prev];
            const lastIdx = updated.length - 1;
            if (lastIdx >= 0 && updated[lastIdx].role === 'model' && updated[lastIdx].isStreaming) {
              updated[lastIdx] = {
                ...updated[lastIdx],
                content: accumulated
              };
            }
            return updated;
          });
        }
      }

      // Finalize message - strip the streaming flag
      setMessages(prev => {
        const updated = [...prev];
        const lastIdx = updated.length - 1;
        if (lastIdx >= 0 && updated[lastIdx].role === 'model') {
          updated[lastIdx] = {
            ...updated[lastIdx],
            isStreaming: false
          };
        }
        return updated;
      });

      // Reload sessions list in background to update names/timestamps
      loadSessions(false);

    } catch (err) {
      console.error("Streaming error:", err);
      toast.error("AI Coach failed to respond. Check backend logs.");
      
      // Update the placeholder with error text
      setMessages(prev => {
        const updated = [...prev];
        const lastIdx = updated.length - 1;
        if (lastIdx >= 0 && updated[lastIdx].role === 'model' && updated[lastIdx].isStreaming) {
          updated[lastIdx] = {
            role: 'model',
            content: "Sorry, I had trouble processing your query. Please make sure the backend is fully active.",
            isStreaming: false
          };
        }
        return updated;
      });
    } finally {
      setSending(false);
    }
  };

  const quickActionChips = [
    "Review my resume",
    "What jobs match me?",
    "Create my roadmap",
    "Prep me for an interview",
    "What skills should I learn first?"
  ];

  return (
    <div className="h-[calc(100vh-140px)] md:h-[calc(100vh-110px)] flex flex-col md:flex-row gap-6 stagger-in">
      {/* Dynamic Cursor & Scrollbar styles */}
      <style>{`
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        .blinking-cursor::after {
          content: '▋';
          display: inline-block;
          margin-left: 2px;
          animation: blink 0.8s infinite;
          color: #a78bfa;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      {/* Left Panel: Session List */}
      <div className="w-full md:w-64 shrink-0 flex flex-col gap-4">
        <button
          onClick={handleCreateSession}
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-primary to-primary-dark text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 hover:brightness-110 active:scale-98 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Chat</span>
        </button>

        <GlassCard hover={false} className="border border-white/5 p-4 flex-1 flex flex-col h-full min-h-[150px] md:min-h-[auto] overflow-hidden">
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3 px-1">Past Conversations</p>
          
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 no-scrollbar">
            {loadingSessions ? (
              <div className="text-center py-4 text-xs text-gray-500">Loading sessions...</div>
            ) : sessions.length > 0 ? (
              sessions.map((s) => {
                const isActive = activeSession && activeSession.id === s.id;
                return (
                  <div
                    key={s.id}
                    onClick={() => loadSessionDetails(s.id)}
                    className={`px-3 py-2.5 rounded-xl text-xs font-semibold cursor-pointer truncate transition-all ${
                      isActive 
                        ? 'bg-primary/20 text-white border-l-2 border-primary' 
                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {s.session_name}
                  </div>
                );
              })
            ) : (
              <div className="text-center py-6 text-xs text-gray-500">No chats yet.</div>
            )}
          </div>
        </GlassCard>
      </div>

      {/* Right Panel: Chat Window */}
      <GlassCard hover={false} className="flex-1 border border-white/5 p-0 flex flex-col justify-between overflow-hidden relative bg-black/10">
        {activeSession ? (
          <>
            {/* Session Header */}
            <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between bg-black/25 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center text-primary-light">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">{activeSession.session_name}</h4>
                  <p className="text-[10px] text-accent font-semibold uppercase tracking-wider">SkillTwin AI Coach</p>
                </div>
              </div>
            </div>

            {/* Message Bubble Stream */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4">
              <AnimatePresence initial={false}>
                {messages.map((m, idx) => {
                  const isUser = m.role === 'user';
                  const isStreaming = m.isStreaming;
                  
                  return (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        style={{
                          borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px'
                        }}
                        className={`max-w-[80%] px-4 py-3 text-sm leading-relaxed shadow-sm ${
                          isUser
                            ? 'bg-primary text-white'
                            : 'bg-zinc-900 border border-white/5 text-gray-200'
                        }`}
                      >
                        {isStreaming && !m.content ? (
                          /* Typing indicator while waiting for response */
                          <div className="flex items-center gap-1.5 py-1 px-1">
                            <span className="w-2.5 h-2.5 rounded-full bg-primary-light animate-bounce" style={{ animationDelay: '0ms' }} />
                            <span className="w-2.5 h-2.5 rounded-full bg-primary-light animate-bounce" style={{ animationDelay: '150ms' }} />
                            <span className="w-2.5 h-2.5 rounded-full bg-primary-light animate-bounce" style={{ animationDelay: '300ms' }} />
                          </div>
                        ) : (
                          /* Standard message or streaming content body */
                          <div className={isStreaming ? 'blinking-cursor' : ''}>
                            {m.content.split('\n\n').map((para, pIdx) => (
                              <p key={pIdx} className={pIdx > 0 ? 'mt-2' : ''}>
                                {para.split('\n').map((line, lIdx) => (
                                  <span key={lIdx} className="block">
                                    {line}
                                  </span>
                                ))}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
              <div ref={chatEndRef} />
            </div>

            {/* Quick Action Chips Container */}
            <div className="px-6 py-2 flex gap-2 overflow-x-auto no-scrollbar shrink-0">
              {quickActionChips.map((chip, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(chip)}
                  disabled={sending}
                  className="px-3.5 py-1.5 rounded-full border border-white/5 bg-white/5 hover:bg-primary/20 hover:border-primary/45 text-xs text-gray-300 hover:text-white transition-all whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Input Bar (Fixed at bottom of chat panel) */}
            <form
              onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
              className="p-4 border-t border-white/5 bg-black/20 flex items-center gap-3 shrink-0"
            >
              <input
                type="text"
                placeholder="Ask advice about skill paths, jobs, resume tailoring..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                disabled={sending}
                className="flex-1 glass-input py-3.5 px-4 rounded-xl text-sm"
              />
              <button
                type="submit"
                disabled={sending || !inputValue.trim()}
                className={`p-3.5 rounded-xl text-white shadow-md active:scale-95 transition-all shrink-0 cursor-pointer ${
                  !inputValue.trim()
                    ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                    : 'bg-primary shadow-[0_0_15px_rgba(83,74,183,0.75)] hover:brightness-110'
                }`}
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          /* Empty state when no conversation is selected */
          <div className="flex-1 flex items-center justify-center p-6 bg-transparent">
            <EmptyState
              title="Start Your AI Strategy Session"
              message="Have a conversation with our career coach about resume optimizations, salary negotiation, roadmaps, or interview strategies."
              actionText="Start New Chat"
              onAction={handleCreateSession}
              icon={MessageSquare}
            />
          </div>
        )}
      </GlassCard>
    </div>
  );
};

export default AICoach;
