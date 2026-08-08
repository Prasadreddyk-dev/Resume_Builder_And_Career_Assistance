import React from 'react';
import { ResumeContent, StylingConfig } from '../types/resume';

interface TemplateProps {
  content: ResumeContent;
  styling: StylingConfig;
}

export const ClassicTemplate: React.FC<TemplateProps> = ({ content, styling }) => {
  const { personalInfo, summary, experience, education, skills, projects, certifications, customSections, sectionOrder } = content;
  const primaryColor = styling.primaryColor || '#92400e'; // Warm corporate amber/gold accent

  return (
    <div
      id="resume-pdf-document"
      className="w-full bg-white text-slate-900 shadow-2xl rounded-sm p-8 sm:p-12 mx-auto min-h-[1050px] text-sm print:p-0 print:shadow-none print:w-full"
      style={{
        fontFamily: styling.fontPairing || 'Playfair Display, Georgia, serif',
      }}
    >
      {/* Header */}
      <header className="text-center border-b-2 pb-5 mb-6" style={{ borderColor: primaryColor }}>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900" style={{ color: primaryColor }}>
          {personalInfo.fullName || 'Your Full Name'}
        </h1>
        {personalInfo.title && (
          <p className="text-sm italic text-slate-700 mt-1">{personalInfo.title}</p>
        )}

        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-3 text-xs text-slate-600 font-sans">
          {personalInfo.location && <span>{personalInfo.location}</span>}
          {personalInfo.phone && <span>| {personalInfo.phone}</span>}
          {personalInfo.email && <span>| {personalInfo.email}</span>}
          {personalInfo.website && <span>| {personalInfo.website}</span>}
        </div>
      </header>

      <div className="space-y-6">
        {sectionOrder.map((sectionKey) => {
          if (sectionKey === 'summary' && summary) {
            return (
              <section key="summary">
                <h2 className="text-xs font-bold uppercase tracking-widest border-b pb-1 mb-2 font-sans" style={{ color: primaryColor }}>
                  Executive Summary
                </h2>
                <p className="text-slate-800 leading-relaxed text-xs text-justify italic">{summary}</p>
              </section>
            );
          }

          if (sectionKey === 'experience' && experience.length > 0) {
            return (
              <section key="experience">
                <h2 className="text-xs font-bold uppercase tracking-widest border-b pb-1 mb-3 font-sans" style={{ color: primaryColor }}>
                  Experience
                </h2>
                <div className="space-y-4">
                  {experience.map((exp) => (
                    <div key={exp.id}>
                      <div className="flex justify-between items-baseline font-bold">
                        <span className="text-slate-900 text-xs">{exp.position}</span>
                        <span className="text-[11px] font-normal text-slate-500 font-sans">{exp.startDate} – {exp.current ? 'Present' : exp.endDate}</span>
                      </div>
                      <p className="text-xs italic text-slate-700 mb-1">{exp.company} — {exp.location}</p>
                      <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-line">{exp.description}</p>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (sectionKey === 'education' && education.length > 0) {
            return (
              <section key="education">
                <h2 className="text-xs font-bold uppercase tracking-widest border-b pb-1 mb-3 font-sans" style={{ color: primaryColor }}>
                  Education
                </h2>
                <div className="space-y-2">
                  {education.map((edu) => (
                    <div key={edu.id} className="flex justify-between items-baseline text-xs">
                      <div>
                        <span className="font-bold text-slate-900">{edu.degree}</span>
                        <p className="text-slate-700 italic">{edu.institution}</p>
                      </div>
                      <span className="text-[11px] text-slate-500 font-sans">{edu.startDate} – {edu.endDate}</span>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (sectionKey === 'skills' && skills.length > 0) {
            return (
              <section key="skills">
                <h2 className="text-xs font-bold uppercase tracking-widest border-b pb-1 mb-2 font-sans" style={{ color: primaryColor }}>
                  Skills & Expertise
                </h2>
                <p className="text-xs text-slate-800 leading-relaxed font-sans">
                  {skills.map((s) => s.name).join(' • ')}
                </p>
              </section>
            );
          }

          if (sectionKey === 'certifications' && certifications.length > 0) {
            return (
              <section key="certifications">
                <h2 className="text-xs font-bold uppercase tracking-widest border-b pb-1 mb-2 font-sans" style={{ color: primaryColor }}>
                  Honors & Certifications
                </h2>
                <div className="text-xs text-slate-800 space-y-1">
                  {certifications.map((c) => (
                    <div key={c.id}>
                      <span className="font-bold">{c.name}</span> — {c.issuer} ({c.date})
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          return null;
        })}
      </div>
    </div>
  );
};
