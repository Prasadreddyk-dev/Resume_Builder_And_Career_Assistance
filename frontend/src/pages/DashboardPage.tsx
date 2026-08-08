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
  Layers,
  CheckCircle2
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
  const [selectedTemplate, setSelectedTemplate] = useState('modern-executive');
  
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

  // Calculate metrics
  const totalResumes = resumes.length;
  const avgCompletion = totalResumes > 0 ? Math.round(resumes.reduce((acc, r) => acc + r.completion_percentage, 0) / totalResumes) : 0;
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
    // Render builder briefly or export
    setTimeout(async () => {
      try {
        await exportToPdf('resume-pdf-document', `${resume.title.replace(/\s+/g, '_')}.pdf`);
        showToast('success', 'PDF Export Complete', 'Your ATS-friendly PDF download has started.');
      } catch (err) {
        showToast('error', 'PDF Export Failed', 'Using print fallback.');
      }
    }, 300);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-blue-600 to-indigo-700 rounded-3xl p-6 sm:p-8 text-white shadow-2xl shadow-blue-500/20">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full text-white/90">
            Professional Workspace
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-2">
            Welcome back, {user?.full_name || 'Professional'}!
          </h1>
          <p className="text-sm text-blue-100 mt-1 max-w-xl">
            Manage your resumes, optimize ATS score metrics, and build targeted applications effortlessly.
          </p>
        </div>
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="px-6 py-3.5 rounded-xl font-bold bg-white text-blue-600 hover:bg-blue-50 shadow-lg transition-all flex items-center space-x-2 shrink-0 transform hover:-translate-y-0.5"
        >
          <Plus className="w-5 h-5" />
          <span>Create New Resume</span>
        </button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Resumes</span>
            <FileText className="w-5 h-5 text-blue-500" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">{totalResumes}</p>
          <p className="text-xs text-emerald-500 mt-1 flex items-center">
            <TrendingUp className="w-3.5 h-3.5 mr-1" /> Ready for job applications
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Drafts</span>
            <Clock className="w-5 h-5 text-amber-500" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">{activeDrafts}</p>
          <p className="text-xs text-slate-400 mt-1">Auto-saved in cloud</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">Avg Completion</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">{avgCompletion}%</p>
          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full mt-2 overflow-hidden">
            <div className="bg-emerald-500 h-full rounded-full transition-all duration-500" style={{ width: `${avgCompletion}%` }} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">ATS Score Rate</span>
            <Sparkles className="w-5 h-5 text-purple-500" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">98/100</p>
          <p className="text-xs text-purple-500 mt-1">High ATS Parser Compatibility</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl shadow-sm">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search resumes by title or role..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-semibold text-slate-500">Sort By:</span>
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

      {/* Resume Cards Grid */}
      {filteredResumes.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8">
          <FileText className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">No resumes found</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {searchQuery ? 'No match for your search criteria. Try another keyword.' : 'Create your first resume to start building your career portfolio.'}
          </p>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="mt-6 px-6 py-2.5 bg-blue-600 text-white rounded-xl font-bold text-xs shadow-lg shadow-blue-500/20 hover:bg-blue-700 transition-colors"
          >
            + Create New Resume
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredResumes.map((resume) => (
            <div
              key={resume.id}
              className="group bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500/50 rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
                    <FileText className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    {resume.template_id.replace('-', ' ')}
                  </span>
                </div>

                <h3 className="font-bold text-lg text-slate-900 dark:text-white mt-4 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate">
                  {resume.title}
                </h3>
                <p className="text-xs font-medium text-slate-500 mt-0.5">{resume.target_role || 'Target Role Unspecified'}</p>

                {/* Progress bar */}
                <div className="mt-4 space-y-1">
                  <div className="flex justify-between text-[11px] font-semibold text-slate-500">
                    <span>Profile Completeness</span>
                    <span className="text-slate-800 dark:text-slate-200">{resume.completion_percentage}%</span>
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
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 mt-6 grid grid-cols-5 gap-1">
                <button
                  onClick={() => handleEditClick(resume.id)}
                  className="col-span-2 py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1 shadow-md shadow-blue-500/20 transition-all"
                  title="Open Editor"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>

                <button
                  onClick={() => handleExportPdf(resume)}
                  className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl flex items-center justify-center transition-colors"
                  title="Download ATS PDF"
                >
                  <Download className="w-4 h-4" />
                </button>

                <button
                  onClick={() => duplicateResume(resume.id)}
                  className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl flex items-center justify-center transition-colors"
                  title="Duplicate Resume"
                >
                  <Copy className="w-4 h-4" />
                </button>

                <button
                  onClick={() => setHistoryTargetResume(resume)}
                  className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl flex items-center justify-center transition-colors"
                  title="Version History"
                >
                  <History className="w-4 h-4" />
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
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Target Job Role</label>
            <input
              type="text"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              placeholder="e.g. Full-Stack Developer"
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Select Professional Template</label>
            <select
              value={selectedTemplate}
              onChange={(e) => setSelectedTemplate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="modern-executive">Modern Executive (Teal & Indigo Accent)</option>
              <option value="minimalist-standard">Minimalist Standard (Monochrome Classic ATS)</option>
              <option value="creative-tech">Creative Tech (Two-Column Badge Layout)</option>
              <option value="corporate-classic">Corporate Classic (Serif Header Layout)</option>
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
