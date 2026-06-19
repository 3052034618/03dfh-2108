import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { ReactNode } from 'react';
import type {
  Session,
  PlayerRegistration,
  WaitlistPlayer,
  RegistrationStatus,
  NotifyRecord,
  WaitlistInviteStatus,
  RoleType,
  PaymentFollowupItem,
  TimelineEvent,
  RoleFillingDetail,
} from '../types';
import { mockSessions, mockRegistrations, mockWaitlist, mockNotifyRecords } from '../data/mockData';

const STORAGE_KEYS = {
  sessions: 'xunben_sessions',
  registrations: 'xunben_registrations',
  waitlist: 'xunben_waitlist',
  notifyRecords: 'xunben_notify_records',
  initialized: 'xunben_initialized',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key);
    if (stored) {
      return JSON.parse(stored) as T;
    }
  } catch {
    // ignore parse errors
  }
  return fallback;
}

function saveToStorage<T>(key: string, data: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

function getInitialData<T>(key: string, fallback: T): T {
  const initialized = localStorage.getItem(STORAGE_KEYS.initialized);
  if (initialized) {
    return loadFromStorage(key, fallback);
  }
  return fallback;
}

function genId(prefix: string) {
  return prefix + Date.now() + Math.random().toString(36).slice(2, 6);
}

function addHours(date: Date, hours: number) {
  return new Date(date.getTime() + hours * 60 * 60 * 1000);
}

interface AppContextType {
  sessions: Session[];
  registrations: PlayerRegistration[];
  waitlist: WaitlistPlayer[];
  notifyRecords: NotifyRecord[];

  addSession: (session: Omit<Session, 'id' | 'createdAt' | 'shareToken' | 'status'>) => void;
  updateSession: (id: string, updates: Partial<Session>) => void;
  deleteSession: (id: string) => void;
  addRegistration: (reg: Omit<PlayerRegistration, 'id' | 'createdAt' | 'status'> & { status?: RegistrationStatus }) => void;
  updateRegistration: (id: string, updates: Partial<PlayerRegistration>) => void;
  deleteRegistration: (id: string) => void;

  addWaitlistPlayer: (player: Omit<WaitlistPlayer, 'id' | 'createdAt' | 'invitedSessions'>) => void;
  inviteWaitlistPlayer: (playerId: string, sessionId: string) => void;
  batchInviteWaitlistPlayers: (playerIds: string[], sessionId: string) => void;
  updateWaitlistInviteStatus: (playerId: string, sessionId: string, status: WaitlistInviteStatus, assignedRole?: RoleType) => void;
  convertWaitlistToRegistration: (playerId: string, sessionId: string, assignedRole?: RoleType) => PlayerRegistration | undefined;

  addNotifyRecord: (record: Omit<NotifyRecord, 'id' | 'sentAt'>) => void;
  markNotifyResponded: (notifyId: string, playerId: string, response?: 'confirmed' | 'rejected') => void;

  getSessionById: (id: string) => Session | undefined;
  getRegistrationsBySession: (sessionId: string) => PlayerRegistration[];
  getConfirmedCount: (sessionId: string) => number;
  getSessionStatus: (sessionId: string) => Session['status'];
  getRoleFillingInfo: (sessionId: string) => {
    role: string;
    need: number;
    has: number;
    unassigned: number;
    players: { name: string; role: string; assigned: boolean }[];
  }[];
  getInviteRecordsBySession: (sessionId: string) => { player: WaitlistPlayer; record: WaitlistPlayer['invitedSessions'][number] }[];
  getNotifyRecordsBySession: (sessionId: string) => NotifyRecord[];
  getPaymentFollowups: () => PaymentFollowupItem[];
  getSessionTimeline: (sessionId: string) => TimelineEvent[];
  getRoleFillingDetail: (sessionId: string) => RoleFillingDetail[];

  resetToMockData: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [sessions, setSessions] = useState<Session[]>(() => getInitialData(STORAGE_KEYS.sessions, mockSessions));
  const [registrations, setRegistrations] = useState<PlayerRegistration[]>(() => getInitialData(STORAGE_KEYS.registrations, mockRegistrations));
  const [waitlist, setWaitlist] = useState<WaitlistPlayer[]>(() => getInitialData(STORAGE_KEYS.waitlist, mockWaitlist));
  const [notifyRecords, setNotifyRecords] = useState<NotifyRecord[]>(() => getInitialData(STORAGE_KEYS.notifyRecords, mockNotifyRecords));

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.initialized, 'true');
  }, []);

  useEffect(() => { saveToStorage(STORAGE_KEYS.sessions, sessions); }, [sessions]);
  useEffect(() => { saveToStorage(STORAGE_KEYS.registrations, registrations); }, [registrations]);
  useEffect(() => { saveToStorage(STORAGE_KEYS.waitlist, waitlist); }, [waitlist]);
  useEffect(() => { saveToStorage(STORAGE_KEYS.notifyRecords, notifyRecords); }, [notifyRecords]);

  const addSession = useCallback((sessionData: Omit<Session, 'id' | 'createdAt' | 'shareToken' | 'status'>) => {
    const newSession: Session = {
      ...sessionData,
      id: genId('s'),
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
      id: genId('r'),
      createdAt: new Date().toISOString(),
      status: regData.status || '待确认',
    };
    setRegistrations(prev => [...prev, newReg]);
    return newReg;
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
      id: genId('w'),
      createdAt: new Date().toISOString(),
      invitedSessions: [],
    };
    setWaitlist(prev => [...prev, newPlayer]);
  }, []);

  const inviteWaitlistPlayer = useCallback((playerId: string, sessionId: string) => {
    setWaitlist(prev => prev.map(p => {
      if (p.id !== playerId) return p;
      if (p.invitedSessions.some(r => r.sessionId === sessionId)) return p;
      return {
        ...p,
        invitedSessions: [
          ...p.invitedSessions,
          { sessionId, status: '已邀请', invitedAt: new Date().toISOString() },
        ],
      };
    }));
  }, []);

  const batchInviteWaitlistPlayers = useCallback((playerIds: string[], sessionId: string) => {
    setWaitlist(prev => prev.map(p => {
      if (!playerIds.includes(p.id)) return p;
      if (p.invitedSessions.some(r => r.sessionId === sessionId)) return p;
      return {
        ...p,
        invitedSessions: [
          ...p.invitedSessions,
          { sessionId, status: '已邀请', invitedAt: new Date().toISOString() },
        ],
      };
    }));
  }, []);

  const updateWaitlistInviteStatus = useCallback((playerId: string, sessionId: string, status: WaitlistInviteStatus, assignedRole?: RoleType) => {
    setWaitlist(prev => prev.map(p => {
      if (p.id !== playerId) return p;
      return {
        ...p,
        invitedSessions: p.invitedSessions.map(r => {
          if (r.sessionId !== sessionId) return r;
          const now = new Date().toISOString();
          const update: WaitlistPlayer['invitedSessions'][number] = { ...r, status };
          if (status === '已读' && !r.readAt) update.readAt = now;
          if ((status === '已确认' || status === '已拒绝') && !r.respondedAt) update.respondedAt = now;
          if (assignedRole) update.assignedRole = assignedRole;
          return update;
        }),
      };
    }));

    if (status === '已确认') {
      setNotifyRecords(prev => prev.map(n => {
        if (n.sessionId !== sessionId) return n;
        if (n.type !== '补位邀请') return n;
        if (!n.targetPlayerIds.includes(playerId)) return n;
        if (n.respondedIds.includes(playerId) || n.rejectedIds.includes(playerId)) return n;
        return { ...n, respondedIds: [...n.respondedIds, playerId] };
      }));
    }
    if (status === '已拒绝') {
      setNotifyRecords(prev => prev.map(n => {
        if (n.sessionId !== sessionId) return n;
        if (n.type !== '补位邀请') return n;
        if (!n.targetPlayerIds.includes(playerId)) return n;
        if (n.respondedIds.includes(playerId) || n.rejectedIds.includes(playerId)) return n;
        return { ...n, rejectedIds: [...n.rejectedIds, playerId] };
      }));
    }
  }, []);

  const convertWaitlistToRegistration = useCallback((playerId: string, sessionId: string, assignedRole?: RoleType) => {
    const player = waitlist.find(p => p.id === playerId);
    if (!player) return undefined;

    const session = sessions.find(s => s.id === sessionId);
    if (!session) return undefined;

    const existingReg = registrations.find(r => r.fromWaitlistId === playerId && r.sessionId === sessionId);
    if (existingReg) {
      updateWaitlistInviteStatus(playerId, sessionId, '已确认', assignedRole);
      if (assignedRole && existingReg.assignedRole !== assignedRole) {
        setRegistrations(prev => prev.map(r => r.id === existingReg.id ? { ...r, assignedRole } : r));
        return { ...existingReg, assignedRole };
      }
      return existingReg;
    }

    updateWaitlistInviteStatus(playerId, sessionId, '已确认', assignedRole);

    const newReg: PlayerRegistration = {
      id: genId('r'),
      sessionId,
      playerName: player.playerName,
      phone: player.phone,
      wechatId: player.wechatId,
      preferredRoles: player.preferredRoles,
      assignedRole: assignedRole || player.preferredRoles[0],
      depositPaid: false,
      idVerified: false,
      status: '候补',
      createdAt: new Date().toISOString(),
      fromWaitlistId: playerId,
    };
    setRegistrations(prev => [...prev, newReg]);
    return newReg;
  }, [waitlist, sessions, registrations, updateWaitlistInviteStatus]);

  const addNotifyRecord = useCallback((record: Omit<NotifyRecord, 'id' | 'sentAt'>) => {
    const newRecord: NotifyRecord = {
      ...record,
      id: genId('n'),
      sentAt: new Date().toISOString(),
    };
    setNotifyRecords(prev => [newRecord, ...prev]);
  }, []);

  const markNotifyResponded = useCallback((notifyId: string, playerId: string, response: 'confirmed' | 'rejected' = 'confirmed') => {
    const notifyRecord = notifyRecords.find(r => r.id === notifyId);
    if (!notifyRecord) return;

    setNotifyRecords(prev => prev.map(r => {
      if (r.id !== notifyId) return r;
      if (r.respondedIds.includes(playerId) || r.rejectedIds.includes(playerId)) return r;
      if (response === 'confirmed') {
        return { ...r, respondedIds: [...r.respondedIds, playerId] };
      } else {
        return { ...r, rejectedIds: [...r.rejectedIds, playerId] };
      }
    }));

    if (notifyRecord.type === '补位邀请') {
      const waitlistPlayer = waitlist.find(p => p.id === playerId);
      if (waitlistPlayer) {
        const hasInvite = waitlistPlayer.invitedSessions.some(r => r.sessionId === notifyRecord.sessionId);
        if (hasInvite) {
          setWaitlist(prev => prev.map(p => {
            if (p.id !== playerId) return p;
            return {
              ...p,
              invitedSessions: p.invitedSessions.map(r => {
                if (r.sessionId !== notifyRecord.sessionId) return r;
                if (r.status === '已确认' || r.status === '已拒绝') return r;
                const now = new Date().toISOString();
                const newStatus: WaitlistInviteStatus = response === 'confirmed' ? '已确认' : '已拒绝';
                return { ...r, status: newStatus, respondedAt: now };
              }),
            };
          }));
        }
      }
    }
  }, [notifyRecords, waitlist]);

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

  const getRoleFillingInfo = useCallback((sessionId: string) => {
    const session = sessions.find(s => s.id === sessionId);
    if (!session) return [];
    const regs = registrations.filter(r => r.sessionId === sessionId && (r.status === '待确认' || r.status === '已确认' || r.status === '已付定金' || r.status === '候补'));

    const assignedRegs = regs.filter(r => r.assignedRole);
    const unassignedRegs = regs.filter(r => !r.assignedRole);

    return session.roleSlots.map(slot => {
      const playersInSlot = assignedRegs
        .filter(r => r.assignedRole === slot.roleType)
        .map(r => ({ name: r.playerName, role: r.assignedRole || '待分配', assigned: true }));

      return {
        role: slot.roleType,
        need: slot.count,
        has: playersInSlot.length,
        unassigned: unassignedRegs.length,
        players: playersInSlot,
      };
    });
  }, [sessions, registrations]);

  const getInviteRecordsBySession = useCallback((sessionId: string) => {
    const result: { player: WaitlistPlayer; record: WaitlistPlayer['invitedSessions'][number] }[] = [];
    waitlist.forEach(player => {
      player.invitedSessions.forEach(record => {
        if (record.sessionId === sessionId) {
          result.push({ player, record });
        }
      });
    });
    return result.sort((a, b) => b.record.invitedAt.localeCompare(a.record.invitedAt));
  }, [waitlist]);

  const getNotifyRecordsBySession = useCallback((sessionId: string) => {
    return notifyRecords.filter(r => r.sessionId === sessionId).sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  }, [notifyRecords]);

  const getPaymentFollowups = useCallback(() => {
    return sessions
      .filter(s => {
        const status = getSessionStatus(s.id);
        return status === '招募中' || status === '差几人' || status === '待补位';
      })
      .map(session => {
        const sessionRegs = getRegistrationsBySession(session.id);
        const activeRegs = sessionRegs.filter(r => r.status !== '已取消');
        const paidRegs = activeRegs.filter(r => r.depositPaid);
        const unpaidRegs = activeRegs.filter(r => !r.depositPaid);

        const sessionDate = new Date(`${session.date}T${session.startTime}`);
        const refundDeadline = addHours(sessionDate, -session.depositRule.refundDeadlineHours);
        const now = new Date();
        const hoursToDeadline = (refundDeadline.getTime() - now.getTime()) / (1000 * 60 * 60);
        const urgent = hoursToDeadline < 24 && hoursToDeadline > 0;

        return {
          session,
          paid: paidRegs.length,
          paidAmount: paidRegs.reduce((sum, r) => sum + (r.depositAmount || session.depositRule.amount), 0),
          unpaid: unpaidRegs.length,
          unpaidAmount: unpaidRegs.length * session.depositRule.amount,
          refundDeadline: refundDeadline.toLocaleString('zh-CN', {
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          }),
          urgent,
          unpaidPlayers: unpaidRegs.map(r => r.playerName),
        };
      })
      .sort((a, b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0) || a.session.date.localeCompare(b.session.date));
  }, [sessions, getSessionStatus, getRegistrationsBySession]);

  const getSessionTimeline = useCallback((sessionId: string): TimelineEvent[] => {
    const events: TimelineEvent[] = [];
    const session = sessions.find(s => s.id === sessionId);
    if (!session) return events;

    const sessionRegs = getRegistrationsBySession(sessionId);
    const sessionNotify = notifyRecords.filter(n => n.sessionId === sessionId);

    sessionNotify.forEach(n => {
      if (n.type === '补位邀请') {
        events.push({
          id: `t_${n.id}`,
          type: 'invite_sent',
          time: n.sentAt,
          title: '发送补位邀请',
          description: `向 ${n.targetPlayerIds.length} 位候补玩家发送补位邀请`,
          notifyId: n.id,
        });
      }
      if (n.type === '定金提醒') {
        events.push({
          id: `t_${n.id}`,
          type: 'deposit_reminder',
          time: n.sentAt,
          title: '发送定金提醒',
          description: `向 ${n.targetPlayerIds.length} 位玩家发送定金催款提醒`,
          notifyId: n.id,
        });
      }
      if (n.type === '成局通知') {
        events.push({
          id: `t_${n.id}`,
          type: 'session_full',
          time: n.sentAt,
          title: '发送成局通知',
          description: `已向 ${n.targetPlayerIds.length} 位玩家发送成局通知`,
          notifyId: n.id,
        });
      }

      n.respondedIds.forEach(pid => {
        const name = n.targetPlayerNames[n.targetPlayerIds.indexOf(pid)];
        events.push({
          id: `t_${n.id}_c_${pid}`,
          type: 'player_responded',
          time: n.sentAt,
          title: `${name} 确认补位`,
          description: `玩家 ${name} 确认接受补位邀请`,
          playerName: name,
          playerId: pid,
          notifyId: n.id,
        });
      });

      n.rejectedIds.forEach(pid => {
        const name = n.targetPlayerNames[n.targetPlayerIds.indexOf(pid)];
        events.push({
          id: `t_${n.id}_r_${pid}`,
          type: 'player_responded',
          time: n.sentAt,
          title: `${name} 拒绝补位`,
          description: `玩家 ${name} 拒绝了本次补位邀请`,
          playerName: name,
          playerId: pid,
          notifyId: n.id,
        });
      });
    });

    sessionRegs.forEach(r => {
      if (r.fromWaitlistId) {
        events.push({
          id: `t_conv_${r.id}`,
          type: 'converted_to_reg',
          time: r.createdAt,
          title: `${r.playerName} 转入报名`,
          description: `候补玩家 ${r.playerName} 已转入本场报名名单`,
          playerName: r.playerName,
          playerId: r.fromWaitlistId,
        });
      }
      if (r.depositPaid) {
        events.push({
          id: `t_dep_${r.id}`,
          type: 'deposit_paid',
          time: r.createdAt,
          title: `${r.playerName} 支付定金`,
          description: `玩家 ${r.playerName} 已支付定金 ¥${r.depositAmount || session.depositRule.amount}`,
          playerName: r.playerName,
          playerId: r.id,
        });
      }
      if (r.status === '已确认') {
        events.push({
          id: `t_conf_${r.id}`,
          type: 'session_confirmed',
          time: r.createdAt,
          title: `${r.playerName} 已确认`,
          description: `玩家 ${r.playerName} 已确认到场`,
          playerName: r.playerName,
          playerId: r.id,
        });
      }
    });

    return events.sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime());
  }, [sessions, notifyRecords, getRegistrationsBySession, getInviteRecordsBySession]);

  const getRoleFillingDetail = useCallback((sessionId: string): RoleFillingDetail[] => {
    const session = sessions.find(s => s.id === sessionId);
    if (!session) return [];

    const regs = getRegistrationsBySession(sessionId).filter(r =>
      r.status === '待确认' || r.status === '已确认' || r.status === '已付定金' || r.status === '候补'
    );
    const invites = getInviteRecordsBySession(sessionId);

    return session.roleSlots.map(slot => {
      const assignedRegs = regs.filter(r => r.assignedRole === slot.roleType);
      const unassignedRegs = regs.filter(r => !r.assignedRole);
      const rejectedWaitlist = invites.filter(i => i.record.status === '已拒绝');

      return {
        role: slot.roleType as RoleType,
        need: slot.count,
        has: assignedRegs.length,
        missing: slot.count - assignedRegs.length,
        assignedPlayers: assignedRegs.map(r => ({
          name: r.playerName,
          role: r.assignedRole as RoleType,
          assigned: true,
        })),
        unassignedRegs: unassignedRegs.map(r => ({
          name: r.playerName,
          status: r.status,
        })),
        rejectedWaitlist: rejectedWaitlist.map(i => ({
          name: i.player.playerName,
        })),
      };
    });
  }, [sessions, getRegistrationsBySession, getInviteRecordsBySession]);

  const resetToMockData = useCallback(() => {
    setSessions(mockSessions);
    setRegistrations(mockRegistrations);
    setWaitlist(mockWaitlist);
    setNotifyRecords(mockNotifyRecords);
  }, []);

  return (
    <AppContext.Provider value={{
      sessions,
      registrations,
      waitlist,
      notifyRecords,
      addSession,
      updateSession,
      deleteSession,
      addRegistration,
      updateRegistration,
      deleteRegistration,
      addWaitlistPlayer,
      inviteWaitlistPlayer,
      batchInviteWaitlistPlayers,
      updateWaitlistInviteStatus,
      convertWaitlistToRegistration,
      addNotifyRecord,
      markNotifyResponded,
      getSessionById,
      getRegistrationsBySession,
      getConfirmedCount,
      getSessionStatus,
      getRoleFillingInfo,
      getInviteRecordsBySession,
      getNotifyRecordsBySession,
      getPaymentFollowups,
      getSessionTimeline,
      getRoleFillingDetail,
      resetToMockData,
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
