import React from 'react';
import type { ResumeContent, StylingConfig } from '../types/resume';
import { ExecutiveTemplate } from './ExecutiveTemplate';
import { MinimalistTemplate } from './MinimalistTemplate';
import { TechTemplate } from './TechTemplate';
import { ClassicTemplate } from './ClassicTemplate';

interface TemplateRendererProps {
  content: ResumeContent;
  styling: StylingConfig;
}

export const TemplateRenderer: React.FC<TemplateRendererProps> = ({ content, styling }) => {
  switch (styling.templateId) {
    case 'minimalist-standard':
      return <MinimalistTemplate content={content} styling={styling} />;
    case 'creative-tech':
      return <TechTemplate content={content} styling={styling} />;
    case 'corporate-classic':
      return <ClassicTemplate content={content} styling={styling} />;
    case 'modern-executive':
    default:
      return <ExecutiveTemplate content={content} styling={styling} />;
  }
};
