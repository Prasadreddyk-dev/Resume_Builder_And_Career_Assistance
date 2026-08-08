import React from 'react';
import { FileText, Sparkles, ShieldCheck, Zap, ArrowRight, Layers, CheckCircle } from 'lucide-react';

interface LandingPageProps {
  setActiveTab: (tab: string) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ setActiveTab }) => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between overflow-x-hidden">
      {/* Background Gradient Orbs */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-tr from-blue-600/30 to-purple-600/30 blur-[120px] pointer-events-none rounded-full" />

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full border border-blue-500/30 bg-blue-500/10 text-blue-400 text-xs font-semibold mb-8 backdrop-blur-md">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Next-Generation Resume Builder Platform</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-tight">
          Craft High-Impact, ATS-Proof Resumes in <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400">Minutes.</span>
        </h1>

        <p className="mt-6 text-lg sm:text-xl text-slate-400 max-w-2xl mx-auto font-normal leading-relaxed">
          Engineered for modern professionals. Live real-time preview, drag-and-drop section customization, version snapshots, and pixel-perfect PDF export.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row justify-center items-center gap-4">
          <button
            onClick={() => setActiveTab('builder')}
            className="w-full sm:w-auto px-8 py-4 rounded-xl text-base font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-xl shadow-blue-500/25 flex items-center justify-center space-x-2 transition-all transform hover:-translate-y-0.5"
          >
            <span>Launch Resume Studio</span>
            <ArrowRight className="w-5 h-5" />
          </button>
          <button
            onClick={() => setActiveTab('dashboard')}
            className="w-full sm:w-auto px-8 py-4 rounded-xl text-base font-semibold border border-slate-800 bg-slate-900/60 hover:bg-slate-800 text-slate-200 backdrop-blur-md transition-all"
          >
            View Dashboard
          </button>
        </div>

        {/* Feature Highlights Grid */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
          <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 backdrop-blur-xl shadow-xl hover:border-slate-700 transition-all">
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center mb-4">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Real-Time Live Preview</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Every stroke in the editor immediately renders side-by-side in real-time with instant auto-save protection.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 backdrop-blur-xl shadow-xl hover:border-slate-700 transition-all">
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center mb-4">
              <Layers className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">Drag & Drop Sections</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Reorder experience, education, skills, or custom dynamic sections effortlessly with interactive drag controls.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 backdrop-blur-xl shadow-xl hover:border-slate-700 transition-all">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white mb-2">ATS-Friendly PDF Export</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Clean typography and standard page margins ensure candidate tracking algorithms parse every line flawlessly.
            </p>
          </div>
        </div>
      </section>

      {/* Proof Stats */}
      <section className="py-12 border-t border-slate-900 bg-slate-950/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          <div>
            <p className="text-3xl sm:text-4xl font-extrabold text-blue-400">100%</p>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-semibold">ATS Compliant</p>
          </div>
          <div>
            <p className="text-3xl sm:text-4xl font-extrabold text-purple-400">4+</p>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-semibold">Pro Templates</p>
          </div>
          <div>
            <p className="text-3xl sm:text-4xl font-extrabold text-emerald-400">Instant</p>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-semibold">Auto-Save Protection</p>
          </div>
          <div>
            <p className="text-3xl sm:text-4xl font-extrabold text-amber-400">Unlimited</p>
            <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider font-semibold">Version History</p>
          </div>
        </div>
      </section>
    </div>
  );
};
