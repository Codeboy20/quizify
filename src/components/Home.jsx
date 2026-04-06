import React from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import {
  ArrowRightIcon,
  ChartBarSquareIcon,
  DocumentArrowDownIcon,
  SparklesIcon,
} from '@heroicons/react/24/outline';
import { useNavigate } from 'react-router-dom';

function Home() {
  const navigate = useNavigate();
  const { isAuthenticated, loginWithRedirect } = useAuth0();

  const handleStart = () => {
    if (isAuthenticated) {
      navigate('/quiz');
      return;
    }

    loginWithRedirect({
      appState: {
        returnTo: '/quiz',
      },
    });
  };

  return (
    <section className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-4 pb-8 pt-10 sm:px-6 lg:px-8">
      <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-slate-950/65 p-6 shadow-[0_40px_120px_rgba(8,15,31,0.55)] sm:p-8 lg:p-10">
        <div className="floating-orb absolute -left-16 top-10 h-36 w-36 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="floating-orb absolute -right-10 top-1/3 h-40 w-40 rounded-full bg-orange-400/20 blur-3xl" />

        <div className="relative grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="reveal-up max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-cyan-300/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-cyan-100">
              <SparklesIcon className="h-4 w-4" />
              Animated tech quiz workspace
            </span>
            <h1 className="mt-6 max-w-2xl text-4xl font-semibold leading-tight text-white sm:text-5xl lg:text-6xl">
              Sharpen your tech instincts with immersive quizzes built for modern teams.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-300 sm:text-lg">
              Pick a tech track, answer inside a more polished quiz flow, create your own question set,
              and export a score report once you are done.
            </p>

            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <button
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-950 transition duration-300 hover:-translate-y-0.5 hover:bg-cyan-100"
                onClick={handleStart}
              >
                {isAuthenticated ? 'Open quiz dashboard' : 'Login and start quiz'}
                <ArrowRightIcon className="h-4 w-4" />
              </button>
              <button
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 px-6 py-3 text-sm font-semibold text-white transition duration-300 hover:border-white/40 hover:bg-white/10"
                onClick={() => navigate('/quiz')}
              >
                Explore quiz types
                <ChartBarSquareIcon className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Tracks</p>
                <p className="mt-2 text-xl font-semibold text-white">4 tech domains</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Custom mode</p>
                <p className="mt-2 text-xl font-semibold text-white">Create your own quiz</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Reports</p>
                <p className="mt-2 flex items-center gap-2 text-xl font-semibold text-white">
                  <DocumentArrowDownIcon className="h-5 w-5 text-cyan-300" />
                  PDF export ready
                </p>
              </div>
            </div>
          </div>

          <div className="reveal-up relative">
            <div className="glass-panel mx-auto max-w-xl rounded-[2rem] border border-white/60 p-5 shadow-[0_35px_120px_rgba(15,23,42,0.2)] sm:p-6">
              <img src="/images/banner.png" alt="Quiz dashboard preview" className="mx-auto w-full max-w-md" />
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-slate-950 px-4 py-4 text-white">
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Protected access</p>
                  <p className="mt-2 text-lg font-semibold">Quiz starts only after login</p>
                </div>
                <div className="rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 px-4 py-4 text-white">
                  <p className="text-xs uppercase tracking-[0.25em] text-cyan-100">Responsive UI</p>
                  <p className="mt-2 text-lg font-semibold">Made for desktop and mobile</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default Home;
