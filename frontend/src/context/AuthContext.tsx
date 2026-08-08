import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserProfile } from '../types/resume';
import { api } from '../services/api';

const MOCK_USER: User = {
  id: 1,
  email: 'alex.developer@example.com',
  full_name: 'Alex Rivera',
  is_active: true,
  created_at: new Date().toISOString(),
  profile: {
    id: 1,
    user_id: 1,
    phone: '+1 (555) 890-1234',
    address: 'Austin, TX',
    website: 'https://alexrivera.dev',
    github: 'https://github.com/alexrivera',
    linkedin: 'https://linkedin.com/in/alexrivera',
    twitter: 'https://twitter.com/alexrivera_dev',
    summary: 'Senior Full-Stack Architect specialized in modern cloud-native web platforms, high-performance API designs, and scalable UI engineering.',
    target_job_title: 'Staff Software Engineer',
    skills: [
      { name: 'TypeScript & React', level: 'Expert' },
      { name: 'Python & FastAPI', level: 'Expert' },
      { name: 'Node.js & GraphQL', level: 'Advanced' },
      { name: 'PostgreSQL & Redis', level: 'Advanced' },
      { name: 'Docker & Kubernetes', level: 'Advanced' }
    ],
    education: [
      {
        id: 'edu-master-1',
        institution: 'University of Texas at Austin',
        degree: 'M.S. in Computer Science',
        location: 'Austin, TX',
        startDate: '2016-08',
        endDate: '2018-05',
        gpa: '3.9 / 4.0'
      }
    ],
    experience: [
      {
        id: 'exp-master-1',
        company: 'Vanguard Tech Solutions',
        position: 'Lead Full-Stack Engineer',
        location: 'Austin, TX',
        startDate: '2021-01',
        endDate: 'Present',
        current: true,
        description: 'Led a team of 8 engineers building micro-frontend web applications and high-speed API services. Reduced bundle sizes by 45% and improved page load LCP by 1.8s.'
      }
    ],
    settings: {
      emailNotifications: true,
      autoSave: true,
      defaultTemplate: 'modern-executive'
    }
  }
};

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string) => Promise<void>;
  logout: () => void;
  updateProfile: (profileData: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const initAuth = async () => {
      const token = api.getToken();
      if (token) {
        try {
          const userData = await api.getMe();
          setUser(userData);
        } catch (err) {
          console.warn('Session expired or token invalid');
          api.setToken(null);
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email: string, password: string) => {
    const data = await api.login(email, password);
    api.setToken(data.access_token);
    setUser(data.user);
  };

  const register = async (email: string, password: string, fullName: string) => {
    const data = await api.register(email, password, fullName);
    api.setToken(data.access_token);
    setUser(data.user);
  };

  const logout = () => {
    api.setToken(null);
    setUser(null);
  };

  const updateProfile = async (profileData: Partial<UserProfile>) => {
    if (!user) return;
    try {
      const updated = await api.updateProfile(profileData);
      setUser((prev) => (prev ? { ...prev, profile: updated } : null));
    } catch (err) {
      // Fallback local update
      setUser((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          profile: {
            ...prev.profile,
            ...profileData,
          } as UserProfile,
        };
      });
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
