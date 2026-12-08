import React from 'react';
import type { ResumeContent, StylingConfig } from '../types/resume';

interface TemplateProps {
  content: ResumeContent;
  styling: StylingConfig;
}

export const MinimalistTemplate: React.FC<TemplateProps> = ({ content, styling }) => {
  const { personalInfo, summary, experience, education, skills, projects, certifications, customSections, sectionOrder } = content;

  return (
    <div
      id="resume-pdf-document"
      className="w-full bg-white text-slate-950 shadow-2xl rounded-sm p-8 sm:p-12 mx-auto min-h-[1050px] text-sm print:p-0 print:shadow-none print:w-full"
      style={{
        fontFamily: styling.fontPairing || 'Inter, sans-serif',
      }}
    >
      {/* Header */}
      <header className="text-center pb-4 mb-6 border-b border-black">
        <h1 className="text-3xl font-bold tracking-tight text-black uppercase">
          {personalInfo.fullName || 'Your Full Name'}
        </h1>
        {personalInfo.title && (
          <p className="text-sm font-medium text-slate-700 mt-1 uppercase tracking-widest">{personalInfo.title}</p>
        )}

        <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 mt-3 text-xs text-slate-800 font-normal">
          {personalInfo.location && <span>{personalInfo.location}</span>}
          {personalInfo.phone && <span>• {personalInfo.phone}</span>}
          {personalInfo.email && <span>• {personalInfo.email}</span>}
          {personalInfo.website && <span>• {personalInfo.website}</span>}
          {personalInfo.linkedin && <span>• LinkedIn</span>}
          {personalInfo.github && <span>• GitHub</span>}
        </div>
      </header>

      {/* Sections */}
      <div className="space-y-5">
        {sectionOrder.map((sectionKey) => {
          if (sectionKey === 'summary' && summary) {
            return (
              <section key="summary">
                <h2 className="text-xs font-bold uppercase tracking-wider text-black border-b border-black pb-0.5 mb-2">
                  Summary
                </h2>
                <p className="text-slate-900 leading-relaxed text-xs text-justify">{summary}</p>
              </section>
            );
          }

          if (sectionKey === 'experience' && experience.length > 0) {
            return (
              <section key="experience">
                <h2 className="text-xs font-bold uppercase tracking-wider text-black border-b border-black pb-0.5 mb-3">
                  Professional Experience
                </h2>
                <div className="space-y-3">
                  {experience.map((exp) => (
                    <div key={exp.id}>
                      <div className="flex justify-between items-baseline">
                        <span className="font-bold text-black text-xs">
                          {exp.company} — <span className="italic font-normal">{exp.position}</span>
                        </span>
                        <span className="text-[11px] text-slate-700 font-mono">
                          {exp.startDate} – {exp.current ? 'Present' : exp.endDate}
                        </span>
                      </div>
                      <p className="text-slate-800 text-[11.5px] leading-relaxed mt-1">{exp.description}</p>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (sectionKey === 'education' && education.length > 0) {
            return (
              <section key="education">
                <h2 className="text-xs font-bold uppercase tracking-wider text-black border-b border-black pb-0.5 mb-2">
                  Education
                </h2>
                <div className="space-y-2">
                  {education.map((edu) => (
                    <div key={edu.id} className="flex justify-between items-baseline text-xs">
                      <div>
                        <span className="font-bold text-black">{edu.institution}</span>, {edu.degree}
                        {edu.gpa && <span className="text-slate-600"> (GPA: {edu.gpa})</span>}
                      </div>
                      <span className="text-[11px] text-slate-700 font-mono">
                        {edu.startDate} – {edu.endDate}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (sectionKey === 'skills' && skills.length > 0) {
            return (
              <section key="skills">
                <h2 className="text-xs font-bold uppercase tracking-wider text-black border-b border-black pb-0.5 mb-2">
                  Technical Skills
                </h2>
                <p className="text-xs text-slate-900 leading-normal">
                  {skills.map((s) => s.name).join(' • ')}
                </p>
              </section>
            );
          }

          if (sectionKey === 'projects' && projects.length > 0) {
            return (
              <section key="projects">
                <h2 className="text-xs font-bold uppercase tracking-wider text-black border-b border-black pb-0.5 mb-2">
                  Key Projects
                </h2>
                <div className="space-y-2">
                  {projects.map((proj) => (
                    <div key={proj.id} className="text-xs">
                      <span className="font-bold text-black">{proj.title}</span>
                      {proj.technologies && proj.technologies.length > 0 && (
                        <span className="text-slate-600 font-normal"> [{proj.technologies.join(', ')}]</span>
                      )}
                      : <span className="text-slate-800">{proj.description}</span>
                      {proj.link && <span className="text-slate-600 italic"> ({proj.link})</span>}
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (sectionKey === 'certifications' && certifications.length > 0) {
            return (
              <section key="certifications">
                <h2 className="text-xs font-bold uppercase tracking-wider text-black border-b border-black pb-0.5 mb-2">
                  Certifications
                </h2>
                <div className="text-xs text-slate-800 space-y-1">
                  {certifications.map((c) => (
                    <div key={c.id}>
                      <span className="font-semibold">{c.name}</span> — {c.issuer} ({c.date})
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          const custom = customSections.find((cs) => cs.id === sectionKey);
          if (custom && custom.items.length > 0) {
            return (
              <section key={custom.id}>
                <h2 className="text-xs font-bold uppercase tracking-wider text-black border-b border-black pb-0.5 mb-2">
                  {custom.title}
                </h2>
                <div className="space-y-2 text-xs">
                  {custom.items.map((item) => (
                    <div key={item.id}>
                      <div className="flex justify-between font-bold">
                        <span>{item.title}</span>
                        {item.date && <span className="font-mono font-normal text-[11px]">{item.date}</span>}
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
