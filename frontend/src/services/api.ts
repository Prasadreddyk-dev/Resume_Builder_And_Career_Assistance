import type { User, UserProfile, Resume, ResumeVersion, TemplateInfo, ATSAnalysisResult, InterviewGenerateResponse, InterviewFeedbackResponse } from '../types/resume';
import type { AssistantChatResponse } from '../types/assistant';

const API_BASE_URL = 'http://127.0.0.1:8000/api/v1';

class ApiService {
  private token: string | null = localStorage.getItem('auth_token');

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('auth_token', token);
    } else {
      localStorage.removeItem('auth_token');
    }
  }

  getToken(): string | null {
    if (this.token !== null) {
      return this.token;
    }
    return localStorage.getItem('auth_token');
  }

  private getHeaders() {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  private parseError(errorData: any, defaultMsg: string): string {
    if (typeof errorData?.detail === 'string') {
      return errorData.detail;
    }
    if (Array.isArray(errorData?.detail)) {
      return errorData.detail.map((e: any) => e.msg || e.detail || JSON.stringify(e)).join(', ');
    }
    return defaultMsg;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers = { ...this.getHeaders(), ...options.headers };

    try {
      const response = await fetch(url, { ...options, headers });
      if (!response.ok) {
        if (response.status === 401) {
          this.setToken(null);
        }
        const errorData = await response.json().catch(() => ({ detail: 'An error occurred' }));
        const errorMessage = this.parseError(errorData, `HTTP ${response.status}: ${response.statusText}`);
        throw new Error(errorMessage);
      }
      return await response.json();
    } catch (err: any) {
      console.warn(`Backend request to ${endpoint} failed:`, err.message);
      throw err;
    }
  }

  // Auth APIs
  async register(email: string, password: string, fullName: string) {
    return this.request<{ access_token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, full_name: fullName }),
    });
  }

  async login(email: string, password: string) {
    const formData = new URLSearchParams();
    formData.append('username', email);
    formData.append('password', password);

    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: formData,
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({ detail: 'Invalid credentials' }));
      const errorMessage = this.parseError(err, 'Incorrect email or password');
      throw new Error(errorMessage);
    }

    return await response.json();
  }

  async getMe() {
    return this.request<User>('/auth/me');
  }

  async forgotPassword(email: string) {
    return this.request<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async changePassword(currentPassword: string, newPassword: string) {
    return this.request<{ message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    });
  }

  // User Profile APIs
  async getProfile() {
    return this.request<UserProfile>('/users/profile');
  }

  async updateProfile(profileData: Partial<UserProfile>) {
    return this.request<UserProfile>('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  }

  // Resumes APIs
  async getResumes() {
    return this.request<Resume[]>('/resumes');
  }

  async createResume(title: string, targetRole?: string, templateId?: string, content?: any, styling?: any) {
    return this.request<Resume>('/resumes', {
      method: 'POST',
      body: JSON.stringify({ title, target_role: targetRole, template_id: templateId, content, styling }),
    });
  }

  async getResume(id: number) {
    return this.request<Resume>(`/resumes/${id}`);
  }

  async updateResume(id: number, data: Partial<Resume>) {
    return this.request<Resume>(`/resumes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteResume(id: number) {
    return this.request<{ message: string }>(`/resumes/${id}`, {
      method: 'DELETE',
    });
  }

  async duplicateResume(id: number) {
    return this.request<Resume>(`/resumes/${id}/duplicate`, {
      method: 'POST',
    });
  }

  async createVersionSnapshot(id: number, versionName: string) {
    return this.request<ResumeVersion>(`/resumes/${id}/versions?version_name=${encodeURIComponent(versionName)}`, {
      method: 'POST',
    });
  }

  async restoreVersion(resumeId: number, versionId: number) {
    return this.request<Resume>(`/resumes/${resumeId}/restore/${versionId}`, {
      method: 'POST',
    });
  }

  async analyzeAts(resumeId: number, jobDescription: string, targetRole?: string) {
    return this.request<ATSAnalysisResult>(`/resumes/${resumeId}/analyze-ats`, {
      method: 'POST',
      body: JSON.stringify({
        job_description: jobDescription,
        target_role: targetRole,
      }),
    });
  }

  // Interview Generator API
  async generateInterviewQuestions(resumeId: number, targetRole?: string, difficulty: string = 'Medium') {
    return this.request<InterviewGenerateResponse>('/interviews/generate', {
      method: 'POST',
      body: JSON.stringify({
        resume_id: resumeId,
        target_role: targetRole,
        difficulty: difficulty,
      }),
    });
  }

  // Interview Answer Evaluation API
  async evaluateInterviewAnswer(params: {
    question_id?: string;
    question: string;
    user_answer: string;
    category?: string;
    difficulty?: string;
    skill_tag?: string;
    model_answer?: string;
  }) {
    return this.request<InterviewFeedbackResponse>('/interviews/evaluate', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  // AI Career Assistant Chat API
  async sendAssistantMessage(params: {
    section: 'resume_career' | 'company_interview' | string;
    message: string;
    history?: { role: string; content: string }[];
  }) {
    return this.request<AssistantChatResponse>('/assistant/chat', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  // Templates API
  async getTemplates() {
    return this.request<TemplateInfo[]>('/templates');
  }
}

export const api = new ApiService();
