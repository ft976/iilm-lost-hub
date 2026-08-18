import React from 'react';
import { useAuth } from '../AuthProvider';
import { Navigate } from 'react-router-dom';
import loginBg from '../assets/images/login_bg.jpg';
import logo from '../assets/images/logo.jpg';

export default function Login() {
  const { user, signIn, loading } = useAuth();

  if (loading) return null;
  if (user) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Image with Overlay */}
      <div className="absolute inset-0 z-0">
        <img src={loginBg} alt="Campus" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-brand-blue-dark/40 backdrop-blur-sm mix-blend-multiply" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
      </div>

      <div className="max-w-md w-full bg-white/95 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/20 text-center relative z-10 transform transition-all">
        <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-md overflow-hidden p-2">
          <img src={logo} alt="LostHub Logo" className="w-full h-full object-contain rounded-xl" />
        </div>
        
        <h1 className="text-3xl font-extrabold text-gray-900 mb-2 tracking-tight">
          LostHub <span className="text-brand-red">IILM</span>
        </h1>
        <p className="text-gray-600 mb-8 font-medium">The official campus network to recover your lost belongings.</p>
        
        <button
          onClick={signIn}
          className="w-full flex items-center justify-center gap-3 bg-white border-2 border-gray-100 text-gray-800 py-4 px-4 rounded-xl font-bold hover:bg-gray-50 hover:border-gray-200 transition-all shadow-sm active:scale-[0.98]"
        >
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
          Continue with Google
        </button>
        
        <p className="mt-6 text-xs text-gray-500 font-medium">
          By continuing, you agree to the IILM Student Guidelines.
        </p>
      </div>
    </div>
  );
}
