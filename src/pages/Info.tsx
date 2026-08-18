import React from 'react';
import { Info, Shield, CheckCircle, Clock, Github, Linkedin, Award, MessageSquare, Flame } from 'lucide-react';

export default function InfoPage() {
  return (
    <div className="min-h-screen bg-white pb-12">
      {/* Premium Hero Section */}
      <header className="px-6 py-10 sm:py-16 text-center border-b border-gray-100 bg-gray-50/50">
        <div className="w-14 h-14 bg-gray-900 text-white rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-sm">
          <Info className="w-7 h-7" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
          About LostHub <span className="text-brand-red">IILM</span>
        </h1>
        <p className="mt-4 text-base text-gray-500 max-w-lg mx-auto leading-relaxed font-medium">
          The definitive, fully unified student companion portal designed for finding lost property, real-time peer communication, and secure verified interactions on campus.
        </p>
      </header>

      {/* Core Platform Philosophy */}
      <section className="px-6 py-12 max-w-xl mx-auto space-y-12">
        <div>
          <h2 className="text-xs font-extrabold text-gray-400 uppercase tracking-widest mb-6">Core Values & Standards</h2>
          <div className="grid grid-cols-1 gap-6">
            <div className="flex gap-4 p-5 bg-gray-50 rounded-2xl border border-gray-100/50">
              <div className="w-10 h-10 bg-brand-blue/10 text-brand-blue rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">Verified Authentication</h3>
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                  Only authenticated IILM university students can log in, create posts, or communicate. This ensures a trustworthy, scam-free community ecosystem.
                </p>
              </div>
            </div>

            <div className="flex gap-4 p-5 bg-gray-50 rounded-2xl border border-gray-100/50">
              <div className="w-10 h-10 bg-green-50 text-green-600 rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                <CheckCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">Dynamic Matching & Feeds</h3>
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                  Advanced sorting algorithms categorize lost and found belongings dynamically, matching queries immediately and allowing quick keyword searches.
                </p>
              </div>
            </div>

            <div className="flex gap-4 p-5 bg-gray-50 rounded-2xl border border-gray-100/50">
              <div className="w-10 h-10 bg-brand-red/10 text-brand-red rounded-xl flex items-center justify-center shrink-0 mt-0.5">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">50-Day Safety Archiving</h3>
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                  To keep the bulletin board fresh and reliable, any posts older than 50 days are systematically archived. This ensures you only see relevant and ongoing cases.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Terms and Policies */}
        <div className="border-t border-gray-100 pt-10">
          <h2 className="text-xs font-extrabold text-gray-400 uppercase tracking-widest mb-4">Terms of Safe Conduct</h2>
          <div className="prose prose-sm text-gray-600 space-y-4">
            <p className="text-xs leading-relaxed">
              By using LostHub IILM, you agree to respect the safety, privacy, and property of other students on campus. Please adhere to these primary community directives:
            </p>
            <ul className="text-xs space-y-2 list-disc list-inside leading-relaxed text-gray-500">
              <li>All postings must represent authentic lost or found articles on IILM campus.</li>
              <li>Spam, commercial advertisements, or commercial listings are strictly prohibited.</li>
              <li>Negotiations and claim settlements must remain respectful, safe, and cooperative.</li>
              <li>Creating false claims on listed items will lead to account suspension.</li>
            </ul>
          </div>
        </div>

        {/* Developer Spotlights */}
        <div className="border-t border-gray-100 pt-10">
          <h2 className="text-xs font-extrabold text-gray-400 uppercase tracking-widest mb-6">Meet the Developer</h2>
          <div className="p-6 bg-gray-950 text-white rounded-3xl relative overflow-hidden shadow-lg">
            <div className="absolute top-0 right-0 p-6 opacity-10">
              <Flame className="w-24 h-24 text-white" />
            </div>
            
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center text-lg font-extrabold border border-white/15">
                R97
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-extrabold tracking-tight">Rehan Ahmad</span>
                  <span className="px-2 py-0.5 bg-brand-red/20 text-brand-red border border-brand-red/30 rounded-full text-[9px] font-bold uppercase tracking-wider">
                    Rehan97
                  </span>
                </div>
                <p className="text-xs text-gray-400 font-semibold mt-0.5">Lead Architect & Full-Stack Engineer</p>
              </div>
            </div>

            <p className="text-xs text-gray-300 leading-relaxed mb-6 font-medium">
              "LostHub IILM was engineered with a primary mission: to eliminate lost-and-found friction across campus. By combining real-time message streams, verified profile follows, and dynamic updates, we've established a secure, lightning-fast digital lost-and-found board for our student body."
            </p>

            <div className="grid grid-cols-2 gap-3">
              <a
                href="https://github.com/ft976"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 py-3 bg-white/10 hover:bg-white/15 active:bg-white/20 border border-white/10 rounded-2xl text-xs font-bold text-white transition-all shadow-sm"
              >
                <Github className="w-4 h-4 text-white" /> GitHub Profile
              </a>
              <a
                href="https://www.linkedin.com/in/rehan-ahmad-863386382?utm_source=share_via&utm_content=profile&utm_medium=member_android"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 py-3 bg-brand-blue hover:bg-brand-blue-dark active:bg-brand-blue-darker text-white rounded-2xl text-xs font-bold transition-all shadow-sm"
              >
                <Linkedin className="w-4 h-4 text-white" /> LinkedIn Link
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
