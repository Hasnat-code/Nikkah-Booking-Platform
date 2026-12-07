import React from 'react';
import { SlidingAuthCard } from '../components/auth/SlidingAuthCard';

interface AuthPageProps {
  mode: 'login' | 'signup';
}

export const AuthPage: React.FC<AuthPageProps> = ({ mode }) => {
  return <SlidingAuthCard initialMode={mode} />;
};
