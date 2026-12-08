import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import type { Resume, InterviewGenerateResponse, InterviewQuestion, InterviewFeedbackResponse } from '../types/resume';
import {
  BrainCircuit,
  Sparkles,
  CheckCircle2,
  HelpCircle,
  Briefcase,
  RefreshCw,
  Download,
  Copy,
  Eye,
  EyeOff,
  Search,
  BookOpen,
  Award,
  ArrowRight,
  FileText,
  Mic,
  MicOff,
  AlertCircle,
  Lightbulb,
  MessageSquare
} from 'lucide-react';

interface InterviewPageProps {
  setActiveTab?: (tab: string) => void;
}

type RecordingState = 'idle' | 'listening' | 'stopped';

export const InterviewPage: React.FC<InterviewPageProps> = ({ setActiveTab }) => {
  const { showToast } = useToast();

  // Setup state
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<number | null>(null);
  const [targetRole, setTargetRole] = useState<string>('');
  const [difficulty, setDifficulty] = useState<string>('Medium');
  
  // UI & Loading state
  const [loadingResumes, setLoadingResumes] = useState<boolean>(true);
  const [generating, setGenerating] = useState<boolean>(false);

  // Result state
  const [interviewData, setInterviewData] = useState<InterviewGenerateResponse | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Interactive user responses & revealed model answers
  const [userTextAnswers, setUserTextAnswers] = useState<Record<string, string>>({});
  const [revealedExplanations, setRevealedExplanations] = useState<Record<string, boolean>>({});

  // Voice recording state
  const [activeRecordingId, setActiveRecordingId] = useState<string | null>(null);
  const [recordingStates, setRecordingStates] = useState<Record<string, RecordingState>>({});
  const [speechErrors, setSpeechErrors] = useState<Record<string, string>>({});
  const recognitionRef = useRef<any>(null);
  const baseTranscriptRef = useRef<string>('');

  // Feedback state
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);
  const [answerFeedbacks, setAnswerFeedbacks] = useState<Record<string, InterviewFeedbackResponse>>({});
  const [feedbackErrors, setFeedbackErrors] = useState<Record<string, string>>({});

  // Fetch resumes on mount
  useEffect(() => {
    const fetchUserResumes = async () => {
      try {
        setLoadingResumes(true);
        const data = await api.getResumes();
        setResumes(data);
        if (data.length > 0) {
          setSelectedResumeId(data[0].id);
          setTargetRole(data[0].target_role || 'Software Engineer');
        }
      } catch (err: any) {
        showToast('error', 'Load Failed', err.message || 'Failed to load resumes');
      } finally {
        setLoadingResumes(false);
      }
    };

    fetchUserResumes();
  }, []);

  // Cleanup speech recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {
          // ignore
        }
      }
    };
  }, []);

  // Update target role when resume selection changes
  const handleResumeSelect = (id: number) => {
    setSelectedResumeId(id);
    const chosen = resumes.find(r => r.id === id);
    if (chosen && chosen.target_role) {
      setTargetRole(chosen.target_role);
    }
  };

  // Generate Interview Questions
  const handleGenerateInterview = async () => {
    if (!selectedResumeId) {
      showToast('warning', 'Resume Required', 'Please select a resume to generate questions from');
      return;
    }

    // Stop any active voice recording before generating
    if (activeRecordingId) {
      stopRecording(activeRecordingId);
    }

    try {
      setGenerating(true);
      const result = await api.generateInterviewQuestions(
        selectedResumeId,
        targetRole,
        difficulty
      );
      setInterviewData(result);
      setActiveCategory('All');
      setUserTextAnswers({});
      setRevealedExplanations({});
      setAnswerFeedbacks({});
      setFeedbackErrors({});
      setSpeechErrors({});
      setRecordingStates({});
      showToast('success', 'Questions Generated', 'Successfully generated 20 personalized interview questions!');
    } catch (err: any) {
      showToast('error', 'Generation Failed', err.message || 'Failed to generate interview questions');
    } finally {
      setGenerating(false);
    }
  };

  // Toggle explanation/model answer visibility
  const toggleExplanation = (questionId: string) => {
    setRevealedExplanations(prev => ({
      ...prev,
      [questionId]: !prev[questionId]
    }));
  };

  // Handle Text Answer Change
  const handleTextAnswerChange = (questionId: string, text: string) => {
    setUserTextAnswers(prev => ({
      ...prev,
      [questionId]: text
    }));
  };

  // -------------------------------------------------------------
  // Web Speech API Voice Answering
  // -------------------------------------------------------------
  const startRecording = (questionId: string) => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      const msg = 'Web Speech API is not supported in this browser. Please use Google Chrome or Microsoft Edge to record voice answers.';
      setSpeechErrors(prev => ({ ...prev, [questionId]: msg }));
      showToast('error', 'Browser Unsupported', msg);
      return;
    }

    // Stop any currently running recording on another question
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // ignore
      }
      recognitionRef.current = null;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-IN';

      // Keep existing text in textarea so speech appends cleanly
      const existingText = userTextAnswers[questionId] || '';
      baseTranscriptRef.current = existingText;

      recognition.onstart = () => {
        setActiveRecordingId(questionId);
        setRecordingStates(prev => ({ ...prev, [questionId]: 'listening' }));
        setSpeechErrors(prev => {
          const next = { ...prev };
          delete next[questionId];
          return next;
        });
      };

      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = 0; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript + ' ';
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        const prefix = baseTranscriptRef.current ? baseTranscriptRef.current.trim() + ' ' : '';
        const updatedText = (prefix + finalTranscript + interimTranscript).trimStart();

        setUserTextAnswers(prev => ({
          ...prev,
          [questionId]: updatedText
        }));
      };

      recognition.onerror = (event: any) => {
        if (event.error === 'not-allowed') {
          const msg = 'Microphone permission was denied. Please allow microphone access in your browser settings to record answers.';
          setSpeechErrors(prev => ({ ...prev, [questionId]: msg }));
          showToast('error', 'Microphone Denied', msg);
          setRecordingStates(prev => ({ ...prev, [questionId]: 'stopped' }));
        } else if (event.error === 'no-speech') {
          // No speech detected, not fatal
        } else {
          const msg = `Speech recognition error: ${event.error}`;
          setSpeechErrors(prev => ({ ...prev, [questionId]: msg }));
          showToast('error', 'Speech Error', msg);
          setRecordingStates(prev => ({ ...prev, [questionId]: 'stopped' }));
        }
      };

      recognition.onend = () => {
        setActiveRecordingId(null);
        setRecordingStates(prev => ({
          ...prev,
          [questionId]: 'stopped'
        }));
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err: any) {
      const msg = err.message || 'Failed to start microphone recording.';
      setSpeechErrors(prev => ({ ...prev, [questionId]: msg }));
      showToast('error', 'Recording Error', msg);
      setRecordingStates(prev => ({ ...prev, [questionId]: 'idle' }));
    }
  };

  const stopRecording = (questionId: string) => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        // ignore
      }
      recognitionRef.current = null;
    }
    setActiveRecordingId(null);
    setRecordingStates(prev => ({ ...prev, [questionId]: 'stopped' }));
  };

  const toggleRecording = (questionId: string) => {
    const currentState = recordingStates[questionId] || 'idle';
    if (currentState === 'listening') {
      stopRecording(questionId);
    } else {
      startRecording(questionId);
    }
  };

  // -------------------------------------------------------------
  // AI Feedback Evaluation
  // -------------------------------------------------------------
  const handleGetFeedback = async (question: InterviewQuestion) => {
    const answer = (userTextAnswers[question.id] || '').trim();
    if (!answer) {
      showToast('warning', 'Answer Required', 'Please speak or type your answer before requesting AI feedback.');
      return;
    }

    // Stop recording if active on this question
    if (activeRecordingId === question.id) {
      stopRecording(question.id);
    }

    try {
      setEvaluatingId(question.id);
      setFeedbackErrors(prev => {
        const next = { ...prev };
        delete next[question.id];
        return next;
      });

      const response = await api.evaluateInterviewAnswer({
        question_id: question.id,
        question: question.question,
        user_answer: answer,
        category: question.category,
        difficulty: question.difficulty,
        skill_tag: question.skill_tag,
        model_answer: question.model_answer || question.explanation
      });

      setAnswerFeedbacks(prev => ({
        ...prev,
        [question.id]: response
      }));
      showToast('success', 'Feedback Ready', `Scored ${response.score}/10 on Question ${question.id.replace('q_', '')}!`);
    } catch (err: any) {
      const errorMsg = err.message || 'Failed to generate feedback for this answer.';
      setFeedbackErrors(prev => ({
        ...prev,
        [question.id]: errorMsg
      }));
      showToast('error', 'Feedback Failed', errorMsg);
    } finally {
      setEvaluatingId(null);
    }
  };

  // Copy interview questions as markdown
  const handleCopyMarkdown = () => {
    if (!interviewData) return;
    let md = `# Personalized Interview Questions: ${interviewData.target_role}\n`;
    md += `Resume: ${interviewData.resume_title} | Difficulty: ${interviewData.difficulty}\n\n`;

    interviewData.questions.forEach((q, idx) => {
      md += `### ${idx + 1}. [${q.category}] ${q.question}\n`;
      md += `**Tied To:** ${q.skill_tag} | **Difficulty:** ${q.difficulty}\n\n`;
      if (userTextAnswers[q.id]) {
        md += `**My Answer:**\n${userTextAnswers[q.id]}\n\n`;
      }
      if (answerFeedbacks[q.id]) {
        const fb = answerFeedbacks[q.id];
        md += `**AI Score:** ${fb.score}/10\n`;
        if (fb.filler_word_count) {
          md += `**Filler Words:** ${fb.filler_word_count.total} (um: ${fb.filler_word_count.um}, uh: ${fb.filler_word_count.uh}, like: ${fb.filler_word_count.like})\n`;
        }
        md += `**What Was Good:** ${fb.what_was_good}\n`;
        md += `**What Was Missing:** ${fb.what_was_missing}\n`;
        md += `**Improved Sentence:** ${fb.improved_sentence}\n\n`;
      }
      md += `**Model Answer & Explanation:**\n${q.model_answer || q.explanation}\n\n---\n\n`;
    });

    navigator.clipboard.writeText(md);
    showToast('success', 'Copied to Clipboard', 'Interview set copied to clipboard as Markdown!');
  };

  // Export interview questions as JSON
  const handleExportJson = () => {
    if (!interviewData) return;
    const exportPayload = {
      ...interviewData,
      user_answers: userTextAnswers,
      ai_feedbacks: answerFeedbacks
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `interview_questions_${interviewData.target_role.replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('success', 'Exported JSON', 'Interview JSON file downloaded!');
  };

  // Dynamically build category filter chips from returned questions
  const dynamicCategories = useMemo(() => {
    if (!interviewData?.questions) return ['All'];
    const unique = Array.from(new Set(interviewData.questions.map(q => q.category).filter(Boolean)));
    return ['All', ...unique];
  }, [interviewData]);

  // Filtered Questions
  const filteredQuestions = interviewData?.questions.filter(q => {
    const categoryMatch = activeCategory === 'All' || q.category === activeCategory;
    const queryMatch = !searchQuery || 
      q.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
      q.skill_tag.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (q.model_answer && q.model_answer.toLowerCase().includes(searchQuery.toLowerCase()));
    return categoryMatch && queryMatch;
  }) || [];

  // Helper badge color by Category
  const getCategoryBadge = (cat: string) => {
    const hash = cat.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const palettes = [
      'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
      'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
      'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
      'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
      'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
      'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20',
    ];
    return palettes[hash % palettes.length];
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header Title Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25">
                <BrainCircuit className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                  AI Interview Prep Studio
                  <span className="text-xs px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 font-semibold">
                    20-Question Prep Studio
                  </span>
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Generate 20 personalized questions grounded strictly in your resume & target role with real-time speech practice.
                </p>
              </div>
            </div>
          </div>

          {interviewData && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyMarkdown}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <Copy className="w-4 h-4 text-indigo-500" />
                <span>Copy Markdown</span>
              </button>
              <button
                onClick={handleExportJson}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <Download className="w-4 h-4 text-blue-500" />
                <span>Export JSON</span>
              </button>
              <button
                onClick={() => setInterviewData(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5 transition-colors shadow-md shadow-indigo-500/20"
              >
                <RefreshCw className="w-4 h-4" />
                <span>New Session</span>
              </button>
            </div>
          )}
        </div>

        {/* STEP 1: CONFIGURATION CARD */}
        {!interviewData ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
            {/* Background Glow Effect */}
            <div className="absolute -top-24 -right-24 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 space-y-6">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-500" />
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Configure Your Interview Generator
                </h2>
              </div>

              {loadingResumes ? (
                <div className="flex justify-center items-center py-12 text-slate-500 space-x-3">
                  <RefreshCw className="w-5 h-5 animate-spin text-indigo-500" />
                  <span>Loading your saved resumes...</span>
                </div>
              ) : resumes.length === 0 ? (
                <div className="text-center py-12 space-y-4">
                  <div className="w-16 h-16 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto">
                    <FileText className="w-8 h-8" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">No Resumes Found</h3>
                  <p className="text-sm text-slate-500 max-w-md mx-auto">
                    You haven't created any resumes yet. Create a resume in the Resume Studio first to generate personalized interview questions.
                  </p>
                  {setActiveTab && (
                    <button
                      onClick={() => setActiveTab('builder')}
                      className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-lg shadow-indigo-500/25 transition-all inline-flex items-center gap-2"
                    >
                      Go to Resume Studio
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  
                  {/* Select Resume */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-indigo-500" />
                      1. Select Resume
                    </label>
                    <select
                      value={selectedResumeId || ''}
                      onChange={(e) => handleResumeSelect(Number(e.target.value))}
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-colors"
                    >
                      {resumes.map(r => (
                        <option key={r.id} value={r.id}>
                          {r.title} {r.target_role ? `(${r.target_role})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Target Job Role */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Briefcase className="w-4 h-4 text-blue-500" />
                      2. Target Job Role
                    </label>
                    <input
                      type="text"
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      placeholder="e.g. Senior Full Stack Engineer"
                      className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-colors"
                    />
                  </div>

                  {/* Difficulty Selector */}
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-amber-500" />
                      3. Target Difficulty
                    </label>
                    <div className="grid grid-cols-4 gap-1.5 bg-slate-100 dark:bg-slate-950 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800">
                      {['Easy', 'Medium', 'Hard', 'Mixed'].map((diff) => (
                        <button
                          key={diff}
                          onClick={() => setDifficulty(diff)}
                          className={`py-2 rounded-xl text-xs font-bold transition-all ${
                            difficulty === diff
                              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {diff}
                        </button>
                      ))}
                    </div>
                  </div>

                </div>
              )}

              {/* Dynamic Generation Overview */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mb-3">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                    Generation Structure (Exactly 20 Questions)
                  </p>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                    Dynamic AI Skill & Role Mix
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-2xl border border-purple-500/20 bg-purple-500/5 text-slate-700 dark:text-slate-300 space-y-1">
                    <div className="flex items-center gap-2 font-bold text-purple-600 dark:text-purple-400 text-xs">
                      <FileText className="w-4 h-4" />
                      <span>Resume-Grounded Topics</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Questions are mapped directly to projects, technologies, and achievements in your resume. Zero generic filler.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl border border-blue-500/20 bg-blue-500/5 text-slate-700 dark:text-slate-300 space-y-1">
                    <div className="flex items-center gap-2 font-bold text-blue-600 dark:text-blue-400 text-xs">
                      <Mic className="w-4 h-4" />
                      <span>Speech-to-Text Practice</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Speak your answer using the browser mic (en-IN). Watch the live transcript stream into the editable practice space.
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 text-slate-700 dark:text-slate-300 space-y-1">
                    <div className="flex items-center gap-2 font-bold text-emerald-600 dark:text-emerald-400 text-xs">
                      <Sparkles className="w-4 h-4" />
                      <span>AI Feedback & Filler Counter</span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed">
                      Instant evaluation out of 10, strengths, gaps, one polished sentence, and filler word detection (um, uh, like).
                    </p>
                  </div>
                </div>
              </div>

              {/* Generate Button */}
              {resumes.length > 0 && (
                <div className="pt-2">
                  <button
                    onClick={handleGenerateInterview}
                    disabled={generating}
                    className="w-full py-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-600 hover:from-indigo-500 hover:to-blue-500 text-white font-extrabold text-base shadow-xl shadow-indigo-500/30 flex items-center justify-center space-x-2 transition-all transform active:scale-[0.99] disabled:opacity-50"
                  >
                    {generating ? (
                      <>
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        <span>Generating 20 Personalized Questions with Gemini AI...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-5 h-5" />
                        <span>Generate 20-Question Interview Now</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* STEP 2: 20-QUESTION INTERVIEW DASHBOARD */
          <div className="space-y-6">

            {/* Resume & Role Banner */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-500/20">
                    Interview Ready
                  </span>
                  <span className="text-xs text-slate-500 font-medium">
                    Resume: <strong className="text-slate-900 dark:text-white">{interviewData.resume_title}</strong>
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                  {interviewData.target_role}
                </h2>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right hidden sm:block">
                  <p className="text-xs text-slate-500 font-semibold">Total Questions</p>
                  <p className="text-lg font-black text-indigo-600 dark:text-indigo-400">
                    {interviewData.total_questions || interviewData.questions.length} Questions
                  </p>
                </div>
                <div className="px-3.5 py-2 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-xs font-bold">
                  Level: {interviewData.difficulty}
                </div>
              </div>
            </div>

            {/* Quick Navigation Stepper (1 to 20) */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
                <span>Quick Jump Navigator (1 - {interviewData.questions.length})</span>
                <span>{Object.keys(revealedExplanations).length} / {interviewData.questions.length} Answers Revealed</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {interviewData.questions.map((q, idx) => {
                  const isRevealed = !!revealedExplanations[q.id];
                  const hasAnswered = !!userTextAnswers[q.id]?.trim();
                  const hasFeedback = !!answerFeedbacks[q.id];

                  return (
                    <a
                      key={q.id}
                      href={`#${q.id}`}
                      className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold transition-all ${
                        hasFeedback
                          ? 'bg-emerald-500 text-white shadow-sm ring-1 ring-emerald-400'
                          : isRevealed
                          ? 'bg-blue-600 text-white shadow-sm'
                          : hasAnswered
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                      title={`Jump to Q${idx + 1}: ${q.category} (${q.skill_tag})`}
                    >
                      {idx + 1}
                    </a>
                  );
                })}
              </div>
            </div>

            {/* Filters Bar: Dynamically Derived Category Chips & Search */}
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
              
              {/* Dynamic Category Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2 lg:pb-0 scrollbar-none">
                {dynamicCategories.map((cat) => {
                  const count = cat === 'All'
                    ? interviewData.questions.length
                    : interviewData.questions.filter(q => q.category === cat).length;

                  return (
                    <button
                      key={cat}
                      onClick={() => setActiveCategory(cat)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all ${
                        activeCategory === cat
                          ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-md'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {cat} ({count})
                    </button>
                  );
                })}
              </div>

              {/* Search Bar */}
              <div className="flex items-center gap-2">
                <div className="relative flex-grow sm:flex-grow-0 sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search questions or skills..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* QUESTIONS LIST */}
            <div className="space-y-6">
              {filteredQuestions.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center text-slate-500 space-y-2">
                  <HelpCircle className="w-10 h-10 mx-auto text-slate-400" />
                  <p className="font-bold">No questions found matching your filter criteria.</p>
                  <button
                    onClick={() => { setActiveCategory('All'); setSearchQuery(''); }}
                    className="text-xs text-indigo-600 dark:text-indigo-400 font-bold underline"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                filteredQuestions.map((q) => {
                  const globalIdx = interviewData.questions.findIndex(item => item.id === q.id);
                  const isRevealed = !!revealedExplanations[q.id];
                  const recState = recordingStates[q.id] || 'idle';
                  const isEvaluating = evaluatingId === q.id;
                  const feedback = answerFeedbacks[q.id];
                  const speechError = speechErrors[q.id];
                  const feedbackError = feedbackErrors[q.id];

                  return (
                    <div
                      key={q.id}
                      id={q.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-md transition-all space-y-5 scroll-mt-24"
                    >
                      {/* Top Header & Badges */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/60 pb-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="w-7 h-7 rounded-xl bg-indigo-600 text-white font-black text-xs flex items-center justify-center shadow-sm">
                            Q{globalIdx + 1}
                          </span>
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${getCategoryBadge(q.category)}`}>
                            {q.category}
                          </span>
                          {q.skill_tag && (
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold border border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                              <Sparkles className="w-3 h-3" />
                              Tied to: {q.skill_tag}
                            </span>
                          )}
                        </div>

                        <span className="text-xs font-bold text-slate-400">
                          Difficulty: {q.difficulty}
                        </span>
                      </div>

                      {/* Question Text */}
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-relaxed">
                        {q.question}
                      </h3>

                      {/* Practice Space: Textarea + Mic Recording + Get Feedback */}
                      <div className="space-y-3 pt-1">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-indigo-500" />
                            Practice Space & Answer Transcript:
                          </label>

                          {/* Action Buttons: Voice Record & Get Feedback */}
                          <div className="flex items-center gap-2">
                            {/* Record Answer Mic Button */}
                            <button
                              type="button"
                              onClick={() => toggleRecording(q.id)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm ${
                                recState === 'listening'
                                  ? 'border border-rose-500/50 bg-rose-500/10 text-rose-600 dark:text-rose-400 ring-2 ring-rose-500/20 animate-pulse'
                                  : recState === 'stopped'
                                  ? 'border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-750'
                                  : 'border border-indigo-200 dark:border-indigo-900 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
                              }`}
                              title={
                                recState === 'listening'
                                  ? 'Listening now... Click to stop recording'
                                  : recState === 'stopped'
                                  ? 'Recording stopped. Click to resume speaking'
                                  : 'Click to record your answer using your microphone'
                              }
                            >
                              {recState === 'listening' ? (
                                <>
                                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping shrink-0" />
                                  <MicOff className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                                  <span>Listening... (Stop)</span>
                                </>
                              ) : recState === 'stopped' ? (
                                <>
                                  <Mic className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                  <span>Stopped (Record More)</span>
                                </>
                              ) : (
                                <>
                                  <Mic className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                                  <span>Record Answer</span>
                                </>
                              )}
                            </button>

                            {/* Get Feedback Button */}
                            <button
                              type="button"
                              onClick={() => handleGetFeedback(q)}
                              disabled={isEvaluating || !(userTextAnswers[q.id]?.trim())}
                              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center gap-1.5 transition-all shadow-md shadow-indigo-500/20"
                            >
                              {isEvaluating ? (
                                <>
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                  <span>Evaluating...</span>
                                </>
                              ) : (
                                <>
                                  <Sparkles className="w-3.5 h-3.5" />
                                  <span>Get Feedback</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Speech / Permission Error Alert */}
                        {speechError && (
                          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 flex items-start gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>{speechError}</span>
                          </div>
                        )}

                        {/* Editable Textarea with Live Speech Transcript */}
                        <div className="relative">
                          <textarea
                            rows={4}
                            value={userTextAnswers[q.id] || ''}
                            onChange={(e) => handleTextAnswerChange(q.id, e.target.value)}
                            placeholder="Speak into your microphone via 'Record Answer', or type your response here. Live transcript appears in real-time and remains fully editable..."
                            className={`w-full p-4 rounded-2xl border bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-sans text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-colors ${
                              recState === 'listening'
                                ? 'border-rose-500/50 ring-1 ring-rose-500/30'
                                : 'border-slate-200 dark:border-slate-800'
                            }`}
                          />
                          {recState === 'listening' && (
                            <div className="absolute right-3 bottom-3 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-rose-500/10 text-rose-500 text-[10px] font-bold pointer-events-none">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                              Live Recording (en-IN)
                            </div>
                          )}
                        </div>

                        {/* Feedback Generation Error Alert */}
                        {feedbackError && (
                          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <AlertCircle className="w-4 h-4 shrink-0" />
                              <span>{feedbackError}</span>
                            </div>
                            <button
                              onClick={() => handleGetFeedback(q)}
                              className="font-bold underline text-xs"
                            >
                              Retry
                            </button>
                          </div>
                        )}

                        {/* AI Feedback Card */}
                        {feedback && (
                          <div className="bg-slate-100 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-4.5 space-y-3.5 mt-3 shadow-inner">
                            {/* Score & Filler Header */}
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800/80 pb-2.5">
                              <div className="flex items-center gap-1.5">
                                <Sparkles className="w-4 h-4 text-indigo-500" />
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                                  AI Answer Assessment
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                {/* Score Badge */}
                                <div className={`px-3 py-1 rounded-full text-xs font-black border ${
                                  feedback.score >= 8
                                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                    : feedback.score >= 6
                                    ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                                    : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                                }`}>
                                  Score: {feedback.score} / 10
                                </div>

                                {/* Filler Words Badge */}
                                {feedback.filler_word_count && (
                                  <div className="px-3 py-1 rounded-full text-xs font-semibold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800">
                                    Filler Words:{' '}
                                    <strong className={feedback.filler_word_count.total > 0 ? 'text-amber-500' : 'text-emerald-500'}>
                                      {feedback.filler_word_count.total}
                                    </strong>
                                    <span className="text-[11px] text-slate-500 ml-1">
                                      (um: {feedback.filler_word_count.um}, uh: {feedback.filler_word_count.uh}, like: {feedback.filler_word_count.like})
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* What was good & What was missing */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                              {/* What was good */}
                              <div className="p-3 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-1">
                                <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>What Was Good</span>
                                </div>
                                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                                  {feedback.what_was_good}
                                </p>
                              </div>

                              {/* What was missing */}
                              <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 space-y-1">
                                <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-bold">
                                  <HelpCircle className="w-3.5 h-3.5" />
                                  <span>What Was Missing</span>
                                </div>
                                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                                  {feedback.what_was_missing}
                                </p>
                              </div>
                            </div>

                            {/* One Improved Sentence */}
                            <div className="p-3 rounded-xl bg-indigo-500/5 border border-indigo-500/20 space-y-1 text-xs">
                              <div className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-bold">
                                <Lightbulb className="w-3.5 h-3.5" />
                                <span>One Improved Sentence:</span>
                              </div>
                              <p className="text-indigo-950 dark:text-indigo-200 italic leading-relaxed">
                                "{feedback.improved_sentence}"
                              </p>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Explanation & Model Answer Reveal Toggle */}
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60 flex flex-col space-y-3">
                        <button
                          onClick={() => toggleExplanation(q.id)}
                          className="self-start flex items-center gap-2 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 transition-colors"
                        >
                          {isRevealed ? (
                            <>
                              <EyeOff className="w-4 h-4" />
                              <span>Hide Model Answer & Key Points</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-4 h-4" />
                              <span>Reveal Model Answer & Key Points</span>
                            </>
                          )}
                        </button>

                        {isRevealed && (
                          <div className="bg-indigo-500/5 border border-indigo-500/20 rounded-2xl p-4 space-y-2 text-xs">
                            <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold">
                              <BookOpen className="w-4 h-4" />
                              <span>Model Answer & Solution Details</span>
                            </div>
                            <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                              {q.model_answer || q.explanation}
                            </p>
                          </div>
                        )}
                      </div>

                    </div>
                  );
                })
              )}
            </div>

          </div>
        )}

      </div>
    </div>
  );
};
