import { useState, useMemo, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { roleColors, inviteStatusColors } from '../data/mockData';
import type { RoleType, WaitlistPlayer, WaitlistInviteStatus } from '../types';
import { Search, UserPlus, Send, MapPin, Calendar, X, Check, Sparkles, AlertCircle, ArrowRight, Clock, CheckCircle, XCircle, Eye } from 'lucide-react';

const roleTypes: RoleType[] = ['菠萝头', '情感位', '反串位', '硬核位', '恐怖位', '机制位'];

interface ScoredPlayer {
  player: WaitlistPlayer;
  score: number;
  reasons: string[];
  matchedRoles: RoleType[];
}

export default function Waitlist() {
  const {
    waitlist,
    sessions,
    batchInviteWaitlistPlayers,
    addWaitlistPlayer,
    getSessionById,
    getSessionStatus,
    getRoleFillingInfo,
    getInviteRecordsBySession,
    updateWaitlistInviteStatus,
    convertWaitlistToRegistration,
    addNotifyRecord,
    getRegistrationsBySession,
  } = useApp();

  const [selectedSessionId, setSelectedSessionId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoles, setSelectedRoles] = useState<RoleType[]>([]);
  const [selectedCity, setSelectedCity] = useState('');
  const [crossCityOnly, setCrossCityOnly] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [checkedPlayerIds, setCheckedPlayerIds] = useState<Set<string>>(new Set());
  const [inviteSent, setInviteSent] = useState(false);
  const [activeTab, setActiveTab] = useState<'recommend' | 'progress'>('recommend');

  const selectedSession = selectedSessionId ? getSessionById(selectedSessionId) : null;
  const sessionStatus = selectedSessionId ? getSessionStatus(selectedSessionId) : null;
  const roleFilling = selectedSessionId ? getRoleFillingInfo(selectedSessionId) : [];
  const inviteRecords = selectedSessionId ? getInviteRecordsBySession(selectedSessionId) : [];
  const sessionRegistrations = selectedSessionId ? getRegistrationsBySession(selectedSessionId) : [];

  const isConvertedToRegistration = useCallback((playerId: string) => {
    return sessionRegistrations.some(r => r.fromWaitlistId === playerId);
  }, [sessionRegistrations]);

  const recruitableSessions = useMemo(() => {
    return sessions.filter(s => {
      const status = getSessionStatus(s.id);
      return status === '招募中' || status === '差几人' || status === '待补位';
    }).sort((a, b) => a.date.localeCompare(b.date));
  }, [sessions, getSessionStatus]);

  const missingRoles = useMemo(() => {
    if (!selectedSession) return [];
    return roleFilling.filter(r => r.has < r.need).map(r => ({
      role: r.role as RoleType,
      need: r.need - r.has,
    }));
  }, [selectedSession, roleFilling]);

  const missingRoleSet = useMemo(() => new Set(missingRoles.map(m => m.role)), [missingRoles]);
  const totalMissing = missingRoles.reduce((s, m) => s + m.need, 0);

  const recommendedPlayers = useMemo(() => {
    if (!selectedSession) return [];
    const alreadyInvitedIds = new Set(inviteRecords.map(r => r.player.id));

    const scored: ScoredPlayer[] = [];

    waitlist.forEach(player => {
      if (alreadyInvitedIds.has(player.id)) return;

      if (!player.availableDates.includes(selectedSession.date)) return;
      const hasMatchingRole = player.preferredRoles.some(r => missingRoleSet.has(r));
      if (!hasMatchingRole) return;
      if (player.city !== selectedSession.city && !player.willingCrossCity) return;

      let score = 0;
      const reasons: string[] = [];
      const matchedRoles: RoleType[] = [];

      const dateMatch = player.availableDates.includes(selectedSession.date);
      if (dateMatch) {
        score += 40;
        reasons.push('日期匹配');
      }

      const roleMatches = player.preferredRoles.filter(r => missingRoleSet.has(r));
      if (roleMatches.length > 0) {
        score += 30 * roleMatches.length;
        matchedRoles.push(...roleMatches);
        reasons.push(`缺${roleMatches.join('/')}位`);
      }

      const sameCity = player.city === selectedSession.city;
      if (sameCity) {
        score += 20;
        reasons.push('同城');
      } else if (player.willingCrossCity) {
        score += 10;
        reasons.push('可跨城');
      }

      if (player.targetScripts && player.targetScripts.some(s => s === selectedSession.scriptName)) {
        score += 15;
        reasons.push('想玩此本');
      }

      scored.push({ player, score, reasons, matchedRoles });
    });

    return scored.sort((a, b) => b.score - a.score);
  }, [waitlist, selectedSession, missingRoleSet, inviteRecords]);

  const filteredPlayers = useMemo(() => {
    const source = waitlist;
    return source.filter(player => {
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        if (!player.playerName.toLowerCase().includes(query) &&
            !player.phone.includes(query) &&
            !(player.wechatId && player.wechatId.toLowerCase().includes(query))) {
          return false;
        }
      }
      if (selectedRoles.length > 0) {
        if (!selectedRoles.some(role => player.preferredRoles.includes(role))) {
          return false;
        }
      }
      if (selectedCity && player.city !== selectedCity) {
        return false;
      }
      if (crossCityOnly && !player.willingCrossCity) {
        return false;
      }
      return true;
    });
  }, [waitlist, searchQuery, selectedRoles, selectedCity, crossCityOnly]);

  const cities = useMemo(() => {
    const citySet = new Set(waitlist.map(p => p.city));
    return Array.from(citySet);
  }, [waitlist]);

  const toggleRole = (role: RoleType) => {
    setSelectedRoles(prev =>
      prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role]
    );
  };

  const togglePlayerCheck = (id: string) => {
    setCheckedPlayerIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); } else { next.add(id); }
      return next;
    });
  };

  const selectAllRecommended = () => {
    const topIds = recommendedPlayers
      .slice(0, Math.min(totalMissing, recommendedPlayers.length))
      .map(r => r.player.id);
    setCheckedPlayerIds(new Set(topIds));
  };

  const handleBatchInvite = () => {
    if (checkedPlayerIds.size === 0 || !selectedSessionId || !selectedSession) return;

    batchInviteWaitlistPlayers(Array.from(checkedPlayerIds), selectedSessionId);

    const selectedPlayers = waitlist.filter(p => checkedPlayerIds.has(p.id));
    const session = selectedSession;
    const notifyTemplates: Record<string, any> = {
      '补位邀请': (s: typeof session) => ({
        title: `📢 补位邀请：《${s.scriptName}》差你一个！`,
        body: `嗨！《${s.scriptName}》还差几位玩家就能成局啦！\n\n时间：${s.date} ${s.startTime}\n门店：${s.city} · ${s.store}\n定金：¥${s.depositRule.amount}\n\n回复"确认"接受补位\n回复"拒绝"婉拒本次邀请`,
      }),
    };
    const { title, body } = notifyTemplates['补位邀请'](session);

    addNotifyRecord({
      sessionId: selectedSessionId,
      type: '补位邀请',
      title,
      body,
      targetPlayerIds: selectedPlayers.map(p => p.id),
      targetPlayerNames: selectedPlayers.map(p => p.playerName),
      respondedIds: [],
      rejectedIds: [],
    });

    setCheckedPlayerIds(new Set());
    setInviteSent(true);
    setTimeout(() => setInviteSent(false), 3000);
  };

  const handleUpdateInviteStatus = (playerId: string, status: WaitlistInviteStatus) => {
    if (!selectedSessionId) return;
    updateWaitlistInviteStatus(playerId, selectedSessionId, status);
  };

  const handleConvertToRegistration = (playerId: string) => {
    if (!selectedSessionId) return;
    const record = inviteRecords.find(r => r.player.id === playerId);
    const assignedRole = record?.record?.assignedRole || record?.player.preferredRoles?.find(r => missingRoleSet.has(r));
    const newReg = convertWaitlistToRegistration(playerId, selectedSessionId, assignedRole);
    if (newReg) {
      alert(`已将 ${record?.player.playerName} 转为本场报名名单！`);
    }
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  const inviteCounts = useMemo(() => {
    const c: Record<string, number> = { '已邀请': 0, '已读': 0, '已确认': 0, '已拒绝': 0 };
    inviteRecords.forEach(r => { c[r.record.status]++; });
    return c;
  }, [inviteRecords]);

  const [newPlayer, setNewPlayer] = useState({
    playerName: '',
    phone: '',
    wechatId: '',
    city: '',
    availableDates: [] as string[],
    preferredRoles: [] as RoleType[],
    willingCrossCity: false,
    targetScripts: '' as string,
    notes: '',
  });

  const handleAddPlayer = (e: React.FormEvent) => {
    e.preventDefault();
    addWaitlistPlayer({
      playerName: newPlayer.playerName,
      phone: newPlayer.phone,
      wechatId: newPlayer.wechatId || undefined,
      city: newPlayer.city,
      availableDates: newPlayer.availableDates,
      preferredRoles: newPlayer.preferredRoles,
      willingCrossCity: newPlayer.willingCrossCity,
      targetScripts: newPlayer.targetScripts ? newPlayer.targetScripts.split(/[,，]/).map(s => s.trim()).filter(Boolean) : undefined,
      notes: newPlayer.notes || undefined,
    });
    setShowAddModal(false);
    setNewPlayer({
      playerName: '', phone: '', wechatId: '', city: '',
      availableDates: [], preferredRoles: [], willingCrossCity: false,
      targetScripts: '', notes: '',
    });
  };

  const addDate = (date: string) => {
    if (date && !newPlayer.availableDates.includes(date)) {
      setNewPlayer(prev => ({ ...prev, availableDates: [...prev.availableDates, date].sort() }));
    }
  };

  const removeDate = (date: string) => {
    setNewPlayer(prev => ({ ...prev, availableDates: prev.availableDates.filter(d => d !== date) }));
  };

  const toggleNewRole = (role: RoleType) => {
    setNewPlayer(prev => ({
      ...prev,
      preferredRoles: prev.preferredRoles.includes(role) ? prev.preferredRoles.filter(r => r !== role) : [...prev.preferredRoles, role],
    }));
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">候补池</h2>
          <p className="text-slate-500 mt-1">选缺人场次，智能推荐补位玩家，跟踪邀约进度</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
        >
          <UserPlus className="w-4 h-4" />
          添加候补玩家
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-6">
        <h3 className="text-sm font-semibold text-slate-700 mb-3">选择缺人场次</h3>
        <select
          value={selectedSessionId}
          onChange={(e) => { setSelectedSessionId(e.target.value); setCheckedPlayerIds(new Set()); setActiveTab('recommend'); }}
          className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-white"
        >
          <option value="">-- 选择一个缺人场次 --</option>
          {recruitableSessions.map(session => {
            const status = getSessionStatus(session.id);
            return (
              <option key={session.id} value={session.id}>
                {session.date} {session.startTime} · {session.scriptName} · {session.city} [{status}]
              </option>
            );
          })}
        </select>

        {selectedSession && (
          <div className="mt-4 p-4 bg-primary-50 border border-primary-100 rounded-xl">
            <div className="flex items-start justify-between">
              <div>
                <h4 className="font-semibold text-primary-900">{selectedSession.scriptName}</h4>
                <p className="text-sm text-primary-700 mt-1">
                  {selectedSession.date} {selectedSession.startTime} · {selectedSession.city} · {selectedSession.store}
                </p>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${sessionStatus === '待补位' ? 'bg-red-100 text-red-700' : sessionStatus === '差几人' ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700'}`}>
                {sessionStatus}
              </span>
            </div>

            {missingRoles.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2 items-center">
                <span className="text-sm text-primary-700">还缺：</span>
                {missingRoles.map(m => (
                  <span key={m.role} className={`px-2.5 py-1 rounded-full text-xs font-medium border ${roleColors[m.role]}`}>
                    缺{m.need}{m.role}
                  </span>
                ))}
                <span className="text-xs text-slate-500 ml-2">共缺{totalMissing}人</span>
              </div>
            ) : (
              <p className="mt-3 text-sm text-green-700">该场次角色已满</p>
            )}
          </div>
        )}
      </div>

      {selectedSession && (
        <>
          <div className="bg-white rounded-xl border border-slate-200 mb-6 overflow-hidden">
            <div className="flex border-b border-slate-200">
              <button
                onClick={() => setActiveTab('recommend')}
                className={`flex-1 px-6 py-3.5 text-sm font-medium transition-colors ${activeTab === 'recommend' ? 'text-primary-700 bg-primary-50 border-b-2 border-primary-500' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
              >
                <div className="flex items-center justify-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  智能推荐
                  <span className="text-xs px-1.5 py-0.5 rounded-full bg-white/70 text-slate-500">{recommendedPlayers.length}</span>
                </div>
              </button>
              <button
                onClick={() => setActiveTab('progress')}
                className={`flex-1 px-6 py-3.5 text-sm font-medium transition-colors ${activeTab === 'progress' ? 'text-primary-700 bg-primary-50 border-b-2 border-primary-500' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}
              >
                <div className="flex items-center justify-center gap-2">
                  <Clock className="w-4 h-4" />
                  邀约进度
                  <span className="text-xs px-1.5 py-0.5 rounded-full bg-white/70 text-slate-500">{inviteRecords.length}</span>
                </div>
              </button>
            </div>

            {activeTab === 'recommend' && (
              <div className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-700">推荐候补玩家</h3>
                    <p className="text-xs text-slate-400 mt-0.5">已自动过滤日期不匹配、角色不符、异地不愿跨城的玩家</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {recommendedPlayers.length > 0 && (
                      <button
                        onClick={selectAllRecommended}
                        className="text-xs text-primary-600 hover:text-primary-800 font-medium bg-primary-50 px-3 py-1.5 rounded-lg hover:bg-primary-100 transition-colors"
                      >
                        全选前{Math.min(totalMissing, recommendedPlayers.length)}位推荐
                      </button>
                    )}
                    {checkedPlayerIds.size > 0 && (
                      <button
                        onClick={handleBatchInvite}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
                      >
                        <Send className="w-3.5 h-3.5" />
                        批量邀请 ({checkedPlayerIds.size}人)
                      </button>
                    )}
                  </div>
                </div>

                {inviteSent && (
                  <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-green-700">补位邀请已发送！玩家可回复确认或拒绝</span>
                  </div>
                )}

                {recommendedPlayers.length === 0 ? (
                  <div className="py-10 text-center">
                    <AlertCircle className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="text-slate-500">暂无完全匹配的候补玩家</p>
                    <p className="text-xs text-slate-400 mt-1">试试添加新玩家，或适当放宽条件</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {recommendedPlayers.map(({ player, score, reasons, matchedRoles }) => {
                      const isChecked = checkedPlayerIds.has(player.id);
                      return (
                        <div
                          key={player.id}
                          className={`p-4 rounded-xl border transition-all ${
                            isChecked
                              ? 'border-primary-300 bg-primary-50'
                              : 'border-slate-200 hover:border-primary-200 hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-start gap-4">
                            <div
                              className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 mt-1 cursor-pointer transition-all ${
                                isChecked ? 'border-primary-600 bg-primary-600' : 'border-slate-300'
                              }`}
                              onClick={() => togglePlayerCheck(player.id)}
                            >
                              {isChecked && <Check className="w-3 h-3 text-white" />}
                            </div>

                            <div className="flex-1 min-w-0" onClick={() => togglePlayerCheck(player.id)}>
                              <div className="flex items-center gap-3 flex-wrap">
                                <h4 className="font-medium text-slate-900">{player.playerName}</h4>
                                <span className="text-sm text-slate-500">{player.phone}</span>
                                {player.wechatId && (
                                  <span className="text-xs text-slate-400">微信: {player.wechatId}</span>
                                )}
                                {player.willingCrossCity && (
                                  <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full font-medium">可跨城</span>
                                )}
                              </div>

                              <div className="mt-2 flex items-center gap-4 text-sm text-slate-600">
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                  {player.city}
                                  {player.city === selectedSession.city && <span className="text-green-600 text-xs">✓同城</span>}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                  <span className="text-green-600">日期匹配</span>
                                </span>
                              </div>

                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {player.preferredRoles.map(role => (
                                  <span
                                    key={role}
                                    className={`px-2 py-0.5 rounded text-xs font-medium border ${
                                      matchedRoles.includes(role)
                                        ? roleColors[role] + ' ring-2 ring-primary-300 ring-offset-1'
                                        : roleColors[role]
                                    }`}
                                  >
                                    {role}{matchedRoles.includes(role) ? ' ✓' : ''}
                                  </span>
                                ))}
                              </div>

                              {player.targetScripts && player.targetScripts.includes(selectedSession.scriptName) && (
                                <p className="mt-1 text-xs text-primary-600 font-medium">想玩此本！</p>
                              )}
                            </div>

                            <div className="flex flex-col items-end gap-1 flex-shrink-0">
                              <div className="flex items-center gap-1">
                                <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-primary-500 transition-all"
                                    style={{ width: `${Math.min(score, 100)}%` }}
                                  ></div>
                                </div>
                                <span className="text-xs font-semibold text-primary-600">{score}分</span>
                              </div>
                              <div className="flex flex-wrap justify-end gap-1">
                                {reasons.map(r => (
                                  <span key={r} className="px-1.5 py-0.5 bg-slate-100 text-slate-500 text-xs rounded">
                                    {r}
                                  </span>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'progress' && (
              <div className="p-5">
                {inviteRecords.length === 0 ? (
                  <div className="py-10 text-center">
                    <Clock className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="text-slate-500">暂无邀约记录</p>
                    <p className="text-xs text-slate-400 mt-1">切换到「智能推荐」邀请候补玩家</p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-4 gap-3 mb-5">
                      <div className="p-3 bg-primary-50 rounded-lg text-center">
                        <p className="text-2xl font-bold text-primary-700">{inviteCounts['已邀请']}</p>
                        <p className="text-xs text-primary-600">已邀请</p>
                      </div>
                      <div className="p-3 bg-blue-50 rounded-lg text-center">
                        <p className="text-2xl font-bold text-blue-700">{inviteCounts['已读']}</p>
                        <p className="text-xs text-blue-600">已读</p>
                      </div>
                      <div className="p-3 bg-green-50 rounded-lg text-center">
                        <p className="text-2xl font-bold text-green-700">{inviteCounts['已确认']}</p>
                        <p className="text-xs text-green-600">已确认</p>
                      </div>
                      <div className="p-3 bg-red-50 rounded-lg text-center">
                        <p className="text-2xl font-bold text-red-500">{inviteCounts['已拒绝']}</p>
                        <p className="text-xs text-red-500">已拒绝</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {inviteRecords.map(({ player, record }) => (
                        <div key={player.id} className="p-4 rounded-xl border border-slate-200 bg-white">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex items-start gap-3 flex-1">
                              <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                                <span className="text-primary-700 font-semibold text-sm">{player.playerName.charAt(0)}</span>
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="font-medium text-slate-900">{player.playerName}</h4>
                                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${inviteStatusColors[record.status]}`}>
                                    {record.status}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-500 mt-0.5">{player.phone}</p>
                                <div className="mt-1.5 flex flex-wrap gap-1">
                                  {player.preferredRoles.map(role => (
                                    <span key={role} className={`px-1.5 py-0.5 rounded text-xs font-medium border ${roleColors[role]}`}>{role}</span>
                                  ))}
                                </div>
                                <div className="mt-1.5 flex items-center gap-3 text-xs text-slate-400">
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3 h-3" /> 邀请于 {formatTime(record.invitedAt)}
                                  </span>
                                  {record.readAt && (
                                    <span className="flex items-center gap-1">
                                      <Eye className="w-3 h-3" /> {formatTime(record.readAt)}已读
                                    </span>
                                  )}
                                  {record.respondedAt && (
                                    <span className="flex items-center gap-1">
                                      {record.status === '已确认' ? <CheckCircle className="w-3 h-3 text-green-500" /> : <XCircle className="w-3 h-3 text-red-500" />}
                                      {formatTime(record.respondedAt)}回复
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 flex-shrink-0">
                              {(record.status === '已邀请') && (
                                <button
                                  onClick={() => handleUpdateInviteStatus(player.id, '已读')}
                                  className="px-2.5 py-1.5 text-xs text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors font-medium"
                                >
                                  标记已读
                                </button>
                              )}
                              {(record.status === '已邀请' || record.status === '已读') && (
                                <>
                                  <button
                                    onClick={() => handleUpdateInviteStatus(player.id, '已确认')}
                                    className="px-2.5 py-1.5 text-xs text-green-600 bg-green-50 hover:bg-green-100 rounded-lg transition-colors font-medium flex items-center gap-1"
                                  >
                                    <Check className="w-3 h-3" />确认补位
                                  </button>
                                  <button
                                    onClick={() => handleUpdateInviteStatus(player.id, '已拒绝')}
                                    className="px-2.5 py-1.5 text-xs text-red-500 bg-red-50 hover:bg-red-100 rounded-lg transition-colors font-medium flex items-center gap-1"
                                  >
                                    <X className="w-3 h-3" />拒绝
                                  </button>
                                </>
                              )}
                              {record.status === '已确认' && (
                                isConvertedToRegistration(player.id) ? (
                                  <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 text-slate-500 text-xs rounded-lg font-medium cursor-not-allowed">
                                    <Check className="w-3 h-3" />
                                    已转报名
                                  </span>
                                ) : (
                                  <button
                                    onClick={() => handleConvertToRegistration(player.id)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-primary-600 text-white text-xs rounded-lg hover:bg-primary-700 transition-colors font-medium"
                                  >
                                    <ArrowRight className="w-3 h-3" />
                                    转报名名单
                                  </button>
                                )
                              )}
                              {record.status === '已拒绝' && (
                                <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-50 text-red-500 text-xs rounded-lg font-medium">
                                  <X className="w-3 h-3" />
                                  已拒绝补位
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-sm font-semibold text-slate-700 mb-3">全部候补玩家</h3>
        <div className="flex items-center gap-4 flex-wrap mb-4">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="搜索姓名、电话、微信号..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm"
              />
            </div>
          </div>
          <select
            value={selectedCity}
            onChange={(e) => setSelectedCity(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm bg-white"
          >
            <option value="">全部城市</option>
            {cities.map(city => <option key={city} value={city}>{city}</option>)}
          </select>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={crossCityOnly} onChange={(e) => setCrossCityOnly(e.target.checked)} className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500" />
            <span className="text-sm text-slate-600">可跨城</span>
          </label>
        </div>
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <span className="text-sm text-slate-500">角色：</span>
          {roleTypes.map(role => (
            <button
              key={role}
              onClick={() => toggleRole(role)}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${
                selectedRoles.includes(role) ? roleColors[role] + ' ring-2 ring-offset-1 ring-primary-400' : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {role}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-4 mb-4">
          <div className="bg-slate-50 rounded-lg p-3 text-center">
            <p className="text-lg font-bold text-slate-700">{waitlist.length}</p>
            <p className="text-xs text-slate-500">候补总人数</p>
          </div>
          <div className="bg-primary-50 rounded-lg p-3 text-center">
            <p className="text-lg font-bold text-primary-700">{filteredPlayers.length}</p>
            <p className="text-xs text-primary-600">筛选结果</p>
          </div>
          <div className="bg-green-50 rounded-lg p-3 text-center">
            <p className="text-lg font-bold text-green-700">{waitlist.filter(p => p.willingCrossCity).length}</p>
            <p className="text-xs text-green-600">可跨城玩家</p>
          </div>
          <div className="bg-orange-50 rounded-lg p-3 text-center">
            <p className="text-lg font-bold text-orange-600">{recruitableSessions.length}</p>
            <p className="text-xs text-orange-500">待补位场次</p>
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredPlayers.length === 0 ? (
            <div className="py-8 text-center text-slate-400">没有符合条件的候补玩家</div>
          ) : (
            filteredPlayers.map(player => (
              <div key={player.id} className="py-3 flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                  <span className="text-primary-700 font-semibold text-xs">{player.playerName.charAt(0)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-900 text-sm">{player.playerName}</span>
                    <span className="text-xs text-slate-500">{player.phone}</span>
                    {player.willingCrossCity && <span className="px-1.5 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">可跨城</span>}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {player.preferredRoles.map(role => (
                      <span key={role} className={`px-1.5 py-0.5 rounded text-xs font-medium border ${roleColors[role]}`}>{role}</span>
                    ))}
                  </div>
                </div>
                <div className="text-xs text-slate-500 flex items-center gap-1 flex-shrink-0">
                  <MapPin className="w-3 h-3" />
                  {player.city}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-200 sticky top-0 bg-white">
              <h3 className="text-lg font-semibold text-slate-900">添加候补玩家</h3>
              <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleAddPlayer} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">姓名 <span className="text-red-500">*</span></label>
                  <input type="text" value={newPlayer.playerName} onChange={(e) => setNewPlayer(prev => ({ ...prev, playerName: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">电话 <span className="text-red-500">*</span></label>
                  <input type="tel" value={newPlayer.phone} onChange={(e) => setNewPlayer(prev => ({ ...prev, phone: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm" required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">微信号</label>
                  <input type="text" value={newPlayer.wechatId} onChange={(e) => setNewPlayer(prev => ({ ...prev, wechatId: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">所在城市 <span className="text-red-500">*</span></label>
                  <input type="text" value={newPlayer.city} onChange={(e) => setNewPlayer(prev => ({ ...prev, city: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm" placeholder="如：上海" required />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">可接受角色 <span className="text-red-500">*</span></label>
                <div className="flex flex-wrap gap-2">
                  {roleTypes.map(role => (
                    <button key={role} type="button" onClick={() => toggleNewRole(role)} className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${newPlayer.preferredRoles.includes(role) ? roleColors[role] : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'}`}>
                      {role}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">可到时间</label>
                <div className="flex gap-2 mb-2">
                  <input type="date" onChange={(e) => addDate(e.target.value)} className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm" />
                </div>
                <div className="flex flex-wrap gap-1">
                  {newPlayer.availableDates.map(date => (
                    <span key={date} className="inline-flex items-center gap-1 px-2 py-1 bg-primary-50 text-primary-700 text-xs rounded">
                      {date}
                      <button type="button" onClick={() => removeDate(date)} className="hover:text-primary-900"><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={newPlayer.willingCrossCity} onChange={(e) => setNewPlayer(prev => ({ ...prev, willingCrossCity: e.target.checked }))} className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500" />
                <span className="text-sm text-slate-700">愿意跨城拼车</span>
              </label>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">想玩的剧本</label>
                <input type="text" value={newPlayer.targetScripts} onChange={(e) => setNewPlayer(prev => ({ ...prev, targetScripts: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm" placeholder="多个剧本用逗号分隔" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">备注</label>
                <textarea value={newPlayer.notes} onChange={(e) => setNewPlayer(prev => ({ ...prev, notes: e.target.value }))} rows={2} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm resize-none" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium">取消</button>
                <button type="submit" className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium">添加</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
