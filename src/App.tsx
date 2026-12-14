import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth/AuthContext';
import { DataProvider } from './data/DataContext';
import { Layout } from './components/Layout';
import { SignIn } from './pages/SignIn';
import { Home } from './pages/Home';
import { CategoryPage } from './pages/Category';
import { FolderPage } from './pages/Folder';
import { Channels } from './pages/Channels';
import { Settings } from './pages/Settings';
import { ToastProvider } from './components/Toast';

function Gate() {
  const { user, loading } = useAuth();
  if (loading) return <div className="empty full">Loading…</div>;
  if (!user) return <SignIn />;
  return (
    <DataProvider key={user.uid} uid={user.uid}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="c/:id" element={<CategoryPage />} />
          <Route path="f/:id" element={<FolderPage />} />
          <Route path="channels" element={<Channels />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </DataProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Gate />
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
