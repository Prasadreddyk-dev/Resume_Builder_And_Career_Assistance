import React from 'react';
import { ResumeContent, StylingConfig } from '../types/resume';
import { Mail, Phone, MapPin, Globe, Linkedin, Github } from 'lucide-react';

interface TemplateProps {
  content: ResumeContent;
  styling: StylingConfig;
}

export const ExecutiveTemplate: React.FC<TemplateProps> = ({ content, styling }) => {
  const { personalInfo, summary, experience, education, skills, projects, certifications, customSections, sectionOrder } = content;
  const primaryColor = styling.primaryColor || '#2563eb';

  return (
    <div
      id="resume-pdf-document"
      className="w-full bg-white text-slate-900 shadow-2xl rounded-sm p-8 sm:p-12 mx-auto min-h-[1050px] text-sm print:p-0 print:shadow-none print:w-full"
      style={{
        fontFamily: styling.fontPairing || 'Inter, sans-serif',
      }}
    >
      {/* Header */}
      <header className="border-b-2 pb-6 mb-6" style={{ borderColor: primaryColor }}>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900" style={{ color: primaryColor }}>
          {personalInfo.fullName || 'Your Full Name'}
        </h1>
        {personalInfo.title && (
          <p className="text-lg font-semibold text-slate-600 mt-1">{personalInfo.title}</p>
        )}

        <div className="flex flex-wrap gap-y-2 gap-x-4 mt-4 text-xs text-slate-600">
          {personalInfo.email && (
            <span className="flex items-center space-x-1">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span>{personalInfo.email}</span>
            </span>
          )}
          {personalInfo.phone && (
            <span className="flex items-center space-x-1">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              <span>{personalInfo.phone}</span>
            </span>
          )}
          {personalInfo.location && (
            <span className="flex items-center space-x-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <span>{personalInfo.location}</span>
            </span>
          )}
          {personalInfo.website && (
            <span className="flex items-center space-x-1">
              <Globe className="w-3.5 h-3.5 text-slate-400" />
              <span>{personalInfo.website}</span>
            </span>
          )}
          {personalInfo.linkedin && (
            <span className="flex items-center space-x-1">
              <Linkedin className="w-3.5 h-3.5 text-slate-400" />
              <span>LinkedIn</span>
            </span>
          )}
          {personalInfo.github && (
            <span className="flex items-center space-x-1">
              <Github className="w-3.5 h-3.5 text-slate-400" />
              <span>GitHub</span>
            </span>
          )}
        </div>
      </header>

      {/* Sections rendering according to sectionOrder */}
      <div className="space-y-6">
        {sectionOrder.map((sectionKey) => {
          if (sectionKey === 'summary' && summary) {
            return (
              <section key="summary">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 border-b border-slate-200 pb-1">
                  Professional Summary
                </h2>
                <p className="text-slate-700 leading-relaxed text-justify">{summary}</p>
              </section>
            );
          }

          if (sectionKey === 'experience' && experience.length > 0) {
            return (
              <section key="experience">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 border-b border-slate-200 pb-1">
                  Work Experience
                </h2>
                <div className="space-y-4">
                  {experience.map((exp) => (
                    <div key={exp.id}>
                      <div className="flex justify-between items-baseline">
                        <h3 className="font-bold text-slate-900">{exp.position}</h3>
                        <span className="text-xs text-slate-500 font-medium">
                          {exp.startDate} – {exp.current ? 'Present' : exp.endDate}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs text-slate-600 mb-1">
                        <span className="font-semibold" style={{ color: primaryColor }}>{exp.company}</span>
                        <span>{exp.location}</span>
                      </div>
                      <p className="text-slate-700 text-xs leading-relaxed whitespace-pre-line">{exp.description}</p>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          if (sectionKey === 'education' && education.length > 0) {
            return (
              <section key="education">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 border-b border-slate-200 pb-1">
                  Education
                </h2>
                <div className="space-y-3">
                  {education.map((edu) => (
                    <div key={edu.id} className="flex justify-between items-start">
                      <div>
                        <h3 className="font-bold text-slate-900">{edu.degree}</h3>
                        <p className="text-xs text-slate-600 font-semibold" style={{ color: primaryColor }}>
                          {edu.institution} {edu.location ? `• ${edu.location}` : ''}
                        </p>
                        {edu.gpa && <p className="text-xs text-slate-500">GPA: {edu.gpa}</p>}
                      </div>
                      <span className="text-xs text-slate-500 font-medium">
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
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 border-b border-slate-200 pb-1">
                  Core Competencies & Skills
                </h2>
                <div className="flex flex-wrap gap-2">
                  {skills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 text-xs font-medium bg-slate-100 text-slate-800 rounded border border-slate-200"
                    >
                      {skill.name} <span className="text-slate-400 font-normal">({skill.level})</span>
                    </span>
                  ))}
                </div>
              </section>
            );
          }

          if (sectionKey === 'projects' && projects.length > 0) {
            return (
              <section key="projects">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 border-b border-slate-200 pb-1">
                  Featured Projects
                </h2>
                <div className="space-y-3">
                  {projects.map((proj) => (
                    <div key={proj.id}>
                      <div className="flex justify-between items-baseline">
                        <h3 className="font-bold text-slate-900">{proj.title}</h3>
                        {proj.link && (
                          <a href={proj.link} target="_blank" rel="noreferrer" className="text-xs underline text-blue-600">
                            View Project
                          </a>
                        )}
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{proj.description}</p>
                      {proj.technologies && proj.technologies.length > 0 && (
                        <p className="text-[11px] text-slate-500 mt-1">
                          <span className="font-medium">Tech Stack:</span> {proj.technologies.join(', ')}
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
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 border-b border-slate-200 pb-1">
                  Certifications
                </h2>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {certifications.map((cert) => (
                    <div key={cert.id} className="p-2 bg-slate-50 rounded border border-slate-200">
                      <p className="font-bold text-slate-800">{cert.name}</p>
                      <p className="text-slate-500 text-[11px]">{cert.issuer} • {cert.date}</p>
                    </div>
                  ))}
                </div>
              </section>
            );
          }

          // Custom Sections
          const custom = customSections.find((cs) => cs.id === sectionKey);
          if (custom && custom.items.length > 0) {
            return (
              <section key={custom.id}>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 border-b border-slate-200 pb-1">
                  {custom.title}
                </h2>
                <div className="space-y-3">
                  {custom.items.map((item) => (
                    <div key={item.id}>
                      <div className="flex justify-between items-baseline">
                        <h3 className="font-bold text-slate-900">{item.title}</h3>
                        {item.date && <span className="text-xs text-slate-500">{item.date}</span>}
                      </div>
                      {item.subtitle && <p className="text-xs font-semibold text-slate-600">{item.subtitle}</p>}
                      <p className="text-xs text-slate-700 leading-relaxed mt-0.5">{item.description}</p>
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
