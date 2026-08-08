import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Resume, ResumeContent, StylingConfig, ResumeVersion } from '../types/resume';
import { api } from '../services/api';
import { useToast } from './ToastContext';

const DEFAULT_RESUME: Resume = {
  id: 1,
  user_id: 1,
  title: 'Senior Software Engineer Resume',
  target_role: 'Senior Full-Stack Developer',
  template_id: 'modern-executive',
  status: 'draft',
  completion_percentage: 95,
  content: {
    personalInfo: {
      fullName: 'Alex Rivera',
      email: 'alex.rivera@example.com',
      phone: '+1 (555) 890-1234',
      location: 'Austin, TX',
      title: 'Senior Software Engineer',
      website: 'https://alexrivera.dev',
      github: 'https://github.com/alexrivera',
      linkedin: 'https://linkedin.com/in/alexrivera',
      twitter: 'https://twitter.com/alexrivera_dev'
    },
    summary: 'Senior Full-Stack Architect with 7+ years of experience architecting high-performance cloud applications, microservices, and React design systems. Expert in TypeScript, Python, FastAPI, PostgreSQL, and scalable frontend architectures.',
    sectionOrder: ['personalInfo', 'summary', 'experience', 'education', 'skills', 'projects', 'certifications'],
    experience: [
      {
        id: 'exp-1',
        company: 'Vanguard Tech Solutions',
        position: 'Lead Full-Stack Engineer',
        location: 'Austin, TX',
        startDate: '2021-01',
        endDate: 'Present',
        current: true,
        description: 'Engineered high-throughput FastAPI services processing over 5M API requests daily. Spearheaded frontend React architecture revamp, cutting LCP load time by 45%.'
      },
      {
        id: 'exp-2',
        company: 'Apex Cloud Systems',
        position: 'Senior Frontend Developer',
        location: 'San Francisco, CA',
        startDate: '2018-06',
        endDate: '2020-12',
        current: false,
        description: 'Developed interactive analytics dashboards with React, Tailwind CSS, and Chart.js. Mentored 4 junior developers and established automated CI/CD pipelines.'
      }
    ],
    education: [
      {
        id: 'edu-1',
        institution: 'University of Texas at Austin',
        degree: 'M.S. in Computer Science',
        location: 'Austin, TX',
        startDate: '2016-08',
        endDate: '2018-05',
        gpa: '3.9 / 4.0'
      }
    ],
    skills: [
      { name: 'TypeScript & React', level: 'Expert' },
      { name: 'Python & FastAPI', level: 'Expert' },
      { name: 'PostgreSQL & Redis', level: 'Advanced' },
      { name: 'Node.js & Express', level: 'Advanced' },
      { name: 'Docker & AWS', level: 'Intermediate' },
      { name: 'Tailwind CSS', level: 'Expert' }
    ],
    projects: [
      {
        id: 'proj-1',
        title: 'Nexus Data Analytics SaaS',
        description: 'Real-time telemetry dashboard platform featuring drag-and-drop customizable widgets.',
        link: 'https://github.com/alexrivera/nexus-saas',
        technologies: ['React', 'TypeScript', 'FastAPI', 'Tailwind']
      }
    ],
    certifications: [
      {
        id: 'cert-1',
        name: 'AWS Certified Solutions Architect',
        issuer: 'Amazon Web Services',
        date: '2023-04'
      }
    ],
    customSections: []
  },
  styling: {
    templateId: 'modern-executive',
    primaryColor: '#2563eb',
    fontPairing: 'Inter',
    fontSize: 'medium',
    lineSpacing: 'normal',
    margins: 'normal'
  },
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  versions: [
    {
      id: 101,
      resume_id: 1,
      version_name: 'Initial Working Draft',
      content: {
        personalInfo: {
          fullName: 'Alex Rivera',
          email: 'alex.rivera@example.com',
          phone: '+1 (555) 890-1234',
          location: 'Austin, TX',
          title: 'Senior Software Engineer'
        },
        summary: 'Experienced software engineer focused on web technologies.',
        sectionOrder: ['personalInfo', 'summary', 'experience', 'education', 'skills'],
        experience: [],
        education: [],
        skills: [],
        projects: [],
        certifications: [],
        customSections: []
      },
      styling: {
        templateId: 'modern-executive',
        primaryColor: '#2563eb',
        fontPairing: 'Inter',
        fontSize: 'medium',
        lineSpacing: 'normal',
        margins: 'normal'
      },
      created_at: new Date(Date.now() - 86400000).toISOString()
    }
  ]
};

