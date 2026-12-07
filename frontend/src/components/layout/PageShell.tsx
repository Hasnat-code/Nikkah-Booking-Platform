import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLenis } from '../../hooks/useLenis';
import { MosqueAssistantDrawer } from '../chat/MosqueAssistantDrawer';
import { CursorMarquee } from '../motion/CursorMarquee';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

interface PageShellProps {
  children: React.ReactNode;
}

export const PageShell: React.FC<PageShellProps> = ({ children }) => {
  useLenis();
  const { toastMessage } = useAuth();
  const [chatOpen, setChatOpen] = useState(false);

  return (
    <>
      <CursorMarquee />
      <Navbar />
      <main>{children}</main>
      <Footer onOpenAssistant={() => setChatOpen(true)} />
      <MosqueAssistantDrawer open={chatOpen} onToggle={setChatOpen} />
      <div className={`k-toast ${toastMessage ? 'show' : ''}`} role="status" aria-live="polite">
        {toastMessage}
      </div>
    </>
  );
};
