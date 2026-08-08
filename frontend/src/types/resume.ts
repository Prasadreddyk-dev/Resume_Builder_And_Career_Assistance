export interface PersonalInfo {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  title: string;
  website?: string;
  github?: string;
  linkedin?: string;
  twitter?: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  position: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  location: string;
  startDate: string;
  endDate: string;
  gpa?: string;
}

export interface SkillItem {
  name: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
}

export interface ProjectItem {
  id: string;
  title: string;
  description: string;
  link?: string;
  technologies: string[];
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  date: string;
}

export interface CustomSectionItem {
  id: string;
  title: string;
  subtitle?: string;
  date?: string;
  description: string;
}

export interface CustomSection {
  id: string;
  title: string;
  items: CustomSectionItem[];
}

export interface ResumeContent {
  personalInfo: PersonalInfo;
  summary: string;
  sectionOrder: string[];
  experience: ExperienceItem[];
  education: EducationItem[];
  skills: SkillItem[];
  projects: ProjectItem[];
  certifications: CertificationItem[];
  customSections: CustomSection[];
}

export interface StylingConfig {
  templateId: 'modern-executive' | 'minimalist-standard' | 'creative-tech' | 'corporate-classic' | string;
  primaryColor: string;
  fontPairing: 'Inter' | 'Roboto' | 'Playfair Display' | 'Outfit' | string;
  fontSize: 'small' | 'medium' | 'large';
  lineSpacing: 'compact' | 'normal' | 'relaxed';
  margins: 'compact' | 'normal' | 'wide';
}

export interface ResumeVersion {
  id: number;
  resume_id: number;
  version_name: string;
  content: ResumeContent;
  styling: StylingConfig;
  created_at: string;
}

export interface Resume {
  id: number;
  user_id: number;
  title: string;
  target_role: string;
  template_id: string;
  status: 'draft' | 'published';
  completion_percentage: number;
  content: ResumeContent;
  styling: StylingConfig;
  created_at: string;
  updated_at: string;
  versions?: ResumeVersion[];
}

export interface UserProfile {
  id: number;
  user_id: number;
  phone?: string;
  address?: string;
  website?: string;
  github?: string;
  linkedin?: string;
  twitter?: string;
  summary?: string;
  target_job_title?: string;
  skills: SkillItem[];
  education: EducationItem[];
  experience: ExperienceItem[];
  settings: Record<string, any>;
}

export interface User {
  id: number;
  email: string;
  full_name?: string;
  is_active: boolean;
  created_at: string;
  profile?: UserProfile;
}

export interface TemplateInfo {
  id: string;
  name: string;
  category: string;
  description: string;
  badge: string;
  atsScore: number;
  previewBg: string;
}
