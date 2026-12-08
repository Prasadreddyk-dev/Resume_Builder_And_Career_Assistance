import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import type { Resume, ResumeContent, StylingConfig } from '../types/resume';
import { api } from '../services/api';
import { useToast } from './ToastContext';
import { useAuth } from './AuthContext';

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
  const { user } = useAuth();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [activeResume, setActiveResume] = useState<Resume | null>(null);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [loading, setLoading] = useState<boolean>(false);
  const { showToast } = useToast();
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchResumes = useCallback(async () => {
    if (!api.getToken()) {
      setResumes([]);
      setActiveResume(null);
      return;
    }
    setLoading(true);
    try {
      const data = await api.getResumes();
      setResumes(data || []);
      setActiveResume((prev) => {
        if (!data || data.length === 0) return null;
        if (prev && data.some((r) => r.id === prev.id)) {
          return data.find((r) => r.id === prev.id) || data[0];
        }
        return data[0];
      });
    } catch (err) {
      console.warn('Backend resumes fetch failed:', err);
      setResumes([]);
      setActiveResume(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setResumes([]);
    setActiveResume(null);
    if (user) {
      fetchResumes();
    }
  }, [user?.id, fetchResumes]);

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
    } catch (err: any) {
      showToast('error', 'Creation Failed', err.message || 'Failed to create resume.');
      throw err;
    }
  };

  // Debounced auto save
  const triggerAutoSave = useCallback((updatedResume: Resume) => {
    setSaveStatus('saving');
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }
    autoSaveTimerRef.current = setTimeout(async () => {
      try {
        const saved = await api.updateResume(updatedResume.id, {
          title: updatedResume.title,
          target_role: updatedResume.target_role,
          template_id: updatedResume.styling.templateId,
          content: updatedResume.content,
          styling: updatedResume.styling,
        });
        setActiveResume((prev) => (prev && prev.id === saved.id ? saved : prev));
        setResumes((prev) => prev.map((r) => (r.id === saved.id ? saved : r)));
        setSaveStatus('saved');
      } catch (err: any) {
        console.error('Failed to save resume:', err);
        setSaveStatus('error');
        showToast('error', 'Save Failed', err.message || 'Could not save resume changes to backend.');
      }
    }, 600);
  }, [showToast]);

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
    setSaveStatus('saving');
    try {
      const updated = await api.updateResume(id, data);
      setResumes((prev) => prev.map((r) => (r.id === id ? updated : r)));
      if (activeResume?.id === id) {
        setActiveResume(updated);
      }
      setSaveStatus('saved');
    } catch (err: any) {
      setSaveStatus('error');
      showToast('error', 'Update Failed', err.message || 'Failed to update resume title/role.');
    }
  };

  const deleteResume = async (id: number) => {
    try {
      await api.deleteResume(id);
      setResumes((prev) => {
        const remaining = prev.filter((r) => r.id !== id);
        if (activeResume?.id === id) {
          setActiveResume(remaining.length > 0 ? remaining[0] : null);
        }
        return remaining;
      });
      showToast('info', 'Resume Deleted', 'The resume has been removed.');
    } catch (err: any) {
      showToast('error', 'Delete Failed', err.message || 'Failed to delete resume.');
    }
  };

  const duplicateResume = async (id: number): Promise<Resume> => {
    try {
      const copy = await api.duplicateResume(id);
      setResumes((prev) => [copy, ...prev]);
      showToast('success', 'Resume Duplicated', `Created "${copy.title}"`);
      return copy;
    } catch (err: any) {
      showToast('error', 'Duplicate Failed', err.message || 'Failed to duplicate resume.');
      throw err;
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
    } catch (err: any) {
      showToast('error', 'Snapshot Failed', err.message || 'Failed to save version snapshot.');
    }
  };

  const restoreVersion = async (versionId: number) => {
    if (!activeResume) return;
    try {
      const restored = await api.restoreVersion(activeResume.id, versionId);
      setActiveResume(restored);
      setResumes((prev) => prev.map((r) => (r.id === restored.id ? restored : r)));
      showToast('success', 'Version Restored', 'Resume content reverted to selected version.');
    } catch (err: any) {
      showToast('error', 'Restore Failed', err.message || 'Failed to restore version snapshot.');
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
