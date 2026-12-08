import React, { useState } from 'react';
import { useResume } from '../context/ResumeContext';
import { TemplateRenderer } from '../templates/TemplateRenderer';
import { Modal } from '../components/Modal';
import type {
  ExperienceItem,
  EducationItem,
  SkillItem,
  ProjectItem,
  CertificationItem,
} from '../types/resume';
import {
  FileText,
  Layout,
  ArrowLeft,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  Save,
  User as UserIcon,
  Briefcase,
  GraduationCap,
  Wrench,
  FolderGit2,
  Award,
  AlignLeft,
  Sparkles,
  SearchCheck,
} from 'lucide-react';

interface BuilderPageProps {
  setActiveTab: (tab: string) => void;
}

const TEMPLATE_OPTIONS = [
  {
    id: 'ats-minimal',
    legacyId: 'minimalist-standard',
    name: 'ATS Minimal',
    description: 'Clean single-column layout engineered for 100% ATS parser accuracy and maximum readability.',
    badge: 'ATS Best',
    bg: 'bg-gradient-to-br from-slate-50 to-zinc-100 dark:from-slate-900 dark:to-slate-800',
  },
  {
    id: 'modern-professional',
    legacyId: 'corporate-classic',
    name: 'Modern Professional',
    description: 'Modern corporate layout featuring subtle visual hierarchy, clean line accents, and structured sections.',
    badge: 'Popular',
    bg: 'bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-slate-800 dark:to-indigo-950/40',
  },
  {
    id: 'executive',
    legacyId: 'modern-executive',
    name: 'Executive',
    description: 'Premium senior & leadership layout with bold header banners and high-impact metric presentation.',
    badge: 'Leadership',
    bg: 'bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-950/40 dark:to-slate-900',
  },
  {
    id: 'tech-professional',
    legacyId: 'creative-tech',
    name: 'Tech Professional',
    description: 'Developer & engineering-focused layout highlighting technical skill badges, GitHub links, and project tech tags.',
    badge: 'Tech Choice',
    bg: 'bg-gradient-to-br from-teal-50 to-emerald-50 dark:from-teal-950/40 dark:to-slate-900',
  },
];

