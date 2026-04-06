/* eslint-disable react/prop-types */

import { useEffect } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { LockClosedIcon } from '@heroicons/react/24/outline';
import { useLocation } from 'react-router-dom';

function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading, loginWithRedirect } = useAuth0();
  const location = useLocation();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      loginWithRedirect({
        appState: {
          returnTo: `${location.pathname}${location.search}`,
        },
      });
    }
  }, [isAuthenticated, isLoading, location.pathname, location.search, loginWithRedirect]);

  if (isLoading) {
    return (
      <section className="mx-auto flex min-h-[70vh] w-full max-w-6xl items-center justify-center px-4">
        <div className="glass-panel reveal-up w-full max-w-lg rounded-[2rem] border border-white/60 p-8 text-center shadow-[0_30px_120px_rgba(15,23,42,0.18)]">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-lg">
            <LockClosedIcon className="h-8 w-8" />
          </div>
          <h2 className="font-heading text-2xl font-semibold text-slate-900">Checking your secure session</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            We are making sure your Google login is active before we unlock the quiz workspace.
          </p>
        </div>
      </section>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className="mx-auto flex min-h-[70vh] w-full max-w-6xl items-center justify-center px-4">
        <div className="glass-panel reveal-up w-full max-w-xl rounded-[2rem] border border-white/60 p-8 text-center shadow-[0_30px_120px_rgba(15,23,42,0.18)]">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-lg">
            <LockClosedIcon className="h-8 w-8" />
          </div>
          <h2 className="font-heading text-2xl font-semibold text-slate-900">Login required</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            This quiz page is protected. Please continue with your Google sign-in to start or resume a quiz.
          </p>
          <button
            className="mt-6 inline-flex items-center justify-center rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition duration-300 hover:-translate-y-0.5 hover:bg-slate-800"
            onClick={() =>
              loginWithRedirect({
                appState: {
                  returnTo: `${location.pathname}${location.search}`,
                },
              })
            }
          >
            Continue with secure login
          </button>
        </div>
      </section>
    );
  }

  return children;
}

export default ProtectedRoute;
