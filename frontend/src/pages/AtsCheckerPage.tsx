import React, { useState, useEffect } from 'react';
import { useResume } from '../context/ResumeContext';
import { useToast } from '../context/ToastContext';
import { api } from '../services/api';
import type { ATSAnalysisResult } from '../types/resume';
import {
  SearchCheck,
  Sparkles,
  FileText,
  AlertCircle,
  CheckCircle2,
  XCircle,
  TrendingUp,
  Briefcase,
  Layers,
  RefreshCw,
  Zap,
  ArrowRight
} from 'lucide-react';

const SAMPLE_JOB_DESCRIPTION = `Senior Full-Stack Software Engineer

We are seeking an experienced Senior Full-Stack Engineer to architect, build, and scale high-throughput web applications.

Key Responsibilities:
• Architect modern web applications using React, TypeScript, and FastAPI microservices.
• Optimize PostgreSQL database queries and manage Redis caching layers for high sub-second latency.
• Containerize applications using Docker and orchestrate deployments on AWS (ECS, S3, CloudFront).
• Implement CI/CD pipelines and automated unit/integration testing using Pytest and Jest.
• Collaborate with cross-functional product teams to deliver impactful AI-driven SaaS features.

Requirements:
• 5+ years of experience in full-stack software development.
• Strong proficiency in Python (FastAPI/Django), JavaScript/TypeScript (React/Next.js).
• Bachelor's degree in Computer Science, Software Engineering, or equivalent experience.
• Demonstrated ability to drive quantifiable impact (performance tuning, scaling, mentoring).`;

interface AtsCheckerPageProps {
  initialResumeId?: number;
  setActiveTab?: (tab: string) => void;
}