export const BuilderPage: React.FC<BuilderPageProps> = ({ setActiveTab }) => {
  const { activeResume, updateActiveResumeContent, updateActiveResumeStyling, saveStatus, updateResumeMeta } =
    useResume();

  const [viewMode, setViewMode] = useState<'editor' | 'templates'>('editor');
  const [activeSection, setActiveSection] = useState<
    'personal' | 'summary' | 'experience' | 'education' | 'skills' | 'projects' | 'certifications'
  >('personal');

  // Modal states for repeatable items
  const [expModalOpen, setExpModalOpen] = useState(false);
  const [editingExp, setEditingExp] = useState<ExperienceItem | null>(null);

  const [eduModalOpen, setEduModalOpen] = useState(false);
  const [editingEdu, setEditingEdu] = useState<EducationItem | null>(null);

  const [skillModalOpen, setSkillModalOpen] = useState(false);
  const [editingSkill, setEditingSkill] = useState<SkillItem | null>(null);
  const [editingSkillIndex, setEditingSkillIndex] = useState<number | null>(null);

  const [projModalOpen, setProjModalOpen] = useState(false);
  const [editingProj, setEditingProj] = useState<ProjectItem | null>(null);

  const [certModalOpen, setCertModalOpen] = useState(false);
  const [editingCert, setEditingCert] = useState<CertificationItem | null>(null);

  if (!activeResume) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <FileText className="w-12 h-12 text-slate-400 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">No Active Resume Selected</h2>
        <p className="text-xs text-slate-500">Please choose or create a resume from your dashboard to begin editing.</p>
        <button
          onClick={() => setActiveTab('dashboard')}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-lg"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  const { content, styling } = activeResume;

  // --- Handlers for Personal Info ---
  const handlePersonalInfoChange = (field: string, value: string) => {
    updateActiveResumeContent({
      personalInfo: {
        ...content.personalInfo,
        [field]: value,
      },
    });
  };

  // --- Handlers for Experience ---
  const handleSaveExperience = (exp: ExperienceItem) => {
    const existingIndex = content.experience.findIndex((item) => item.id === exp.id);
    let updated: ExperienceItem[];
    if (existingIndex >= 0) {
      updated = [...content.experience];
      updated[existingIndex] = exp;
    } else {
      updated = [exp, ...content.experience];
    }
    updateActiveResumeContent({ experience: updated });
    setExpModalOpen(false);
    setEditingExp(null);
  };

  const handleDeleteExperience = (id: string) => {
    const updated = content.experience.filter((item) => item.id !== id);
    updateActiveResumeContent({ experience: updated });
  };

  // --- Handlers for Education ---
  const handleSaveEducation = (edu: EducationItem) => {
    const existingIndex = content.education.findIndex((item) => item.id === edu.id);
    let updated: EducationItem[];
    if (existingIndex >= 0) {
      updated = [...content.education];
      updated[existingIndex] = edu;
    } else {
      updated = [...content.education, edu];
    }
    updateActiveResumeContent({ education: updated });
    setEduModalOpen(false);
    setEditingEdu(null);
  };

  const handleDeleteEducation = (id: string) => {
    const updated = content.education.filter((item) => item.id !== id);
    updateActiveResumeContent({ education: updated });
  };

  // --- Handlers for Skills ---
  const handleSaveSkill = (skill: SkillItem) => {
    let updated = [...content.skills];
    if (editingSkillIndex !== null && editingSkillIndex >= 0) {
      updated[editingSkillIndex] = skill;
    } else {
      updated.push(skill);
    }
    updateActiveResumeContent({ skills: updated });
    setSkillModalOpen(false);
    setEditingSkill(null);
    setEditingSkillIndex(null);
  };

  const handleDeleteSkill = (index: number) => {
    const updated = content.skills.filter((_, i) => i !== index);
    updateActiveResumeContent({ skills: updated });
  };

  // --- Handlers for Projects ---
  const handleSaveProject = (proj: ProjectItem) => {
    const existingIndex = content.projects.findIndex((item) => item.id === proj.id);
    let updated: ProjectItem[];
    if (existingIndex >= 0) {
      updated = [...content.projects];
      updated[existingIndex] = proj;
    } else {
      updated = [...content.projects, proj];
    }
    updateActiveResumeContent({ projects: updated });
    setProjModalOpen(false);
    setEditingProj(null);
  };

  const handleDeleteProject = (id: string) => {
    const updated = content.projects.filter((item) => item.id !== id);
    updateActiveResumeContent({ projects: updated });
  };

  // --- Handlers for Certifications ---
  const handleSaveCert = (cert: CertificationItem) => {
    const existingIndex = content.certifications.findIndex((item) => item.id === cert.id);
    let updated: CertificationItem[];
    if (existingIndex >= 0) {
      updated = [...content.certifications];
      updated[existingIndex] = cert;
    } else {
      updated = [...content.certifications, cert];
    }
    updateActiveResumeContent({ certifications: updated });
    setCertModalOpen(false);
    setEditingCert(null);
  };

  const handleDeleteCert = (id: string) => {
    const updated = content.certifications.filter((item) => item.id !== id);
    updateActiveResumeContent({ certifications: updated });
  };

  // --- TEMPLATE SELECTION VIEW ---
  if (viewMode === 'templates') {
    return (
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
          <div>
            <button
              onClick={() => setViewMode('editor')}
              className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white mb-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Back to Resume Editor</span>
            </button>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Select Resume Template
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Choose from 4 ATS-optimized layouts for "{activeResume.title}"
            </p>
          </div>
          <button
            onClick={() => setViewMode('editor')}
            className="px-5 py-2.5 rounded-xl font-bold bg-blue-600 hover:bg-blue-700 text-white text-xs shadow-md"
          >
            Done Selecting
          </button>
        </div>

        {/* Template Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {TEMPLATE_OPTIONS.map((tmpl) => {
            const isSelected = styling.templateId === tmpl.id || styling.templateId === tmpl.legacyId;
            return (
              <div
                key={tmpl.id}
                className={`group relative rounded-3xl border transition-all duration-300 overflow-hidden flex flex-col justify-between ${tmpl.bg} ${
                  isSelected
                    ? 'border-blue-600 ring-2 ring-blue-500/50 shadow-xl'
                    : 'border-slate-200 dark:border-slate-800 hover:border-blue-400/60 shadow-sm hover:shadow-lg'
                }`}
              >
                <div className="p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                      {tmpl.badge}
                    </span>
                    {isSelected && (
                      <span className="inline-flex items-center space-x-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Active</span>
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-3">{tmpl.name}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    {tmpl.description}
                  </p>

                  {/* Realistic Scaled Preview Container */}
                  <div className="mt-5 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 shadow-md bg-white text-slate-950 p-4 h-64 overflow-y-auto transform transition-transform group-hover:scale-[1.01]">
                    <TemplateRenderer content={content} styling={{ ...styling, templateId: tmpl.id }} />
                  </div>
                </div>

                <div className="p-6 pt-0">
                  <button
                    onClick={() => {
                      updateActiveResumeStyling({ templateId: tmpl.id });
                      setViewMode('editor');
                    }}
                    className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 ${
                      isSelected
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-md'
                        : 'bg-slate-900 dark:bg-slate-800 hover:bg-blue-600 dark:hover:bg-blue-600 text-white shadow-sm'
                    }`}
                  >
                    <Layout className="w-4 h-4 shrink-0" />
                    <span>{isSelected ? 'Currently Selected' : `Use ${tmpl.name}`}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // --- RESUME EDITOR VIEW ---
  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Editor Header Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:px-6 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center space-x-4 w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('dashboard')}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            title="Return to Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={activeResume.title}
                onChange={(e) => updateResumeMeta(activeResume.id, { title: e.target.value })}
                className="font-extrabold text-base sm:text-lg text-slate-900 dark:text-white bg-transparent border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-blue-500 focus:outline-none truncate"
                placeholder="Resume Title"
              />
            </div>
            <p className="text-xs text-slate-500 truncate mt-0.5">
              Role: {activeResume.target_role || 'Unspecified'}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
          {/* Save status badge */}
          <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
            <Save className={`w-3.5 h-3.5 ${saveStatus === 'saving' ? 'animate-spin text-amber-500' : 'text-emerald-500'}`} />
            <span>{saveStatus === 'saving' ? 'Saving...' : 'Saved'}</span>
          </span>

          <button
            onClick={() => setActiveTab('ats')}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-bold flex items-center space-x-2 transition-all shadow-md shadow-purple-500/20 shrink-0"
            title="Analyze ATS Score against Job Description"
          >
            <SearchCheck className="w-4 h-4 shrink-0" />
            <span>ATS Checker</span>
          </button>

          <button
            onClick={() => setViewMode('templates')}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-750 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center space-x-2 transition-all shrink-0"
          >
            <Layout className="w-4 h-4 text-blue-500 shrink-0" />
            <span>Template: <span className="capitalize">{styling.templateId.replace('-', ' ')}</span></span>
          </button>
        </div>
      </div>

      {/* Main Split Layout: Form on Left, Live Preview on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Editor Form (6 Cols on desktop) */}
        <div className="lg:col-span-6 space-y-6">
          {/* Section Navigation Tabs */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-2 shadow-sm flex flex-wrap gap-1">
            {[
              { id: 'personal', label: 'Contact', icon: <UserIcon className="w-3.5 h-3.5" /> },
              { id: 'summary', label: 'Summary', icon: <AlignLeft className="w-3.5 h-3.5" /> },
              { id: 'experience', label: 'Experience', icon: <Briefcase className="w-3.5 h-3.5" /> },
              { id: 'education', label: 'Education', icon: <GraduationCap className="w-3.5 h-3.5" /> },
              { id: 'skills', label: 'Skills', icon: <Wrench className="w-3.5 h-3.5" /> },
              { id: 'projects', label: 'Projects', icon: <FolderGit2 className="w-3.5 h-3.5" /> },
              { id: 'certifications', label: 'Certs', icon: <Award className="w-3.5 h-3.5" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveSection(tab.id as any)}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeSection === tab.id
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Form Content Area */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-6">
            {/* 1. PERSONAL DETAILS */}
            {activeSection === 'personal' && (
              <div className="space-y-4">
                <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <UserIcon className="w-4 h-4 text-blue-500" />
                  <span>Personal & Contact Information</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={content.personalInfo.fullName || ''}
                      onChange={(e) => handlePersonalInfoChange('fullName', e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Professional Title</label>
                    <input
                      type="text"
                      value={content.personalInfo.title || ''}
                      onChange={(e) => handlePersonalInfoChange('title', e.target.value)}
                      placeholder="Senior Full-Stack Engineer"
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
                    <input
                      type="email"
                      value={content.personalInfo.email || ''}
                      onChange={(e) => handlePersonalInfoChange('email', e.target.value)}
                      placeholder="alex@example.com"
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Phone Number</label>
                    <input
                      type="text"
                      value={content.personalInfo.phone || ''}
                      onChange={(e) => handlePersonalInfoChange('phone', e.target.value)}
                      placeholder="+1 (555) 000-0000"
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Location</label>
                    <input
                      type="text"
                      value={content.personalInfo.location || ''}
                      onChange={(e) => handlePersonalInfoChange('location', e.target.value)}
                      placeholder="Austin, TX"
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Portfolio Website</label>
                    <input
                      type="text"
                      value={content.personalInfo.website || ''}
                      onChange={(e) => handlePersonalInfoChange('website', e.target.value)}
                      placeholder="https://alexrivera.dev"
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">LinkedIn Profile</label>
                    <input
                      type="text"
                      value={content.personalInfo.linkedin || ''}
                      onChange={(e) => handlePersonalInfoChange('linkedin', e.target.value)}
                      placeholder="https://linkedin.com/in/alexrivera"
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">GitHub Profile</label>
                    <input
                      type="text"
                      value={content.personalInfo.github || ''}
                      onChange={(e) => handlePersonalInfoChange('github', e.target.value)}
                      placeholder="https://github.com/alexrivera"
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 2. SUMMARY */}
            {activeSection === 'summary' && (
              <div className="space-y-4">
                <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <AlignLeft className="w-4 h-4 text-blue-500" />
                  <span>Executive Professional Summary</span>
                </h3>
                <div>
                  <textarea
                    rows={6}
                    value={content.summary || ''}
                    onChange={(e) => updateActiveResumeContent({ summary: e.target.value })}
                    placeholder="Write a compelling 3-4 sentence professional summary highlighting your core skills, track record, and achievements..."
                    className="w-full p-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 leading-relaxed"
                  />
                </div>
              </div>
            )}

            {/* 3. WORK EXPERIENCE */}
            {activeSection === 'experience' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-blue-500" />
                    <span>Work Experience</span>
                  </h3>
                  <button
                    onClick={() => {
                      setEditingExp({
                        id: `exp-${Date.now()}`,
                        company: '',
                        position: '',
                        location: '',
                        startDate: '',
                        endDate: '',
                        current: false,
                        description: '',
                      });
                      setExpModalOpen(true);
                    }}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Experience</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {content.experience.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-4 text-center">No experience entries added yet.</p>
                  ) : (
                    content.experience.map((exp) => (
                      <div
                        key={exp.id}
                        className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-start"
                      >
                        <div>
                          <h4 className="font-bold text-xs text-slate-900 dark:text-white">{exp.position || 'Position'}</h4>
                          <p className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">{exp.company}</p>
                          <p className="text-[11px] text-slate-400">
                            {exp.startDate} – {exp.current ? 'Present' : exp.endDate} | {exp.location}
                          </p>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 line-clamp-2">{exp.description}</p>
                        </div>
                        <div className="flex items-center space-x-1 shrink-0 ml-2">
                          <button
                            onClick={() => {
                              setEditingExp(exp);
                              setExpModalOpen(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-blue-500 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteExperience(exp.id)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* 4. EDUCATION */}
            {activeSection === 'education' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-blue-500" />
                    <span>Education</span>
                  </h3>
                  <button
                    onClick={() => {
                      setEditingEdu({
                        id: `edu-${Date.now()}`,
                        institution: '',
                        degree: '',
                        location: '',
                        startDate: '',
                        endDate: '',
                        gpa: '',
                      });
                      setEduModalOpen(true);
                    }}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Education</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {content.education.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-4 text-center">No education entries added yet.</p>
                  ) : (
                    content.education.map((edu) => (
                      <div
                        key={edu.id}
                        className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-start"
                      >
                        <div>
                          <h4 className="font-bold text-xs text-slate-900 dark:text-white">{edu.institution}</h4>
                          <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300">{edu.degree}</p>
                          <p className="text-[11px] text-slate-400">
                            {edu.startDate} – {edu.endDate} {edu.gpa ? `| GPA: ${edu.gpa}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center space-x-1 shrink-0 ml-2">
                          <button
                            onClick={() => {
                              setEditingEdu(edu);
                              setEduModalOpen(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-blue-500 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteEducation(edu.id)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* 5. SKILLS */}
            {activeSection === 'skills' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-blue-500" />
                    <span>Technical & Professional Skills</span>
                  </h3>
                  <button
                    onClick={() => {
                      setEditingSkill({ name: '', level: 'Advanced' });
                      setEditingSkillIndex(null);
                      setSkillModalOpen(true);
                    }}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Skill</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {content.skills.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-4 w-full text-center">No skills added yet.</p>
                  ) : (
                    content.skills.map((s, idx) => (
                      <div
                        key={idx}
                        className="inline-flex items-center space-x-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
                      >
                        <span className="font-semibold text-slate-900 dark:text-white">{s.name}</span>
                        <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold px-1.5 py-0.5 rounded bg-blue-500/10">
                          {s.level}
                        </span>
                        <button
                          onClick={() => {
                            setEditingSkill(s);
                            setEditingSkillIndex(idx);
                            setSkillModalOpen(true);
                          }}
                          className="text-slate-400 hover:text-blue-500"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => handleDeleteSkill(idx)}
                          className="text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* 6. PROJECTS */}
            {activeSection === 'projects' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                    <FolderGit2 className="w-4 h-4 text-blue-500" />
                    <span>Key Projects</span>
                  </h3>
                  <button
                    onClick={() => {
                      setEditingProj({
                        id: `proj-${Date.now()}`,
                        title: '',
                        description: '',
                        link: '',
                        technologies: [],
                      });
                      setProjModalOpen(true);
                    }}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Project</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {content.projects.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-4 text-center">No projects added yet.</p>
                  ) : (
                    content.projects.map((proj) => (
                      <div
                        key={proj.id}
                        className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-start"
                      >
                        <div>
                          <h4 className="font-bold text-xs text-slate-900 dark:text-white">{proj.title}</h4>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{proj.description}</p>
                          {proj.technologies && proj.technologies.length > 0 && (
                            <p className="text-[11px] text-blue-500 mt-1">
                              Tech: {proj.technologies.join(', ')}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center space-x-1 shrink-0 ml-2">
                          <button
                            onClick={() => {
                              setEditingProj(proj);
                              setProjModalOpen(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-blue-500 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteProject(proj.id)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* 7. CERTIFICATIONS */}
            {activeSection === 'certifications' && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                    <Award className="w-4 h-4 text-blue-500" />
                    <span>Certifications & Licenses</span>
                  </h3>
                  <button
                    onClick={() => {
                      setEditingCert({
                        id: `cert-${Date.now()}`,
                        name: '',
                        issuer: '',
                        date: '',
                      });
                      setCertModalOpen(true);
                    }}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Certification</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {content.certifications.length === 0 ? (
                    <p className="text-xs text-slate-400 italic py-4 text-center">No certifications added yet.</p>
                  ) : (
                    content.certifications.map((cert) => (
                      <div
                        key={cert.id}
                        className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-start"
                      >
                        <div>
                          <h4 className="font-bold text-xs text-slate-900 dark:text-white">{cert.name}</h4>
                          <p className="text-[11px] text-slate-500">{cert.issuer} ({cert.date})</p>
                        </div>
                        <div className="flex items-center space-x-1 shrink-0 ml-2">
                          <button
                            onClick={() => {
                              setEditingCert(cert);
                              setCertModalOpen(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-blue-500 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteCert(cert.id)}
                            className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Live Resume Preview (6 Cols on desktop, sticky) */}
        <div className="lg:col-span-6 sticky top-20 space-y-3">
          <div className="flex items-center justify-between px-2">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-500" />
              Live Preview
            </span>
            <span className="text-[11px] text-slate-400 font-mono">Real-Time Sync</span>
          </div>

          <div className="bg-slate-200 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-2xl p-4 sm:p-6 shadow-2xl overflow-y-auto max-h-[calc(100vh-140px)]">
            <TemplateRenderer content={content} styling={styling} />
          </div>
        </div>
      </div>

      {/* --- MODALS FOR REPEATABLE SECTIONS --- */}

      {/* Experience Modal */}
      {expModalOpen && editingExp && (
        <Modal
          isOpen={expModalOpen}
          onClose={() => setExpModalOpen(false)}
          title={editingExp.company ? 'Edit Experience' : 'Add Work Experience'}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveExperience(editingExp);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Company / Organization</label>
              <input
                type="text"
                required
                value={editingExp.company}
                onChange={(e) => setEditingExp({ ...editingExp, company: e.target.value })}
                placeholder="Google"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Job Title / Position</label>
              <input
                type="text"
                required
                value={editingExp.position}
                onChange={(e) => setEditingExp({ ...editingExp, position: e.target.value })}
                placeholder="Senior Full-Stack Engineer"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Start Date</label>
                <input
                  type="text"
                  value={editingExp.startDate}
                  onChange={(e) => setEditingExp({ ...editingExp, startDate: e.target.value })}
                  placeholder="2021-01"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">End Date</label>
                <input
                  type="text"
                  disabled={editingExp.current}
                  value={editingExp.current ? 'Present' : editingExp.endDate}
                  onChange={(e) => setEditingExp({ ...editingExp, endDate: e.target.value })}
                  placeholder="2023-12"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white disabled:opacity-50"
                />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="current-job"
                checked={editingExp.current}
                onChange={(e) => setEditingExp({ ...editingExp, current: e.target.checked })}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="current-job" className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                I currently work here
              </label>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Location</label>
              <input
                type="text"
                value={editingExp.location}
                onChange={(e) => setEditingExp({ ...editingExp, location: e.target.value })}
                placeholder="Austin, TX"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Description & Bullet Points</label>
              <textarea
                rows={4}
                value={editingExp.description}
                onChange={(e) => setEditingExp({ ...editingExp, description: e.target.value })}
                placeholder="Spearheaded backend architecture overhaul, reducing response latency by 30%..."
                className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setExpModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-md"
              >
                Save Entry
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Education Modal */}
      {eduModalOpen && editingEdu && (
        <Modal
          isOpen={eduModalOpen}
          onClose={() => setEduModalOpen(false)}
          title={editingEdu.institution ? 'Edit Education' : 'Add Education'}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveEducation(editingEdu);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Institution / University</label>
              <input
                type="text"
                required
                value={editingEdu.institution}
                onChange={(e) => setEditingEdu({ ...editingEdu, institution: e.target.value })}
                placeholder="University of Texas at Austin"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Degree & Major</label>
              <input
                type="text"
                required
                value={editingEdu.degree}
                onChange={(e) => setEditingEdu({ ...editingEdu, degree: e.target.value })}
                placeholder="B.S. in Computer Science"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Start Date</label>
                <input
                  type="text"
                  value={editingEdu.startDate}
                  onChange={(e) => setEditingEdu({ ...editingEdu, startDate: e.target.value })}
                  placeholder="2017-08"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">End Date</label>
                <input
                  type="text"
                  value={editingEdu.endDate}
                  onChange={(e) => setEditingEdu({ ...editingEdu, endDate: e.target.value })}
                  placeholder="2021-05"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Location</label>
                <input
                  type="text"
                  value={editingEdu.location}
                  onChange={(e) => setEditingEdu({ ...editingEdu, location: e.target.value })}
                  placeholder="Austin, TX"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">GPA (Optional)</label>
                <input
                  type="text"
                  value={editingEdu.gpa || ''}
                  onChange={(e) => setEditingEdu({ ...editingEdu, gpa: e.target.value })}
                  placeholder="3.9 / 4.0"
                  className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>
            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setEduModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-md"
              >
                Save Entry
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Skill Modal */}
      {skillModalOpen && editingSkill && (
        <Modal
          isOpen={skillModalOpen}
          onClose={() => setSkillModalOpen(false)}
          title={editingSkillIndex !== null ? 'Edit Skill' : 'Add Technical Skill'}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveSkill(editingSkill);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Skill Name</label>
              <input
                type="text"
                required
                value={editingSkill.name}
                onChange={(e) => setEditingSkill({ ...editingSkill, name: e.target.value })}
                placeholder="TypeScript & React"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Proficiency Level</label>
              <select
                value={editingSkill.level}
                onChange={(e) => setEditingSkill({ ...editingSkill, level: e.target.value as any })}
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
                <option value="Expert">Expert</option>
              </select>
            </div>
            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSkillModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-md"
              >
                Save Skill
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Project Modal */}
      {projModalOpen && editingProj && (
        <Modal
          isOpen={projModalOpen}
          onClose={() => setProjModalOpen(false)}
          title={editingProj.title ? 'Edit Project' : 'Add Project'}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveProject(editingProj);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Project Title</label>
              <input
                type="text"
                required
                value={editingProj.title}
                onChange={(e) => setEditingProj({ ...editingProj, title: e.target.value })}
                placeholder="SaaS Telemetry Dashboard"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Technologies Used (Comma-separated)</label>
              <input
                type="text"
                value={editingProj.technologies ? editingProj.technologies.join(', ') : ''}
                onChange={(e) =>
                  setEditingProj({
                    ...editingProj,
                    technologies: e.target.value.split(',').map((t) => t.trim()).filter(Boolean),
                  })
                }
                placeholder="React, TypeScript, FastAPI, Redis"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Project URL / GitHub Link</label>
              <input
                type="text"
                value={editingProj.link || ''}
                onChange={(e) => setEditingProj({ ...editingProj, link: e.target.value })}
                placeholder="https://github.com/username/project"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Description</label>
              <textarea
                rows={3}
                value={editingProj.description}
                onChange={(e) => setEditingProj({ ...editingProj, description: e.target.value })}
                placeholder="Built a real-time data streaming dashboard with customized widgets..."
                className="w-full p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setProjModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-md"
              >
                Save Project
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Certification Modal */}
      {certModalOpen && editingCert && (
        <Modal
          isOpen={certModalOpen}
          onClose={() => setCertModalOpen(false)}
          title={editingCert.name ? 'Edit Certification' : 'Add Certification'}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveCert(editingCert);
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Certification Name</label>
              <input
                type="text"
                required
                value={editingCert.name}
                onChange={(e) => setEditingCert({ ...editingCert, name: e.target.value })}
                placeholder="AWS Certified Solutions Architect"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Issuing Organization</label>
              <input
                type="text"
                required
                value={editingCert.issuer}
                onChange={(e) => setEditingCert({ ...editingCert, issuer: e.target.value })}
                placeholder="Amazon Web Services"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Issue / Expiry Date</label>
              <input
                type="text"
                value={editingCert.date}
                onChange={(e) => setEditingCert({ ...editingCert, date: e.target.value })}
                placeholder="2023-04"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setCertModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-md"
              >
                Save Certification
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
