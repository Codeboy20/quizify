
import { Outlet } from 'react-router-dom';
import './App.css';
import Navbar from './components/navbar';

function App() {
  return (
    <div className="app-shell-bg min-h-screen text-slate-900">
      <Navbar />
      <main className="pb-16">
        <Outlet />
      </main>
    </div>
  );
}

export default App;
