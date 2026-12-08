import React from 'react';
import type { ResumeContent, StylingConfig } from '../types/resume';
import { Mail, Phone, MapPin, Globe, Code, Award, GraduationCap, Briefcase } from 'lucide-react';

interface TemplateProps {
  content: ResumeContent;
  styling: StylingConfig;
}

export const TechTemplate: React.FC<TemplateProps> = ({ content, styling }) => {
  const { personalInfo, summary, experience, education, skills, projects, certifications, customSections } = content;
  const primaryColor = styling.primaryColor || '#0d9488'; // Teal default

  return (
    <div
      id="resume-pdf-document"
      className="w-full bg-white text-slate-800 shadow-2xl rounded-sm p-8 sm:p-10 mx-auto min-h-[1050px] text-xs print:p-0 print:shadow-none print:w-full"
      style={{
        fontFamily: styling.fontPairing || 'Inter, sans-serif',
      }}
    >
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start border-b-2 pb-6 mb-6" style={{ borderColor: primaryColor }}>
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900" style={{ color: primaryColor }}>
            {personalInfo.fullName || 'Your Name'}
          </h1>
          <p className="text-sm font-semibold text-slate-600 mt-0.5">{personalInfo.title}</p>
          {summary && <p className="text-slate-600 text-xs mt-3 max-w-xl leading-relaxed">{summary}</p>}
        </div>

        <div className="mt-4 sm:mt-0 space-y-1.5 text-right text-slate-600 text-[11px]">
          {personalInfo.email && <div className="flex items-center sm:justify-end space-x-1.5"><Mail className="w-3 h-3 text-slate-400" /><span>{personalInfo.email}</span></div>}
          {personalInfo.phone && <div className="flex items-center sm:justify-end space-x-1.5"><Phone className="w-3 h-3 text-slate-400" /><span>{personalInfo.phone}</span></div>}
          {personalInfo.location && <div className="flex items-center sm:justify-end space-x-1.5"><MapPin className="w-3 h-3 text-slate-400" /><span>{personalInfo.location}</span></div>}
          {personalInfo.website && <div className="flex items-center sm:justify-end space-x-1.5"><Globe className="w-3 h-3 text-slate-400" /><span>{personalInfo.website}</span></div>}
          {personalInfo.linkedin && <div className="flex items-center sm:justify-end space-x-1.5"><Globe className="w-3 h-3 text-slate-400" /><span>LinkedIn</span></div>}
          {personalInfo.github && <div className="flex items-center sm:justify-end space-x-1.5"><Code className="w-3 h-3 text-slate-400" /><span>GitHub</span></div>}
        </div>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Sidebar Column */}
        <div className="space-y-6">
          {/* Skills Badges */}
          {skills.length > 0 && (
            <div>
              <h2 className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">
                <Code className="w-3.5 h-3.5" style={{ color: primaryColor }} />
                <span>Skills & Tech</span>
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {skills.map((s, i) => (
                  <span key={i} className="px-2 py-1 bg-slate-100 border border-slate-200 rounded-md text-[11px] font-medium text-slate-800">
                    {s.name} <span className="text-slate-400 font-normal">({s.level})</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Education */}
          {education.length > 0 && (
            <div>
              <h2 className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">
                <GraduationCap className="w-3.5 h-3.5" style={{ color: primaryColor }} />
                <span>Education</span>
              </h2>
              <div className="space-y-3">
                {education.map((e) => (
                  <div key={e.id} className="text-xs">
                    <p className="font-bold text-slate-900">{e.degree}</p>
                    <p className="text-slate-600 font-medium" style={{ color: primaryColor }}>{e.institution}</p>
                    <p className="text-[11px] text-slate-400">{e.startDate} – {e.endDate} {e.gpa ? `• GPA: ${e.gpa}` : ''}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Certifications */}
          {certifications.length > 0 && (
            <div>
              <h2 className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-slate-900 mb-3">
                <Award className="w-3.5 h-3.5" style={{ color: primaryColor }} />
                <span>Certifications</span>
              </h2>
              <div className="space-y-2">
                {certifications.map((c) => (
                  <div key={c.id} className="text-xs">
                    <p className="font-bold text-slate-900">{c.name}</p>
                    <p className="text-[11px] text-slate-500">{c.issuer} ({c.date})</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Main Column */}
        <div className="md:col-span-2 space-y-6">
          {/* Work Experience */}
          {experience.length > 0 && (
            <div>
              <h2 className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-slate-900 mb-4 border-b pb-1">
                <Briefcase className="w-3.5 h-3.5" style={{ color: primaryColor }} />
                <span>Work Experience</span>
              </h2>
              <div className="space-y-4">
                {experience.map((exp) => (
                  <div key={exp.id} className="relative pl-3 border-l-2" style={{ borderColor: primaryColor }}>
                    <div className="flex justify-between items-baseline">
                      <h3 className="font-bold text-slate-900 text-xs">{exp.position}</h3>
                      <span className="text-[11px] text-slate-400 font-medium">{exp.startDate} – {exp.current ? 'Present' : exp.endDate}</span>
                    </div>
                    <p className="text-xs font-semibold mb-1" style={{ color: primaryColor }}>{exp.company} • {exp.location}</p>
                    <p className="text-[11.5px] text-slate-700 leading-relaxed whitespace-pre-line">{exp.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Projects */}
          {projects.length > 0 && (
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3 border-b pb-1">
                Featured Projects
              </h2>
              <div className="space-y-3">
                {projects.map((p) => (
                  <div key={p.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="flex justify-between items-baseline font-bold text-xs">
                      <h3 className="text-slate-900">{p.title}</h3>
                      {p.link && <a href={p.link} target="_blank" rel="noreferrer" className="text-[11px] font-normal underline text-teal-600">{p.link}</a>}
                    </div>
                    <p className="text-[11.5px] text-slate-700 mt-0.5">{p.description}</p>
                    {p.technologies && p.technologies.length > 0 && (
                      <p className="text-[10.5px] text-slate-500 mt-1">
                        <span className="font-semibold text-slate-700">Stack:</span> {p.technologies.join(', ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Custom Sections */}
          {customSections && customSections.length > 0 && (
            <div className="space-y-4">
              {customSections.map((cs) => cs.items && cs.items.length > 0 && (
                <div key={cs.id}>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 mb-3 border-b pb-1">
                    {cs.title}
                  </h2>
                  <div className="space-y-2">
                    {cs.items.map((item) => (
                      <div key={item.id} className="text-xs">
                        <div className="flex justify-between font-bold">
                          <span>{item.title}</span>
                          {item.date && <span className="font-normal text-[11px] text-slate-400">{item.date}</span>}
                        </div>
                        {item.subtitle && <p className="text-slate-600 font-semibold">{item.subtitle}</p>}
                        <p className="text-slate-700 mt-0.5">{item.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