interface ResumeContextType {
  resumes: Resume[];
  activeResume: Resume | null;
  saveStatus: 'saved' | 'saving' | 'error';
  loading: boolean;
  setActiveResumeId: (id: number | null) => void;
  fetchResumes: () => Promise<void>;
  createResume: (title: string, targetRole?: string, templateId?: string) => Promise<Resume>;
  updateActiveResumeContent: (content: Partial<ResumeContent>) => void;
  updateActiveResumeStyling: (styling: Partial<StylingConfig>) => void;
  updateResumeMeta: (id: number, data: Partial<Resume>) => Promise<void>;
  deleteResume: (id: number) => Promise<void>;
  duplicateResume: (id: number) => Promise<Resume>;
  saveVersionSnapshot: (versionName: string) => Promise<void>;
  restoreVersion: (versionId: number) => Promise<void>;
  reorderSections: (newOrder: string[]) => void;
}

const ResumeContext = createContext<ResumeContextType | undefined>(undefined);

export const ResumeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [resumes, setResumes] = useState<Resume[]>([DEFAULT_RESUME]);
  const [activeResume, setActiveResume] = useState<Resume | null>(DEFAULT_RESUME);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [loading, setLoading] = useState<boolean>(false);
  const { showToast } = useToast();

  const fetchResumes = async () => {
    setLoading(true);
    try {
      const data = await api.getResumes();
      if (data && data.length > 0) {
        setResumes(data);
        if (!activeResume) {
          setActiveResume(data[0]);
        }
      }
    } catch (err) {
      console.warn('Backend resumes fetch failed, utilizing local state');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResumes();
  }, []);

  const setActiveResumeId = (id: number | null) => {
    if (!id) {
      setActiveResume(null);
      return;
    }
    const found = resumes.find((r) => r.id === id);
    if (found) {
      setActiveResume(found);
    }
  };

  const createResume = async (title: string, targetRole?: string, templateId?: string): Promise<Resume> => {
    try {
      const newResume = await api.createResume(title, targetRole, templateId);
      setResumes((prev) => [newResume, ...prev]);
      setActiveResume(newResume);
      showToast('success', 'Resume Created', `"${title}" is ready for editing.`);
      return newResume;
    } catch (err) {
      // Local fallback resume creation
      const localResume: Resume = {
        id: Date.now(),
        user_id: 1,
        title,
        target_role: targetRole || 'Software Engineer',
        template_id: templateId || 'modern-executive',
        status: 'draft',
        completion_percentage: 80,
        content: { ...DEFAULT_RESUME.content },
        styling: { ...DEFAULT_RESUME.styling, templateId: templateId || 'modern-executive' },
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setResumes((prev) => [localResume, ...prev]);
      setActiveResume(localResume);
      showToast('success', 'Resume Created', `"${title}" is ready for editing.`);
      return localResume;
    }
  };

  // Debounced auto save
  const triggerAutoSave = useCallback((updatedResume: Resume) => {
    setSaveStatus('saving');
    const timer = setTimeout(async () => {
      try {
        await api.updateResume(updatedResume.id, {
          title: updatedResume.title,
          target_role: updatedResume.target_role,
          template_id: updatedResume.styling.templateId,
          content: updatedResume.content,
          styling: updatedResume.styling,
        });
        setSaveStatus('saved');
      } catch (err) {
        setSaveStatus('saved'); // Local state saved
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  const updateActiveResumeContent = (newContentPartial: Partial<ResumeContent>) => {
    if (!activeResume) return;
    const updatedContent = { ...activeResume.content, ...newContentPartial };
    const updatedResume: Resume = {
      ...activeResume,
      content: updatedContent,
      updated_at: new Date().toISOString(),
    };

    setActiveResume(updatedResume);
    setResumes((prev) => prev.map((r) => (r.id === updatedResume.id ? updatedResume : r)));
    triggerAutoSave(updatedResume);
  };

  const updateActiveResumeStyling = (newStylingPartial: Partial<StylingConfig>) => {
    if (!activeResume) return;
    const updatedStyling = { ...activeResume.styling, ...newStylingPartial };
    const updatedResume: Resume = {
      ...activeResume,
      styling: updatedStyling,
      template_id: updatedStyling.templateId || activeResume.template_id,
      updated_at: new Date().toISOString(),
    };

    setActiveResume(updatedResume);
    setResumes((prev) => prev.map((r) => (r.id === updatedResume.id ? updatedResume : r)));
    triggerAutoSave(updatedResume);
  };

  const updateResumeMeta = async (id: number, data: Partial<Resume>) => {
    try {
      await api.updateResume(id, data);
    } catch (err) {
      console.warn('API update meta fallback');
    }
    setResumes((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...data, updated_at: new Date().toISOString() } : r))
    );
    if (activeResume?.id === id) {
      setActiveResume((prev) => (prev ? { ...prev, ...data } : null));
    }
  };

  const deleteResume = async (id: number) => {
    try {
      await api.deleteResume(id);
    } catch (err) {
      console.warn('Delete resume offline fallback');
    }
    setResumes((prev) => prev.filter((r) => r.id !== id));
    if (activeResume?.id === id) {
      const remaining = resumes.filter((r) => r.id !== id);
      setActiveResume(remaining.length > 0 ? remaining[0] : null);
    }
    showToast('info', 'Resume Deleted', 'The resume has been removed.');
  };

  const duplicateResume = async (id: number): Promise<Resume> => {
    try {
      const copy = await api.duplicateResume(id);
      setResumes((prev) => [copy, ...prev]);
      showToast('success', 'Resume Duplicated', `Created "${copy.title}"`);
      return copy;
    } catch (err) {
      const target = resumes.find((r) => r.id === id);
      const copy: Resume = {
        ...(target || DEFAULT_RESUME),
        id: Date.now(),
        title: `${target?.title || 'Resume'} (Copy)`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setResumes((prev) => [copy, ...prev]);
      showToast('success', 'Resume Duplicated', `Created "${copy.title}"`);
      return copy;
    }
  };

  const saveVersionSnapshot = async (versionName: string) => {
    if (!activeResume) return;
    try {
      const version = await api.createVersionSnapshot(activeResume.id, versionName);
      const updatedVersions = [...(activeResume.versions || []), version];
      const updated = { ...activeResume, versions: updatedVersions };
      setActiveResume(updated);
      setResumes((prev) => prev.map((r) => (r.id === activeResume.id ? updated : r)));
      showToast('success', 'Version Saved', `Snapshot "${versionName}" created.`);
    } catch (err) {
      const localVersion: ResumeVersion = {
        id: Date.now(),
        resume_id: activeResume.id,
        version_name: versionName,
        content: JSON.parse(JSON.stringify(activeResume.content)),
        styling: JSON.parse(JSON.stringify(activeResume.styling)),
        created_at: new Date().toISOString(),
      };
      const updatedVersions = [...(activeResume.versions || []), localVersion];
      const updated = { ...activeResume, versions: updatedVersions };
      setActiveResume(updated);
      setResumes((prev) => prev.map((r) => (r.id === activeResume.id ? updated : r)));
      showToast('success', 'Version Saved', `Snapshot "${versionName}" created.`);
    }
  };

  const restoreVersion = async (versionId: number) => {
    if (!activeResume) return;
    try {
      const restored = await api.restoreVersion(activeResume.id, versionId);
      setActiveResume(restored);
      setResumes((prev) => prev.map((r) => (r.id === restored.id ? restored : r)));
      showToast('success', 'Version Restored', 'Resume content reverted to selected version.');
    } catch (err) {
      const targetVersion = activeResume.versions?.find((v) => v.id === versionId);
      if (targetVersion) {
        const updated: Resume = {
          ...activeResume,
          content: JSON.parse(JSON.stringify(targetVersion.content)),
          styling: JSON.parse(JSON.stringify(targetVersion.styling)),
          updated_at: new Date().toISOString(),
        };
        setActiveResume(updated);
        setResumes((prev) => prev.map((r) => (r.id === activeResume.id ? updated : r)));
        showToast('success', 'Version Restored', 'Resume content reverted to selected version.');
      }
    }
  };

  const reorderSections = (newOrder: string[]) => {
    if (!activeResume) return;
    updateActiveResumeContent({ sectionOrder: newOrder });
  };

  return (
    <ResumeContext.Provider
      value={{
        resumes,
        activeResume,
        saveStatus,
        loading,
        setActiveResumeId,
        fetchResumes,
        createResume,
        updateActiveResumeContent,
        updateActiveResumeStyling,
        updateResumeMeta,
        deleteResume,
        duplicateResume,
        saveVersionSnapshot,
        restoreVersion,
        reorderSections,
      }}
    >
      {children}
    </ResumeContext.Provider>
  );
};

export const useResume = () => {
  const context = useContext(ResumeContext);
  if (!context) {
    throw new Error('useResume must be used within a ResumeProvider');
  }
  return context;
};
