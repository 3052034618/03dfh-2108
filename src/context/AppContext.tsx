import { createContext, useContext, useState, useCallback } from 'react';
import type { ReactNode } from 'react';
import type { Session, PlayerRegistration, WaitlistPlayer, RegistrationStatus } from '../types';
import { mockSessions, mockRegistrations, mockWaitlist } from '../data/mockData';

interface AppContextType {
  sessions: Session[];
  registrations: PlayerRegistration[];
  waitlist: WaitlistPlayer[];
  addSession: (session: Omit<Session, 'id' | 'createdAt' | 'shareToken' | 'status'>) => void;
  updateSession: (id: string, updates: Partial<Session>) => void;
  deleteSession: (id: string) => void;
  addRegistration: (reg: Omit<PlayerRegistration, 'id' | 'createdAt' | 'status'> & { status?: RegistrationStatus }) => void;
  updateRegistration: (id: string, updates: Partial<PlayerRegistration>) => void;
  deleteRegistration: (id: string) => void;
  addWaitlistPlayer: (player: Omit<WaitlistPlayer, 'id' | 'createdAt' | 'invitedSessions'>) => void;
  inviteWaitlistPlayer: (playerId: string, sessionId: string) => void;
  getSessionById: (id: string) => Session | undefined;
  getRegistrationsBySession: (sessionId: string) => PlayerRegistration[];
  getConfirmedCount: (sessionId: string) => number;
  getSessionStatus: (sessionId: string) => Session['status'];
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [sessions, setSessions] = useState<Session[]>(mockSessions);
  const [registrations, setRegistrations] = useState<PlayerRegistration[]>(mockRegistrations);
  const [waitlist, setWaitlist] = useState<WaitlistPlayer[]>(mockWaitlist);

  const addSession = useCallback((sessionData: Omit<Session, 'id' | 'createdAt' | 'shareToken' | 'status'>) => {
    const newSession: Session = {
      ...sessionData,
      id: 's' + Date.now(),
      createdAt: new Date().toISOString(),
      shareToken: 'token_' + Math.random().toString(36).substring(2, 10),
      status: '招募中',
    };
    setSessions(prev => [...prev, newSession]);
  }, []);

  const updateSession = useCallback((id: string, updates: Partial<Session>) => {
    setSessions(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  }, []);

  const deleteSession = useCallback((id: string) => {
    setSessions(prev => prev.filter(s => s.id !== id));
    setRegistrations(prev => prev.filter(r => r.sessionId !== id));
  }, []);

  const addRegistration = useCallback((regData: Omit<PlayerRegistration, 'id' | 'createdAt' | 'status'> & { status?: RegistrationStatus }) => {
    const newReg: PlayerRegistration = {
      ...regData,
      id: 'r' + Date.now(),
      createdAt: new Date().toISOString(),
      status: regData.status || '待确认',
    };
    setRegistrations(prev => [...prev, newReg]);
  }, []);

  const updateRegistration = useCallback((id: string, updates: Partial<PlayerRegistration>) => {
    setRegistrations(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));
  }, []);

  const deleteRegistration = useCallback((id: string) => {
    setRegistrations(prev => prev.filter(r => r.id !== id));
  }, []);

  const addWaitlistPlayer = useCallback((playerData: Omit<WaitlistPlayer, 'id' | 'createdAt' | 'invitedSessions'>) => {
    const newPlayer: WaitlistPlayer = {
      ...playerData,
      id: 'w' + Date.now(),
      createdAt: new Date().toISOString(),
      invitedSessions: [],
    };
    setWaitlist(prev => [...prev, newPlayer]);
  }, []);

  const inviteWaitlistPlayer = useCallback((playerId: string, sessionId: string) => {
    setWaitlist(prev => prev.map(p => 
      p.id === playerId 
        ? { ...p, invitedSessions: [...p.invitedSessions, sessionId] }
        : p
    ));
  }, []);

  const getSessionById = useCallback((id: string) => {
    return sessions.find(s => s.id === id);
  }, [sessions]);

  const getRegistrationsBySession = useCallback((sessionId: string) => {
    return registrations.filter(r => r.sessionId === sessionId);
  }, [registrations]);

  const getConfirmedCount = useCallback((sessionId: string) => {
    return registrations.filter(
      r => r.sessionId === sessionId && (r.status === '已确认' || r.status === '已付定金')
    ).length;
  }, [registrations]);

  const getSessionStatus = useCallback((sessionId: string): Session['status'] => {
    const session = sessions.find(s => s.id === sessionId);
    if (!session) return '招募中';
    if (session.status === '已取消' || session.status === '已结束') return session.status;
    
    const confirmed = getConfirmedCount(sessionId);
    if (confirmed >= session.totalPlayers) return '已满';
    if (confirmed === 0) return '招募中';
    if (confirmed >= session.totalPlayers - 2) return '差几人';
    if (confirmed < session.totalPlayers - 3) return '待补位';
    return '差几人';
  }, [sessions, getConfirmedCount]);

  return (
    <AppContext.Provider value={{
      sessions,
      registrations,
      waitlist,
      addSession,
      updateSession,
      deleteSession,
      addRegistration,
      updateRegistration,
      deleteRegistration,
      addWaitlistPlayer,
      inviteWaitlistPlayer,
      getSessionById,
      getRegistrationsBySession,
      getConfirmedCount,
      getSessionStatus,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
