import React from 'react';
import { FileText, Shield, Sparkles, CheckCircle2 } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full border-t border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md py-8 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <div className="w-6 h-6 rounded-lg bg-blue-600 flex items-center justify-center text-white text-xs">
              <FileText className="w-3.5 h-3.5" />
            </div>
            <span className="font-bold text-sm text-slate-800 dark:text-slate-200">ResumAI Platform</span>
            <span className="text-xs text-slate-500">• Production Core v1.0</span>
          </div>

          <div className="flex items-center space-x-6 text-xs text-slate-500">
            <span className="flex items-center space-x-1"><Shield className="w-3.5 h-3.5 text-emerald-500" /><span>ATS Optimized</span></span>
            <span className="flex items-center space-x-1"><CheckCircle2 className="w-3.5 h-3.5 text-blue-500" /><span>Instant Auto-Save</span></span>
            <span className="flex items-center space-x-1"><Sparkles className="w-3.5 h-3.5 text-purple-500" /><span>Unlimited Storage</span></span>
          </div>

          <p className="text-xs text-slate-400">© 2026 ResumAI Platform Inc. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};
