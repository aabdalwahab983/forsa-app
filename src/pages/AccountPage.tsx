import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, KeyRound, LogIn, LogOut, Mail, RotateCcw, UserCheck, UserPlus, AlertCircle } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AccountType } from '../contexts/AuthContext';
import type { AppNotification, AppTab, JobApplication, MarketOrder, UserRole } from '../types/forsa';

type AuthScreenMode = 'closed' | 'login' | 'signup' | 'reset';

interface AccountPageProps {
  userName: string; user: User | null; authLoading: boolean; authError: string | null;
  accountType: AccountType | null; cloudConnected: boolean | null; cloudSyncing: boolean;
  cloudSyncedStats: { jobs: number; products: number; deliveries: number };
  onSignInEmail: (email: string, password: string) => void;
  onSignUpEmail: (name: string, email: string, password: string, accountType: AccountType) => void;
  onResetPassword: (email: string) => Promise<boolean>;
  onSignOut: () => void; onClearAuthError: () => void; on
