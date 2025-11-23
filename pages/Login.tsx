import React from 'react';

interface LoginProps {
  onLogin: () => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative bg-black overflow-hidden">
      {/* Ambient Background (Monochrome) */}
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-white/5 rounded-full blur-[100px]"></div>

      <div className="relative z-10 max-w-md w-full text-center">
        <div className="mb-8 flex justify-center">
            <div className="w-16 h-16 rounded-2xl bg-[#18181b] border border-white/10 flex items-center justify-center shadow-2xl">
                <i className="fa-solid fa-sparkles text-white text-2xl"></i>
            </div>
        </div>
        <h1 className="text-5xl font-bold mb-4 tracking-tight text-white">Nebula</h1>
        <p className="text-gray-400 text-lg mb-10">Your intelligent workspace companion.</p>
        
        <button 
          onClick={onLogin}
          className="group w-full flex items-center justify-center gap-3 bg-white text-black py-4 rounded-xl font-semibold hover:bg-gray-200 transition-all duration-200 transform hover:scale-[1.02] shadow-xl"
        >
          <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-6 h-6 grayscale group-hover:grayscale-0 transition-all" alt="Google" />
          Sign in with Google
        </button>
        
        <p className="mt-8 text-xs text-gray-600">
            By signing in, you agree to our Terms of Service and Privacy Policy.
        </p>
      </div>
    </div>
  );
};

export default Login;