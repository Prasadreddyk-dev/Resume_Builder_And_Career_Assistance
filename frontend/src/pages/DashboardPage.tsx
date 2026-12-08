import React, { useState } from 'react';
import { useResume } from '../context/ResumeContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { exportToPdf } from '../utils/pdfExporter';
import { Modal } from '../components/Modal';
import {
  FileText,
  Plus,
  Search,
  Filter,
  Copy,
  Trash2,
  Download,
  Edit3,
  History,
  Sparkles,
  TrendingUp,
  Clock,
  CheckCircle2,
  SearchCheck,
  BrainCircuit,
  Bot,
  ArrowRight
} from 'lucide-react';

interface DashboardPageProps {
  setActiveTab: (tab: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ setActiveTab }) => {
  const { resumes, createResume, deleteResume, duplicateResume, setActiveResumeId, restoreVersion } = useResume();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'created' | 'title'>('updated');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newRole, setNewRole] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState('ats-minimal');

  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);
  const [historyTargetResume, setHistoryTargetResume] = useState<any | null>(null);

  // Filter & Sort
  const filteredResumes = resumes
    .filter(
      (r) =>
        r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.target_role && r.target_role.toLowerCase().includes(searchQuery.toLowerCase()))
    )
    .sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'created') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });

  // Real data calculations (Rule 5 compliance)
  const totalResumes = resumes.length;
  const avgCompletion =
    totalResumes > 0
      ? Math.round(resumes.reduce((acc, r) => acc + (r.completion_percentage || 0), 0) / totalResumes)
      : 0;
  const activeDrafts = resumes.filter((r) => r.status === 'draft').length;

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      showToast('error', 'Title Required', 'Please enter a title for your resume.');
      return;
    }
    const created = await createResume(newTitle, newRole || 'Software Engineer', selectedTemplate);
    setIsCreateModalOpen(false);
    setNewTitle('');
    setNewRole('');
    setActiveResumeId(created.id);
    setActiveTab('builder');
  };

  const handleEditClick = (id: number) => {
    setActiveResumeId(id);
    setActiveTab('builder');
  };

  const handleExportPdf = async (resume: any) => {
    showToast('info', 'Preparing PDF', `Generating PDF export for "${resume.title}"...`);
    setActiveResumeId(resume.id);
    setTimeout(async () => {
      try {
        await exportToPdf('resume-pdf-document', `${resume.title.replace(/\s+/g, '_')}.pdf`);
        showToast('success', 'PDF Export Complete', 'Your ATS-friendly PDF download has started.');
      } catch {
        showToast('error', 'PDF Export Failed', 'Using print fallback.');
      }
    }, 300);
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-blue-500/15">
        <div>
          <div className="inline-flex items-center space-x-2 bg-white/15 px-3 py-1 rounded-full text-xs font-semibold text-white backdrop-blur-md mb-3">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Professional SaaS Workspace</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {user?.full_name || 'User'}!
          </h1>
          <p className="text-sm text-blue-100 mt-1 max-w-xl leading-relaxed">
            Manage your professional resumes, version history, and targeted job application portfolios.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={() => setActiveTab('assistant')}
            className="px-4 py-3 rounded-xl font-bold bg-white/20 hover:bg-white/30 text-white backdrop-blur-md transition-all flex items-center space-x-2 text-sm"
          >
            <Bot className="w-4 h-4 shrink-0 text-cyan-300" />
            <span>AI Career Assistant</span>
          </button>
          <button
            onClick={() => setActiveTab('interview')}
            className="px-4 py-3 rounded-xl font-bold bg-white/20 hover:bg-white/30 text-white backdrop-blur-md transition-all flex items-center space-x-2 text-sm"
          >
            <BrainCircuit className="w-4 h-4 shrink-0 text-amber-300" />
            <span>AI Interview Prep</span>
          </button>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-5 py-3 rounded-xl font-bold bg-white text-blue-600 hover:bg-blue-50 shadow-lg transition-all flex items-center space-x-2 shrink-0 text-sm transform hover:-translate-y-0.5"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Create New Resume</span>
          </button>
        </div>
      </div>

      {/* Statistics Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Resumes */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Total Resumes</span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
              <FileText className="w-4 h-4 shrink-0" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-3">{totalResumes}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center">
            <TrendingUp className="w-3.5 h-3.5 mr-1 text-emerald-500 shrink-0" />
            <span>{totalResumes === 1 ? '1 resume in portfolio' : `${totalResumes} resumes in portfolio`}</span>
          </p>
        </div>

        {/* Active Drafts */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Active Drafts</span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Clock className="w-4 h-4 shrink-0" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-3">{activeDrafts}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Saved in cloud</p>
        </div>

        {/* Avg Completion */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider">Avg Completion</span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-3">
            {totalResumes > 0 ? `${avgCompletion}%` : 'N/A'}
          </p>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${totalResumes > 0 ? avgCompletion : 0}%` }}
            />
          </div>
        </div>

        {/* ATS Score */}
        <div
          onClick={() => setActiveTab('ats')}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-bold uppercase tracking-wider group-hover:text-blue-600 transition-colors">ATS Checker</span>
            <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 group-hover:scale-110 transition-transform">
              <SearchCheck className="w-4 h-4 shrink-0" />
            </div>
          </div>
          <p className="text-lg font-extrabold text-slate-900 dark:text-white mt-4 group-hover:text-blue-600 transition-colors flex items-center justify-between">
            <span>Score Resume</span>
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 underline">Check Now →</span>
          </p>
          <p className="text-xs text-slate-400 mt-1">Match vs Job Descriptions</p>
        </div>
      </div>

      {/* AI Career Assistant Feature Banner */}
      <div className="bg-gradient-to-r from-blue-900/10 via-indigo-900/10 to-purple-900/10 dark:from-blue-950/40 dark:via-indigo-950/40 dark:to-purple-950/40 border border-blue-500/20 dark:border-indigo-500/30 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-lg shadow-blue-500/20">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
              AI Career Assistant
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                2 Specialized Modes
              </span>
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 max-w-xl">
              Get instant answers on ATS formatting, skill roadmaps, company interview loops, and technical or HR behavioral questions.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('assistant')}
            className="w-full sm:w-auto px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 transition-all flex items-center justify-center gap-1.5"
          >
            <span>Open AI Career Assistant</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Resume Section Heading & Controls */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">Your Resumes</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Filter, edit, duplicate, or export your saved drafts</p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title or role..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              <Filter className="w-4 h-4 text-slate-400 shrink-0" />
              <select
                value={sortBy}
                onChange={(e: any) => setSortBy(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="updated">Last Updated</option>
                <option value="created">Recently Created</option>
                <option value="title">Title (A-Z)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Resume Cards Grid */}
      {filteredResumes.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-4">
            <FileText className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">No resumes found</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            {searchQuery ? 'No resumes match your search term. Try another keyword.' : 'Create your first resume to start building your professional career portfolio.'}
          </p>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="mt-6 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-lg shadow-blue-500/25 transition-all inline-flex items-center space-x-2"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Create New Resume</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredResumes.map((resume) => (
            <div
              key={resume.id}
              className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500/40 rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 capitalize">
                    {resume.template_id.replace('-', ' ')}
                  </span>
                </div>

                <h3 className="font-bold text-base text-slate-900 dark:text-white mt-4 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate">
                  {resume.title}
                </h3>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                  {resume.target_role || 'Target Role Unspecified'}
                </p>

                {/* Progress bar */}
                <div className="mt-4 space-y-1.5">
                  <div className="flex justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <span>Completeness</span>
                    <span className="text-slate-800 dark:text-slate-200 font-bold">{resume.completion_percentage}%</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-blue-600 h-full rounded-full transition-all duration-300"
                      style={{ width: `${resume.completion_percentage}%` }}
                    />
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 mt-3">
                  Updated {new Date(resume.updated_at).toLocaleDateString()}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 mt-6 flex items-center justify-between gap-1">
                <button
                  onClick={() => handleEditClick(resume.id)}
                  className="flex-1 py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 shadow-md shadow-blue-500/20 transition-all"
                  title="Open Resume Editor"
                >
                  <Edit3 className="w-3.5 h-3.5 shrink-0" />
                  <span>Edit</span>
                </button>

                <button
                  onClick={() => {
                    setActiveResumeId(resume.id);
                    setActiveTab('ats');
                  }}
                  className="p-2 text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/40 rounded-xl flex items-center justify-center transition-colors shrink-0"
                  title="Check ATS Score"
                >
                  <SearchCheck className="w-4 h-4" />
                </button>

                <button
                  onClick={() => handleExportPdf(resume)}
                  className="p-2 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl flex items-center justify-center transition-colors shrink-0"
                  title="Export PDF"
                >
                  <Download className="w-4 h-4" />
                </button>

                <button
                  onClick={() => duplicateResume(resume.id)}
                  className="p-2 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl flex items-center justify-center transition-colors shrink-0"
                  title="Duplicate Resume"
                >
                  <Copy className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setHistoryTargetResume(resume)}
                  className="p-2 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl flex items-center justify-center transition-colors shrink-0"
                  title="Version History"
                >
                  <History className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setDeleteTargetId(resume.id)}
                  className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl flex items-center justify-center transition-colors shrink-0"
                  title="Delete Resume"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      <Modal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} title="Create New Resume">
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Resume Title</label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Senior Software Engineer Resume"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Target Job Role</label>
            <input
              type="text"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              placeholder="e.g. Full-Stack Developer"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Select Professional Template</label>
            <select
              value={selectedTemplate}
              onChange={(e) => setSelectedTemplate(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ats-minimal">ATS Minimal (100% Parser Compatibility)</option>
              <option value="modern-professional">Modern Professional (Subtle Corporate Hierarchy)</option>
              <option value="executive">Executive (Senior Leadership Banner)</option>
              <option value="tech-professional">Tech Professional (Developer & Tech Badges)</option>
            </select>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-500/25"
            >
              Create Resume
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      {deleteTargetId !== null && (
        <Modal
          isOpen={deleteTargetId !== null}
          onClose={() => setDeleteTargetId(null)}
          title="Delete Resume"
        >
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Are you sure you want to delete this resume? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-3 pt-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setDeleteTargetId(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteResume(deleteTargetId);
                  setDeleteTargetId(null);
                }}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-500/25"
              >
                Delete Resume
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Version History Modal */}
      {historyTargetResume && (
        <Modal
          isOpen={!!historyTargetResume}
          onClose={() => setHistoryTargetResume(null)}
          title={`Version History — ${historyTargetResume.title}`}
        >
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
            <p className="text-xs text-slate-500">Restore previous snapshots of your resume draft content.</p>
            {(!historyTargetResume.versions || historyTargetResume.versions.length === 0) ? (
              <p className="text-xs text-slate-400 italic">No version snapshots recorded yet.</p>
            ) : (
              historyTargetResume.versions.map((ver: any) => (
                <div key={ver.id} className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-center">
                  <div>
                    <h4 className="font-bold text-xs text-slate-900 dark:text-white">{ver.version_name}</h4>
                    <p className="text-[11px] text-slate-400">{new Date(ver.created_at).toLocaleString()}</p>
                  </div>
                  <button
                    onClick={() => {
                      restoreVersion(ver.id);
                      setHistoryTargetResume(null);
                    }}
                    className="px-3 py-1 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700"
                  >
                    Restore
                  </button>
                </div>
              ))
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};
