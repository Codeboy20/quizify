import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { Auth0Provider } from '@auth0/auth0-react';
import App from './App.jsx';
import './index.css';
import Home from './components/Home.jsx';
import Quizz from './components/Quizz.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

const rootElement = document.getElementById('root');
const auth0Domain = import.meta.env.VITE_AUTH0_DOMAIN;
const auth0ClientId = import.meta.env.VITE_AUTH0_CLIENT_ID;

const AuthProviderWithNavigate = ({ children }) => {
  const navigate = useNavigate();

  const handleRedirectCallback = (appState) => {
    navigate(appState?.returnTo || '/', { replace: true });
  };

  return (
    <Auth0Provider
      clientId={auth0ClientId}
      domain={auth0Domain}
      authorizationParams={{
        redirect_uri: window.location.origin,
      }}
      onRedirectCallback={handleRedirectCallback}
    >
      {children}
    </Auth0Provider>
  );
};

const AuthenticatedApp = () => (
  <BrowserRouter>
    <AuthProviderWithNavigate>
      <Routes>
        <Route element={<App />} path="/">
          <Route element={<Home />} index />
          <Route
            element={(
              <ProtectedRoute>
                <Quizz />
              </ProtectedRoute>
            )}
            path="quiz"
          />
        </Route>
      </Routes>
    </AuthProviderWithNavigate>
  </BrowserRouter>
);

createRoot(rootElement).render(
  <React.StrictMode>
    {auth0Domain && auth0ClientId ? (
      <AuthenticatedApp />
    ) : (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          color: '#e2e8f0',
          textAlign: 'center',
        }}
      >
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '12px' }}>Missing Auth0 environment variables</h1>
          <p style={{ lineHeight: 1.6, maxWidth: '720px' }}>
            Set <code>VITE_AUTH0_DOMAIN</code> and <code>VITE_AUTH0_CLIENT_ID</code> before running or deploying this app.
          </p>
        </div>
      </div>
    )}
  </React.StrictMode>,
);
