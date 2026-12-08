import React, { useState, useEffect, useRef } from 'react';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import type { AssistantSection, ChatMessage } from '../types/assistant';
import {
  Bot,
  Sparkles,
  Send,
  FileText,
  Building2,
  ArrowRight,
  User,
  Copy,
  Check,
  RotateCcw
} from 'lucide-react';

interface CareerAssistantPageProps {
  setActiveTab?: (tab: string) => void;
  initialSection?: AssistantSection;
}

const SECTION_PROMPTS: Record<AssistantSection, { title: string; subtitle: string; icon: any; suggestions: string[] }> = {
  resume_career: {
    title: 'Resume & Career Assistant',
    subtitle: 'Clear your doubts about resume creation, ATS formatting, skills, projects, and career roadmaps.',
    icon: FileText,
    suggestions: [
      'How do I optimize my resume for ATS parsers?',
      'What high-impact projects should a Software Engineer build?',
      'How should I structure my work experience using the XYZ formula?',
      'What is the recommended roadmap to become a Full Stack Developer?'
    ]
  },
  company_interview: {
    title: 'Company & Interview Assistant',
    subtitle: 'Get company insights, job requirement breakdowns, and technical & HR interview preparation.',
    icon: Building2,
    suggestions: [
      "How do I answer 'Tell me about yourself' in an interview?",
      'What are common technical interview questions for frontend roles?',
      'How should I prepare for a Google or product company interview?',
      'What are common HR behavioral questions and how should I answer them?'
    ]
  }
};

