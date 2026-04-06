import React, { useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { Bars3Icon, XMarkIcon } from '@heroicons/react/24/outline';
import { Link, useLocation } from 'react-router-dom';

const navLinks = [
  { label: 'Home', to: '/' },
  { label: 'Quiz', to: '/quiz' },
];

const Navbar = () => {
  const { loginWithRedirect, isAuthenticated, logout, user } = useAuth0();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();

  const handleLogin = () => {
    loginWithRedirect({
      appState: {
        returnTo: location.pathname === '/' ? '/quiz' : location.pathname,
      },
    });
    setIsMenuOpen(false);
  };

  const handleLogout = () => {
    logout({
      logoutParams: {
        returnTo: window.location.origin,
      },
    });
    setIsMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 px-4 pt-4 sm:px-6 lg:px-8">
      <nav className="mx-auto flex w-full max-w-7xl items-center justify-between rounded-full border border-white/10 bg-slate-950/75 px-4 py-3 text-white shadow-[0_20px_80px_rgba(8,15,31,0.45)] backdrop-blur-xl">
        <Link className="flex items-center gap-3" to="/">
          <img className="w-12 rounded-2xl" src="/images/my4.png" alt="Quizify logo" />
          <div className="hidden sm:block">
            <p className="font-heading text-sm font-semibold tracking-[0.3em] text-cyan-200">QUIZIFY</p>
            <p className="text-xs text-slate-400">Tech quiz dashboard</p>
          </div>
        </Link>

        <div className="hidden items-center gap-3 md:flex">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.to;

            return (
              <Link
                key={link.to}
                className={`rounded-full px-4 py-2 text-sm transition duration-300 ${
                  isActive ? 'bg-white/12 text-white' : 'text-slate-300 hover:bg-white/8 hover:text-white'
                }`}
                to={link.to}
              >
                {link.label}
              </Link>
            );
          })}

          {isAuthenticated && (
            <div className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-200">
              {user?.name}
            </div>
          )}

          {isAuthenticated ? (
            <button
              className="rounded-full border border-cyan-300/40 px-5 py-2 text-sm font-semibold text-cyan-100 transition duration-300 hover:-translate-y-0.5 hover:bg-cyan-300/10"
              onClick={handleLogout}
            >
              Log out
            </button>
          ) : (
            <button
              className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-slate-950 transition duration-300 hover:-translate-y-0.5 hover:bg-cyan-100"
              onClick={handleLogin}
            >
              Continue with Google
            </button>
          )}
        </div>

        <button
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 md:hidden"
          onClick={() => setIsMenuOpen((previous) => !previous)}
        >
          {isMenuOpen ? <XMarkIcon className="h-6 w-6" /> : <Bars3Icon className="h-6 w-6" />}
        </button>
      </nav>

      {isMenuOpen && (
        <div className="mx-auto mt-3 w-full max-w-7xl rounded-[1.75rem] border border-white/10 bg-slate-950/90 p-4 text-white shadow-[0_20px_60px_rgba(8,15,31,0.45)] backdrop-blur-xl md:hidden">
          <div className="flex flex-col gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                className={`rounded-2xl px-4 py-3 text-sm ${
                  location.pathname === link.to ? 'bg-white/10 text-white' : 'text-slate-300'
                }`}
                onClick={() => setIsMenuOpen(false)}
                to={link.to}
              >
                {link.label}
              </Link>
            ))}
          </div>

          {isAuthenticated && (
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
              Signed in as {user?.name}
            </div>
          )}

          <button
            className="mt-4 w-full rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-slate-950"
            onClick={isAuthenticated ? handleLogout : handleLogin}
          >
            {isAuthenticated ? 'Log out' : 'Continue with Google'}
          </button>
        </div>
      )}
    </header>
  );
};

export default Navbar;