export const AtsCheckerPage: React.FC<AtsCheckerPageProps> = ({ initialResumeId, setActiveTab }) => {
  const { resumes, fetchResumes, loading } = useResume();
  const { showToast } = useToast();

  const [selectedResumeId, setSelectedResumeId] = useState<number | ''>(initialResumeId || '');
  const [jobDescription, setJobDescription] = useState<string>('');
  const [targetRole, setTargetRole] = useState<string>('');
  const [analyzing, setAnalyzing] = useState<boolean>(false);
  const [result, setResult] = useState<ATSAnalysisResult | null>(null);

  useEffect(() => {
    fetchResumes();
  }, []);

  // Set default selected resume when resumes list finishes loading
  useEffect(() => {
    if (resumes.length > 0 && selectedResumeId === '') {
      if (initialResumeId && resumes.some(r => r.id === initialResumeId)) {
        setSelectedResumeId(initialResumeId);
      } else {
        setSelectedResumeId(resumes[0].id);
      }
    }
  }, [resumes, initialResumeId]);

  // Sync target role when selected resume changes
  useEffect(() => {
    if (selectedResumeId) {
      const selected = resumes.find(r => r.id === selectedResumeId);
      if (selected) {
        setTargetRole(selected.target_role || selected.content?.personalInfo?.title || '');
      }
    }
  }, [selectedResumeId, resumes]);

  const handleAnalyze = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!selectedResumeId) {
      showToast('warning', 'Selection Required', 'Please select a resume to analyze.');
      return;
    }

    if (!jobDescription.trim()) {
      showToast('warning', 'Job Description Required', 'Please paste or enter a job description.');
      return;
    }

    setAnalyzing(true);
    try {
      const data = await api.analyzeAts(Number(selectedResumeId), jobDescription.trim(), targetRole.trim());
      setResult(data);
      showToast('success', 'Analysis Complete', 'ATS Analysis completed successfully!');
    } catch (err: any) {
      showToast('error', 'Analysis Failed', err.message || 'Failed to analyze resume');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleLoadSampleJd = () => {
    setJobDescription(SAMPLE_JOB_DESCRIPTION);
    showToast('info', 'Sample JD Loaded', 'Loaded sample job description for Senior Full-Stack Engineer.');
  };

  const getScoreColorClass = (score: number) => {
    if (score >= 80) return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/30';
    if (score >= 60) return 'text-amber-500 bg-amber-500/10 border-amber-500/30';
    return 'text-rose-500 bg-rose-500/10 border-rose-500/30';
  };

  const getProgressBarColor = (score: number) => {
    if (score >= 80) return 'bg-gradient-to-r from-emerald-500 to-teal-500';
    if (score >= 60) return 'bg-gradient-to-r from-amber-500 to-yellow-500';
    return 'bg-gradient-to-r from-rose-500 to-pink-500';
  };

  const selectedResumeObj = resumes.find(r => r.id === selectedResumeId);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 py-8 px-4 sm:px-6 lg:px-8 transition-colors">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Header Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 p-8 text-white shadow-2xl">
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="relative z-10 space-y-3 max-w-3xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Real & Explainable ATS Analytics</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              ATS Resume Score Checker
            </h1>
            <p className="text-blue-100 text-sm sm:text-base leading-relaxed">
              Match your resume against any target job description. Get instant feedback on keywords, technical skills overlap, role relevance, and formatting completeness.
            </p>
          </div>
        </div>

        {/* Form Container */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xl space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Select Resume */}
            <div className="space-y-2">
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center space-x-2">
                <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Select Saved Resume</span>
              </label>
              {loading ? (
                <div className="h-11 bg-slate-100 dark:bg-slate-800 rounded-xl animate-pulse" />
              ) : resumes.length === 0 ? (
                <div className="p-4 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/40 rounded-xl text-amber-800 dark:text-amber-300 text-xs flex items-center justify-between">
                  <span>No saved resumes found.</span>
                  {setActiveTab && (
                    <button
                      onClick={() => setActiveTab('builder')}
                      className="underline font-semibold hover:text-amber-900"
                    >
                      Create Resume
                    </button>
                  )}
                </div>
              ) : (
                <select
                  value={selectedResumeId}
                  onChange={e => setSelectedResumeId(Number(e.target.value))}
                  className="w-full h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
                >
                  {resumes.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.title} ({r.target_role || 'No Role'}) — {r.completion_percentage}% Complete
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Target Role Input */}
            <div className="space-y-2">
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center space-x-2">
                <Briefcase className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Target Role / Job Title</span>
              </label>
              <input
                type="text"
                value={targetRole}
                onChange={e => setTargetRole(e.target.value)}
                placeholder="e.g. Senior Software Engineer"
                className="w-full h-11 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:ring-2 focus:ring-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Job Description Input */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center space-x-2">
                <SearchCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Target Job Description</span>
              </label>
              <button
                type="button"
                onClick={handleLoadSampleJd}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center space-x-1"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Paste Sample JD</span>
              </button>
            </div>
            <textarea
              rows={8}
              value={jobDescription}
              onChange={e => setJobDescription(e.target.value)}
              placeholder="Paste the target job description here..."
              className="w-full p-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-normal focus:ring-2 focus:ring-blue-500 focus:outline-none resize-y"
            />
            <div className="flex justify-between text-xs text-slate-500">
              <span>{jobDescription.length} characters</span>
              {jobDescription.length > 0 && (
                <button
                  type="button"
                  onClick={() => setJobDescription('')}
                  className="hover:text-rose-500"
                >
                  Clear text
                </button>
              )}
            </div>
          </div>

          {/* Submit Action */}
          <div className="flex justify-end pt-2">
            <button
              onClick={handleAnalyze}
              disabled={analyzing || !selectedResumeId || !jobDescription.trim()}
              className="w-full sm:w-auto px-8 py-3 rounded-xl font-bold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-lg shadow-blue-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {analyzing ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>Analyzing Resume vs Job Description...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>Analyze ATS Resume Match Score</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Results Container */}
        {result && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
            
            {/* Top Score Banner & Breakdown Overview */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Overall Score Dial Card */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 shadow-xl flex flex-col items-center justify-center text-center space-y-4 relative overflow-hidden">
                <div className="absolute top-3 right-3">
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                    Engine: {result.analysis_engine}
                  </span>
                </div>
                
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                  Overall ATS Score
                </h3>

                <div className="relative flex items-center justify-center w-36 h-36">
                  <div className={`w-32 h-32 rounded-full border-8 flex flex-col items-center justify-center transition-all ${getScoreColorClass(result.overall_score)}`}>
                    <span className="text-4xl font-black">{result.overall_score}</span>
                    <span className="text-xs font-semibold opacity-80">out of 100</span>
                  </div>
                </div>

                <div>
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${getScoreColorClass(result.overall_score)}`}>
                    {result.overall_score >= 80
                      ? '🌟 Strong ATS Match'
                      : result.overall_score >= 60
                      ? '⚡ Good Match (Room for Boost)'
                      : '⚠️ Needs Optimization'}
                  </span>
                </div>

                {selectedResumeObj && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Analyzed: <span className="font-semibold text-slate-700 dark:text-slate-200">{selectedResumeObj.title}</span>
                  </p>
                )}
              </div>

              {/* 5 Breakdown Meters */}
              <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xl space-y-5 flex flex-col justify-center">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                  <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <span>Category Score Breakdown</span>
                </h3>

                <div className="space-y-4">
                  {/* Keyword Match */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-600 dark:text-slate-400">Keyword Match Score</span>
                      <span className="text-slate-900 dark:text-white">{result.keyword_match_score}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${getProgressBarColor(result.keyword_match_score)}`}
                        style={{ width: `${result.keyword_match_score}%` }}
                      />
                    </div>
                  </div>

                  {/* Skills Match */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-600 dark:text-slate-400">Technical Skills Match</span>
                      <span className="text-slate-900 dark:text-white">{result.skills_match_score}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${getProgressBarColor(result.skills_match_score)}`}
                        style={{ width: `${result.skills_match_score}%` }}
                      />
                    </div>
                  </div>

                  {/* Experience Relevance */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-600 dark:text-slate-400">Experience & Role Relevance</span>
                      <span className="text-slate-900 dark:text-white">{result.experience_relevance_score}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${getProgressBarColor(result.experience_relevance_score)}`}
                        style={{ width: `${result.experience_relevance_score}%` }}
                      />
                    </div>
                  </div>

                  {/* Education Alignment */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-600 dark:text-slate-400">Education Alignment</span>
                      <span className="text-slate-900 dark:text-white">{result.education_match_score}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${getProgressBarColor(result.education_match_score)}`}
                        style={{ width: `${result.education_match_score}%` }}
                      />
                    </div>
                  </div>

                  {/* Format & Completeness */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-600 dark:text-slate-400">Formatting & Structural Completeness</span>
                      <span className="text-slate-900 dark:text-white">{result.completeness_score}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${getProgressBarColor(result.completeness_score)}`}
                        style={{ width: `${result.completeness_score}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Keywords Match Grid: Found vs Missing */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Matched Keywords */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4">
                <div className="flex items-center space-x-2 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <h4 className="font-bold text-sm">Matched Keywords ({result.matched_keywords.length})</h4>
                </div>
                {result.matched_keywords.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">No direct matching keywords found.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5 max-h-56 overflow-y-auto pr-1">
                    {result.matched_keywords.map((kw, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50"
                      >
                        ✓ {kw}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Missing Keywords */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4">
                <div className="flex items-center space-x-2 text-amber-600 dark:text-amber-400">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <h4 className="font-bold text-sm">Missing Keywords ({result.missing_keywords.length})</h4>
                </div>
                {result.missing_keywords.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">Great! All top keywords present.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5 max-h-56 overflow-y-auto pr-1">
                    {result.missing_keywords.map((kw, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900/50"
                      >
                        + {kw}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Missing Technical Skills */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4">
                <div className="flex items-center space-x-2 text-rose-600 dark:text-rose-400">
                  <XCircle className="w-5 h-5 shrink-0" />
                  <h4 className="font-bold text-sm">Missing Target Skills ({result.missing_skills.length})</h4>
                </div>
                {result.missing_skills.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">Excellent! All required tech skills covered.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5 max-h-56 overflow-y-auto pr-1">
                    {result.missing_skills.map((skill, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/50"
                      >
                        ! {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>

            </div>

            {/* Actionable Improvement Suggestions */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xl space-y-6">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Actionable Improvement Suggestions
                  </h3>
                  <p className="text-xs text-slate-500">
                    Follow these step-by-step recommendations to optimize your resume for higher ATS ranking.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {result.actionable_suggestions.map((suggestion, index) => (
                  <div
                    key={index}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-start space-x-3"
                  >
                    <div className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      {index + 1}
                    </div>
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200 leading-relaxed">
                      {suggestion}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Formatting & Structure Audit */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-xl space-y-6">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Structure & Formatting Audit
                  </h3>
                  <p className="text-xs text-slate-500">
                    Automated checks ensuring ATS parser compatibility.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {result.formatting_checks.map((check, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border flex items-start space-x-3 bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800"
                  >
                    {check.passed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {check.rule}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            check.passed
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                          }`}
                        >
                          {check.passed ? 'PASSED' : 'ATTENTION'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        {check.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Actions */}
            {setActiveTab && (
              <div className="flex justify-center pt-4">
                <button
                  onClick={() => setActiveTab('builder')}
                  className="px-6 py-3 rounded-xl font-bold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-all shadow-lg flex items-center space-x-2"
                >
                  <span>Edit Resume in Resume Studio</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

          </div>
        )}

      </div>
    </div>
  );
};