const INITIAL_MESSAGES: Record<AssistantSection, ChatMessage[]> = {
  resume_career: [
    {
      id: 'welcome-rc',
      role: 'assistant',
      content:
        "👋 Hello! I am your **Resume & Career Assistant**.\n\nI can help you:\n- Review and polish your resume sections and bullet points.\n- Optimize keywords to pass **Applicant Tracking Systems (ATS)**.\n- Decide which technical skills and projects to showcase.\n- Create a step-by-step career path and learning roadmap.\n\nAsk me anything or select a starter prompt below!",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ],
  company_interview: [
    {
      id: 'welcome-ci',
      role: 'assistant',
      content:
        "👋 Hello! I am your **Company & Interview Assistant**.\n\nI can help you:\n- Prepare for technical, coding, and system design interviews.\n- Master HR & behavioral questions using the **STAR method**.\n- Research company hiring processes, culture, and expectations.\n- Break down complex job requirements.\n\nWhat company or interview question would you like to practice today?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]
};

export const CareerAssistantPage: React.FC<CareerAssistantPageProps> = ({
  setActiveTab,
  initialSection = 'resume_career'
}) => {
  const { showToast } = useToast();

  const [activeSection, setActiveSection] = useState<AssistantSection>(() => {
    const saved = localStorage.getItem('career_assistant_active_section');
    return (saved as AssistantSection) || initialSection;
  });

  const [messages, setMessages] = useState<Record<AssistantSection, ChatMessage[]>>(() => {
    try {
      const savedRc = localStorage.getItem('career_assistant_chat_rc');
      const savedCi = localStorage.getItem('career_assistant_chat_ci');
      return {
        resume_career: savedRc ? JSON.parse(savedRc) : INITIAL_MESSAGES.resume_career,
        company_interview: savedCi ? JSON.parse(savedCi) : INITIAL_MESSAGES.company_interview
      };
    } catch {
      return INITIAL_MESSAGES;
    }
  });

  const [inputMessage, setInputMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Sync section to localStorage
  useEffect(() => {
    localStorage.setItem('career_assistant_active_section', activeSection);
  }, [activeSection]);

  // Sync messages to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('career_assistant_chat_rc', JSON.stringify(messages.resume_career));
      localStorage.setItem('career_assistant_chat_ci', JSON.stringify(messages.company_interview));
    } catch {
      // ignore
    }
  }, [messages]);

  // Scroll to bottom on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeSection, loading]);

  const currentMessages = messages[activeSection];
  const sectionConfig = SECTION_PROMPTS[activeSection];

  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputMessage).trim();
    if (!query || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    // Add user message immediately
    const updatedMessages = [...currentMessages, userMsg];
    setMessages((prev) => ({
      ...prev,
      [activeSection]: updatedMessages
    }));

    setInputMessage('');
    setLoading(true);

    try {
      // Build history excluding welcome system intro
      const historyPayload = updatedMessages
        .filter((m) => !m.id?.startsWith('welcome'))
        .slice(-8)
        .map((m) => ({
          role: m.role,
          content: m.content
        }));

      const res = await api.sendAssistantMessage({
        section: activeSection,
        message: query,
        history: historyPayload
      });

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages((prev) => ({
        ...prev,
        [activeSection]: [...prev[activeSection], assistantMsg]
      }));
    } catch (err: any) {
      showToast('error', 'Assistant Error', err.message || 'Failed to get response from AI assistant');
      const errorMsg: ChatMessage = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content:
          "⚠️ *I couldn't reach the backend server right now. Please check that the backend is running at http://127.0.0.1:8000.*",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => ({
        ...prev,
        [activeSection]: [...prev[activeSection], errorMsg]
      }));
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleClearChat = () => {
    if (window.confirm(`Clear chat history for ${sectionConfig.title}?`)) {
      setMessages((prev) => ({
        ...prev,
        [activeSection]: INITIAL_MESSAGES[activeSection]
      }));
      showToast('info', 'Chat Cleared', `${sectionConfig.title} history has been reset.`);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
    showToast('success', 'Copied to Clipboard', 'Response copied to clipboard');
  };

  // Simple Markdown-like renderer for formatted messages
  const renderMessageContent = (content: string) => {
    return (
      <div className="space-y-2 text-sm leading-relaxed whitespace-pre-wrap font-sans">
        {content.split('\n').map((line, idx) => {
          // Headers
          if (line.startsWith('### ')) {
            return (
              <h4 key={idx} className="font-bold text-base text-slate-900 dark:text-white mt-3 mb-1">
                {line.replace('### ', '')}
              </h4>
            );
          }
          if (line.startsWith('## ')) {
            return (
              <h3 key={idx} className="font-extrabold text-lg text-slate-900 dark:text-white mt-3 mb-1">
                {line.replace('## ', '')}
              </h3>
            );
          }
          // Divider
          if (line.trim() === '---') {
            return <hr key={idx} className="my-3 border-slate-200 dark:border-slate-800" />;
          }
          // Bullet points
          if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
            const item = line.trim().slice(2);
            return (
              <div key={idx} className="flex items-start gap-2 pl-2">
                <span className="text-blue-500 font-bold">•</span>
                <span dangerouslySetInnerHTML={{ __html: formatInline(item) }} />
              </div>
            );
          }
          // Numbered lists
          const numMatch = line.trim().match(/^(\d+)\.\s+(.*)/);
          if (numMatch) {
            return (
              <div key={idx} className="flex items-start gap-2 pl-2">
                <span className="text-blue-500 font-bold shrink-0">{numMatch[1]}.</span>
                <span dangerouslySetInnerHTML={{ __html: formatInline(numMatch[2]) }} />
              </div>
            );
          }
          // Regular line
          return line.trim() === '' ? (
            <div key={idx} className="h-1.5" />
          ) : (
            <p key={idx} dangerouslySetInnerHTML={{ __html: formatInline(line) }} />
          );
        })}
      </div>
    );
  };

  // Helper for bold and code tags
  const formatInline = (text: string) => {
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-slate-900 dark:text-white">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="italic text-slate-700 dark:text-slate-300">$1</em>')
      .replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-blue-600 dark:text-blue-400 font-mono text-xs">$1</code>');
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-blue-500/15 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <div className="inline-flex items-center space-x-2 bg-white/15 px-3 py-1 rounded-full text-xs font-semibold text-white backdrop-blur-md mb-2">
            <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-300" />
            <span>AI Career Assistant Studio</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Your Dedicated AI Career & Interview Coach
          </h1>
          <p className="text-sm text-blue-100 mt-1 max-w-2xl leading-relaxed">
            Switch seamlessly between Resume & Career strategy and Company & Interview preparation to elevate your career.
          </p>
        </div>

        {/* Quick jump to Resume Studio or ATS Checker */}
        {setActiveTab && (
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => setActiveTab('builder')}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-white/20 hover:bg-white/30 text-white backdrop-blur-md transition-all flex items-center space-x-1.5"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Resume Studio</span>
            </button>
            <button
              onClick={() => setActiveTab('ats')}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-white/20 hover:bg-white/30 text-white backdrop-blur-md transition-all flex items-center space-x-1.5"
            >
              <span>ATS Checker</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        )}
      </div>

      {/* TWO SECTIONS SELECTOR CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Section 1: Resume & Career Assistant */}
        <div
          onClick={() => setActiveSection('resume_career')}
          className={`cursor-pointer rounded-2xl p-5 border transition-all relative overflow-hidden flex items-start gap-4 ${
            activeSection === 'resume_career'
              ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-500 shadow-md shadow-blue-500/10 ring-2 ring-blue-500/20'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-slate-700'
          }`}
        >
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
              activeSection === 'resume_career'
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            <FileText className="w-6 h-6" />
          </div>
          <div className="flex-grow">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                1. Resume & Career Assistant
              </span>
              {activeSection === 'resume_career' && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-500 text-white">
                  Active
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
              Clear doubts about resumes, ATS scoring, skills, projects, and career roadmaps.
            </p>
          </div>
        </div>

        {/* Section 2: Company & Interview Assistant */}
        <div
          onClick={() => setActiveSection('company_interview')}
          className={`cursor-pointer rounded-2xl p-5 border transition-all relative overflow-hidden flex items-start gap-4 ${
            activeSection === 'company_interview'
              ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-indigo-500 shadow-md shadow-indigo-500/10 ring-2 ring-indigo-500/20'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-slate-700'
          }`}
        >
          <div
            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
              activeSection === 'company_interview'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
            }`}
          >
            <Building2 className="w-6 h-6" />
          </div>
          <div className="flex-grow">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
                2. Company & Interview Assistant
              </span>
              {activeSection === 'company_interview' && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-500 text-white">
                  Active
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
              Answer company-specific queries, role requirements, and technical & HR interview questions.
            </p>
          </div>
        </div>
      </div>

      {/* CHAT CONTAINER */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-lg overflow-hidden flex flex-col h-[650px]">
        {/* Chat Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <span>{sectionConfig.title}</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" title="AI Agent Online" />
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-md">
                {sectionConfig.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleClearChat}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-xs font-semibold flex items-center gap-1.5"
              title="Reset conversation"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Clear Chat</span>
            </button>
          </div>
        </div>

        {/* Messages Stream */}
        <div className="flex-grow overflow-y-auto p-4 sm:p-6 space-y-4">
          {currentMessages.map((msg, index) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id || index}
                className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
              >
                {/* Avatar */}
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 mt-1 shadow-sm ${
                    isUser
                      ? 'bg-blue-600 text-white'
                      : 'bg-gradient-to-tr from-indigo-600 to-purple-600 text-white'
                  }`}
                >
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                {/* Message Bubble */}
                <div className={`max-w-[85%] sm:max-w-[75%] space-y-1 ${isUser ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`p-4 rounded-2xl shadow-sm text-sm ${
                      isUser
                        ? 'bg-blue-600 text-white rounded-tr-none'
                        : 'bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700/80 rounded-tl-none'
                    }`}
                  >
                    {isUser ? <p className="whitespace-pre-wrap">{msg.content}</p> : renderMessageContent(msg.content)}
                  </div>

                  <div className={`flex items-center gap-2 px-1 text-[11px] text-slate-400 ${isUser ? 'justify-end' : 'justify-start'}`}>
                    {msg.timestamp && <span>{msg.timestamp}</span>}
                    {!isUser && (
                      <button
                        onClick={() => handleCopy(msg.content, msg.id || `${index}`)}
                        className="hover:text-slate-600 dark:hover:text-slate-200 transition-colors inline-flex items-center gap-1"
                        title="Copy to clipboard"
                      >
                        {copiedId === (msg.id || `${index}`) ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-500" />
                            <span className="text-emerald-500">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Loading Indicator */}
          {loading && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center shrink-0 mt-1 shadow-sm">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-2xl rounded-tl-none border border-slate-200 dark:border-slate-700 shadow-sm">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 rounded-full bg-indigo-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 rounded-full bg-purple-500 animate-bounce" style={{ animationDelay: '300ms' }} />
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium pl-1">
                    AI is thinking...
                  </span>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Starter Suggestion Chips */}
        <div className="px-4 py-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="text-xs font-bold text-slate-500 flex items-center gap-1 shrink-0">
              <Sparkles className="w-3 h-3 text-amber-500" />
              Try asking:
            </span>
            {sectionConfig.suggestions.map((prompt, i) => (
              <button
                key={i}
                onClick={() => handleSendMessage(prompt)}
                disabled={loading}
                className="px-3 py-1.5 rounded-xl text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-blue-500 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors shrink-0 disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex items-end gap-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-2 focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-transparent transition-all">
            <textarea
              ref={inputRef}
              rows={2}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading}
              placeholder={
                activeSection === 'resume_career'
                  ? 'Ask about resume bullet points, ATS keywords, portfolio projects, or career roadmaps...'
                  : 'Ask about company interview questions, technical topics, HR questions, or job requirements...'
              }
              className="flex-grow bg-transparent resize-none px-3 py-1 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
            />
            <button
              onClick={() => handleSendMessage()}
              disabled={!inputMessage.trim() || loading}
              className="p-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white shadow-md shadow-blue-500/20 transition-all shrink-0"
              title="Send message (Enter)"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400 px-2 mt-2">
            <span>Press <strong>Enter</strong> to send, <strong>Shift+Enter</strong> for newline</span>
            <span>Section: <strong>{sectionConfig.title}</strong></span>
          </div>
        </div>
      </div>

    </div>
  );
};
