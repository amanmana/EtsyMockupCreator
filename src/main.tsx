import { StrictMode, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { Lock } from 'lucide-react';

function MagicGate({ children }: { children: React.ReactNode }) {
  const [keyword, setKeyword] = useState('');
  const [isAuth, setIsAuth] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);

  useEffect(() => {
    if (localStorage.getItem('magic_auth') === 'etsy2026') {
      setIsAuth(true);
    }
    setHasChecked(true);
  }, []);

  if (!hasChecked) return null;
  if (isAuth) return <>{children}</>;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (keyword === 'etsy2026') {
      localStorage.setItem('magic_auth', 'etsy2026');
      setIsAuth(true);
    } else {
      alert('Magic Keyword salah!');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-gray-100 p-8">
        <div className="flex justify-center mb-6">
          <div className="p-3 bg-blue-100 rounded-full">
            <Lock className="w-8 h-8 text-blue-600" />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-center text-gray-900 mb-2">Akses Terhad</h2>
        <p className="text-gray-500 text-center mb-8">Sila masukkan Magic Keyword untuk mengakses Etsy Mockup Studio.</p>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <input
              type="password"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Masukkan Magic Keyword"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-shadow outline-none text-center text-lg"
              autoFocus
            />
          </div>
          <button
            type="submit"
            className="w-full bg-blue-600 text-white font-semibold py-3 px-4 rounded-xl hover:bg-blue-700 transition-colors shadow-sm"
          >
            Buka Akses
          </button>
        </form>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MagicGate>
      <App />
    </MagicGate>
  </StrictMode>,
);
