import React from 'react';
import type { ResumeContent, StylingConfig } from '../types/resume';

interface TemplateProps {
  content: ResumeContent;
  styling: StylingConfig;
}

export const ClassicTemplate: React.FC<TemplateProps> = ({ content, styling }) => {
  const { personalInfo, summary, experience, education, skills, projects, certifications, customSections, sectionOrder } = content;
  const primaryColor = styling.primaryColor || '#1e3a8a'; // Deep Navy Professional Accent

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
          <p className="text-sm font-semibold uppercase tracking-widest text-slate-600 mt-1">{personalInfo.title}</p>
        )}

        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-3 text-xs text-slate-600 font-sans">
          {personalInfo.location && <span>{personalInfo.location}</span>}
          {personalInfo.phone && <span>| {personalInfo.phone}</span>}
          {personalInfo.email && <span>| {personalInfo.email}</span>}
          {personalInfo.website && <span>| {personalInfo.website}</span>}
          {personalInfo.linkedin && <span>| LinkedIn</span>}
          {personalInfo.github && <span>| GitHub</span>}
        </div>
      </header>

      <div className="space-y-6">
        {sectionOrder.map((sectionKey) => {
          if (sectionKey === 'summary' && summary) {
            return (
              <section key="summary">
                <h2 className="text-xs font-bold uppercase tracking-widest border-b pb-1 mb-2 font-sans" style={{ color: primaryColor }}>
                  Professional Summary
                </h2>
                <p className="text-slate-800 leading-relaxed text-xs text-justify italic">{summary}</p>
              </section>
            );
          }

          if (sectionKey === 'experience' && experience.length > 0) {
            return (
              <section key="experience">
                <h2 className="text-xs font-bold uppercase tracking-widest border-b pb-1 mb-3 font-sans" style={{ color: primaryColor }}>
                  Work Experience
                </h2>
                <div className="space-y-4">
                  {experience.map((exp) => (
                    <div key={exp.id}>
                      <div className="flex justify-between items-baseline font-bold">
                        <span className="text-slate-900 text-xs">{exp.position}</span>
                        <span className="text-[11px] font-normal text-slate-500 font-sans">{exp.startDate} – {exp.current ? 'Present' : exp.endDate}</span>
                      </div>
                      <p className="text-xs italic font-semibold text-slate-700 mb-1">{exp.company} • {exp.location}</p>
                      <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-line font-sans">{exp.description}</p>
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
                        <p className="text-slate-700 italic">{edu.institution} {edu.location ? `• ${edu.location}` : ''}</p>
                        {edu.gpa && <p className="text-[11px] text-slate-500 font-sans">GPA: {edu.gpa}</p>}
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

          if (sectionKey === 'projects' && projects && projects.length > 0) {
            return (
              <section key="projects">
                <h2 className="text-xs font-bold uppercase tracking-widest border-b pb-1 mb-2 font-sans" style={{ color: primaryColor }}>
                  Key Projects
                </h2>
                <div className="space-y-3 font-sans">
                  {projects.map((proj) => (
                    <div key={proj.id} className="text-xs">
                      <div className="flex justify-between font-bold">
                        <span>{proj.title}</span>
                        {proj.link && <span className="text-[11px] font-normal text-blue-600">{proj.link}</span>}
                      </div>
                      <p className="text-slate-800 text-xs mt-0.5">{proj.description}</p>
                      {proj.technologies && proj.technologies.length > 0 && (
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          <span className="font-semibold text-slate-700">Technologies:</span> {proj.technologies.join(', ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (sectionKey === 'certifications' && certifications.length > 0) {
            return (
              <section key="certifications">
                <h2 className="text-xs font-bold uppercase tracking-widest border-b pb-1 mb-2 font-sans" style={{ color: primaryColor }}>
                  Certifications
                </h2>
                <div className="text-xs text-slate-800 space-y-1 font-sans">
                  {certifications.map((c) => (
                    <div key={c.id}>
                      <span className="font-bold">{c.name}</span> — {c.issuer} ({c.date})
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          const custom = customSections ? customSections.find((cs) => cs.id === sectionKey) : null;
          if (custom && custom.items.length > 0) {
            return (
              <section key={custom.id}>
                <h2 className="text-xs font-bold uppercase tracking-widest border-b pb-1 mb-2 font-sans" style={{ color: primaryColor }}>
                  {custom.title}
                </h2>
                <div className="space-y-2 text-xs font-sans">
                  {custom.items.map((item) => (
                    <div key={item.id}>
                      <div className="flex justify-between font-bold">
                        <span>{item.title}</span>
                        {item.date && <span className="font-normal text-[11px]">{item.date}</span>}
                      </div>
                      <p className="text-slate-800">{item.description}</p>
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
