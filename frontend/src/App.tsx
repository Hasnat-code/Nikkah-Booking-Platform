import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { RouteWipeOverlay } from './components/layout/RouteWipeOverlay';
import { AuthProvider } from './context/AuthContext';
import { TransitionProvider } from './context/TransitionContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuthPage } from './pages/AuthPage';
import { BookNikahPage } from './pages/BookNikahPage';
import { HomePage } from './pages/HomePage';
import { RulesPage } from './pages/RulesPage';
import { TrackApplicationPage } from './pages/TrackApplicationPage';
import { VerifyReceiptPage } from './pages/VerifyReceiptPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <TransitionProvider>
          <RouteWipeOverlay />
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/rules" element={<RulesPage />} />
            <Route path="/book" element={<BookNikahPage />} />
            <Route path="/track" element={<TrackApplicationPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/signup" element={<AuthPage mode="signup" />} />
            <Route path="/verify/:qrToken" element={<VerifyReceiptPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </TransitionProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
