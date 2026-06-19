import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { roleColors, statusColors } from '../data/mockData';
import type { PlayerRegistration, RegistrationStatus, PaymentMethod, RoleType, NotifyType } from '../types';
import { Check, X, Clock, MapPin, User, Phone, MessageSquare, Send, Edit2, Mail, Eye, FileText, History, AlertCircle, CheckCircle, XCircle, TrendingUp, ArrowRight, DollarSign, UserCheck, UserX, Users } from 'lucide-react';

interface NotifyDraft {
  type: NotifyType;
  title: string;
  body: string;
  targets: PlayerRegistration[];
}

const notifyTemplates: Record<NotifyType, (session: { scriptName: string; date: string; startTime: string; city: string; store: string; host: string; depositRule: { amount: number; refundDeadlineHours: number } }) => { title: string; body: string }> = {
  '成局通知': (s) => ({
    title: `🎉 成局通知：《${s.scriptName}》已成团！`,
    body: `恭喜！《${s.scriptName}》已成功成团！\n\n时间：${s.date} ${s.startTime}\n门店：${s.city} · ${s.store}\n主持人：${s.host}\n\n请准时到达门店，提前15分钟签到。\n如有变动请联系店家。期待与您一起沉浸！`,
  }),
  '补位邀请': (s) => ({
    title: `📢 补位邀请：《${s.scriptName}》差你一个！`,
    body: `嗨！《${s.scriptName}》还差几位玩家就能成局啦！\n\n时间：${s.date} ${s.startTime}\n门店：${s.city} · ${s.store}\n定金：¥${s.depositRule.amount}\n\n👇 快速回复（点击即可）：\n✅ 回复【确认】接受补位\n❌ 回复【拒绝】婉拒本次邀请\n\n你的回复会自动同步给店家~`,
  }),
  '定金提醒': (s) => ({
    title: `💰 定金提醒：《${s.scriptName}》请尽快支付定金`,
    body: `您好！您报名的《${s.scriptName}》还需要支付定金来锁定名额。\n\n定金金额：¥${s.depositRule.amount}\n退款截止：开场前${s.depositRule.refundDeadlineHours}小时\n\n请尽快联系店家支付定金，超时名额将释放给候补玩家。`,
  }),
};

export default function Roster() {
  const [searchParams, setSearchParams] = useSearchParams();
  const sessionId = searchParams.get('session') || '';
  const {
    sessions,
    getRegistrationsBySession,
    getSessionById,
    getConfirmedCount,
    updateRegistration,
    getNotifyRecordsBySession,
    addNotifyRecord,
    markNotifyResponded,
    getSessionTimeline,
    getPaymentFollowups,
  } = useApp();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<PlayerRegistration>>({});
  const [filterStatus, setFilterStatus] = useState<RegistrationStatus | 'all'>('all');
  const [showNotifyPanel, setShowNotifyPanel] = useState(false);
  const [selectedNotifyType, setSelectedNotifyType] = useState<NotifyType>('成局通知');
  const [showPreview, setShowPreview] = useState(false);
  const [notifyTab, setNotifyTab] = useState<'draft' | 'history' | 'timeline'>('draft');
  const [historyFilterType, setHistoryFilterType] = useState<NotifyType | 'all'>('all');
  const [historyFilterResponse, setHistoryFilterResponse] = useState<'all' | 'responded' | 'unresponded' | 'rejected'>('all');
  const [historyFilterTime, setHistoryFilterTime] = useState<'all' | 'today' | 'last3' | 'last7'>('all');

  const currentSession = sessionId ? getSessionById(sessionId) : null;
  const registrations = sessionId ? getRegistrationsBySession(sessionId) : [];
  const confirmedCount = sessionId ? getConfirmedCount(sessionId) : 0;
  const notifyHistory = sessionId ? getNotifyRecordsBySession(sessionId) : [];
  const timelineEvents = sessionId ? getSessionTimeline(sessionId) : [];
  const paymentFollowup = sessionId ? getPaymentFollowups().find(f => f.session.id === sessionId) : null;
  const filteredNotifyHistory = useMemo(() => {
    let result = [...notifyHistory];
    if (historyFilterType !== 'all') {
      result = result.filter(n => n.type === historyFilterType);
    }
    if (historyFilterResponse !== 'all') {
      result = result.filter(n => {
        const hasResponded = n.respondedIds.length > 0;
        const hasRejected = n.rejectedIds.length > 0;
        const hasUnresponded = n.targetPlayerIds.some(id => !n.respondedIds.includes(id) && !n.rejectedIds.includes(id));
        if (historyFilterResponse === 'responded') return hasResponded;
        if (historyFilterResponse === 'rejected') return hasRejected;
        if (historyFilterResponse === 'unresponded') return hasUnresponded;
        return true;
      });
    }
    if (historyFilterTime !== 'all') {
      const cutoff = new Date();
      if (historyFilterTime === 'today') {
        cutoff.setHours(0, 0, 0, 0);
      } else if (historyFilterTime === 'last3') {
        cutoff.setDate(cutoff.getDate() - 3);
      } else if (historyFilterTime === 'last7') {
        cutoff.setDate(cutoff.getDate() - 7);
      }
      result = result.filter(n => new Date(n.sentAt) >= cutoff);
    }
    return result;
  }, [notifyHistory, historyFilterType, historyFilterResponse, historyFilterTime]);

  const historyStats = useMemo(() => {
    const typeCounts: Record<string, number> = { all: notifyHistory.length };
    const respCounts: Record<string, number> = { all: notifyHistory.length, responded: 0, unresponded: 0, rejected: 0 };
    notifyHistory.forEach(n => {
      typeCounts[n.type] = (typeCounts[n.type] || 0) + 1;
      if (n.respondedIds.length > 0) respCounts.responded++;
      if (n.rejectedIds.length > 0) respCounts.rejected++;
      if (n.targetPlayerIds.some(id => !n.respondedIds.includes(id) && !n.rejectedIds.includes(id))) respCounts.unresponded++;
    });
    return { type: typeCounts, response: respCounts };
  }, [notifyHistory]);

  const sessionOptions = useMemo(() => {
    return sessions.sort((a, b) => a.date.localeCompare(b.date));
  }, [sessions]);

  const filteredRegistrations = useMemo(() => {
    if (filterStatus === 'all') return registrations;
    return registrations.filter(r => r.status === filterStatus);
  }, [registrations, filterStatus]);

  const handleSessionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (value) { searchParams.set('session', value); } else { searchParams.delete('session'); }
    setSearchParams(searchParams);
  };

  const startEdit = (reg: PlayerRegistration) => {
    setEditingId(reg.id);
    setEditForm({
      depositPaid: reg.depositPaid, depositAmount: reg.depositAmount, paymentMethod: reg.paymentMethod,
      idVerified: reg.idVerified, idNotes: reg.idNotes, arrivalTime: reg.arrivalTime,
      assignedRole: reg.assignedRole, notes: reg.notes, status: reg.status,
    });
  };

  const saveEdit = () => {
    if (editingId) { updateRegistration(editingId, editForm); setEditingId(null); setEditForm({}); }
  };

  const cancelEdit = () => { setEditingId(null); setEditForm({}); };

  const confirmStatus = (regId: string, status: RegistrationStatus) => { updateRegistration(regId, { status }); };

  const toggleDeposit = (reg: PlayerRegistration) => {
    if (reg.depositPaid) { updateRegistration(reg.id, { depositPaid: false, depositAmount: undefined, paymentMethod: undefined }); }
    else { updateRegistration(reg.id, { depositPaid: true, depositAmount: currentSession?.depositRule.amount || 0, paymentMethod: '微信' }); }
  };

  const toggleIdVerified = (reg: PlayerRegistration) => { updateRegistration(reg.id, { idVerified: !reg.idVerified }); };

  const canNotify = currentSession && confirmedCount >= currentSession.totalPlayers;

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { '待确认': 0, '已付定金': 0, '已确认': 0, '已取消': 0, '候补': 0 };
    registrations.forEach(r => { if (counts[r.status] !== undefined) { counts[r.status]++; } });
    return counts;
  }, [registrations]);

  const notifyDrafts = useMemo<NotifyDraft[]>(() => {
    if (!currentSession) return [];
    const s = currentSession;
    return [
      {
        type: '成局通知',
        ...notifyTemplates['成局通知'](s),
        targets: registrations.filter(r => r.status === '已确认' || r.status === '已付定金'),
      },
      {
        type: '补位邀请',
        ...notifyTemplates['补位邀请'](s),
        targets: registrations.filter(r => r.status === '待确认'),
      },
      {
        type: '定金提醒',
        ...notifyTemplates['定金提醒'](s),
        targets: registrations.filter(r => !r.depositPaid && r.status !== '已取消' && r.status !== '候补'),
      },
    ];
  }, [currentSession, registrations]);

  const currentDraft = notifyDrafts.find(d => d.type === selectedNotifyType);

  const handleSendNotify = () => {
    if (!currentDraft || !sessionId) return;
    addNotifyRecord({
      sessionId,
      type: currentDraft.type,
      title: currentDraft.title,
      body: currentDraft.body,
      targetPlayerIds: currentDraft.targets.map(t => t.id),
      targetPlayerNames: currentDraft.targets.map(t => t.playerName),
      respondedIds: [],
      rejectedIds: [],
    });
    alert(`${currentDraft.type}已发送给 ${currentDraft.targets.length} 位玩家！`);
    setShowNotifyPanel(false);
    setShowPreview(false);
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">名单确认</h2>
          <p className="text-slate-500 mt-1">逐个核对定金、身份证明和到店时间</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {currentSession && (
            <button
              onClick={() => { setNotifyTab('timeline'); setShowNotifyPanel(true); }}
              className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium"
            >
              <TrendingUp className="w-4 h-4" />
              成局进度
              {timelineEvents.length > 0 && <span className="px-1.5 py-0.5 bg-primary-100 text-primary-700 text-xs rounded-full">{timelineEvents.length}</span>}
            </button>
          )}
          {currentSession && (
            <button
              onClick={() => { setNotifyTab('history'); setShowNotifyPanel(true); }}
              className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium"
            >
              <History className="w-4 h-4" />
              发送记录
              {notifyHistory.length > 0 && <span className="px-1.5 py-0.5 bg-primary-100 text-primary-700 text-xs rounded-full">{notifyHistory.length}</span>}
            </button>
          )}
          {currentSession && (
            <button
              onClick={() => { setNotifyTab('draft'); setShowNotifyPanel(true); }}
              className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium"
            >
              <Mail className="w-4 h-4" />
              通知草稿
            </button>
          )}
          {canNotify && (
            <button
              onClick={() => { setSelectedNotifyType('成局通知'); setNotifyTab('draft'); setShowNotifyPanel(true); }}
              className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
            >
              <Send className="w-4 h-4" />
              发送成局通知
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-6">
        <div className="flex items-center gap-4">
          <label className="text-sm font-medium text-slate-700">选择场次：</label>
          <select
            value={sessionId}
            onChange={handleSessionChange}
            className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-white min-w-[300px]"
          >
            <option value="">-- 请选择场次 --</option>
            {sessionOptions.map(session => (
              <option key={session.id} value={session.id}>
                {session.date} {session.startTime} · {session.scriptName} · {session.city}
              </option>
            ))}
          </select>
        </div>
      </div>

      {!currentSession ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <p className="text-slate-400">请选择一个场次查看名单</p>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-xl border border-slate-200 p-5 mb-6">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">{currentSession.scriptName}</h3>
                <div className="flex items-center gap-4 mt-2 text-sm text-slate-600">
                  <span className="flex items-center gap-1"><Clock className="w-4 h-4" />{currentSession.date} {currentSession.startTime}</span>
                  <span className="flex items-center gap-1"><MapPin className="w-4 h-4" />{currentSession.city} · {currentSession.store}</span>
                  <span className="flex items-center gap-1"><User className="w-4 h-4" />{currentSession.host}</span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-slate-900">{confirmedCount}<span className="text-lg text-slate-400">/{currentSession.totalPlayers}</span></p>
                <p className="text-sm text-slate-500">已确认报名</p>
              </div>
            </div>
            <div className="grid grid-cols-5 gap-4 mt-4 pt-4 border-t border-slate-100">
              <div className="text-center p-3 bg-slate-50 rounded-lg"><p className="text-xl font-semibold text-slate-700">{statusCounts['待确认']}</p><p className="text-xs text-slate-500">待确认</p></div>
              <div className="text-center p-3 bg-yellow-50 rounded-lg"><p className="text-xl font-semibold text-yellow-700">{statusCounts['已付定金']}</p><p className="text-xs text-yellow-600">已付定金</p></div>
              <div className="text-center p-3 bg-green-50 rounded-lg"><p className="text-xl font-semibold text-green-700">{statusCounts['已确认']}</p><p className="text-xs text-green-600">已确认</p></div>
              <div className="text-center p-3 bg-primary-50 rounded-lg"><p className="text-xl font-semibold text-primary-700">{statusCounts['候补'] || 0}</p><p className="text-xs text-primary-600">候补补位</p></div>
              <div className="text-center p-3 bg-gray-50 rounded-lg"><p className="text-xl font-semibold text-gray-500">{statusCounts['已取消']}</p><p className="text-xs text-gray-400">已取消</p></div>
            </div>
            {canNotify && (
              <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center justify-between">
                <span className="text-sm text-green-700">🎉 人已齐，可以发送成局通知啦！</span>
                <button onClick={() => { setSelectedNotifyType('成局通知'); setNotifyTab('draft'); setShowNotifyPanel(true); }} className="px-4 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors font-medium">一键发送通知</button>
              </div>
            )}
            {notifyHistory.some(n => n.targetPlayerIds.length > n.respondedIds.length) && (
              <div className="mt-3 p-3 bg-orange-50 border border-orange-200 rounded-lg flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-orange-500 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm text-orange-800 font-medium">
                    有 {notifyHistory.filter(n => n.targetPlayerIds.length > n.respondedIds.length).reduce((sum, n) => sum + (n.targetPlayerIds.length - n.respondedIds.length), 0)} 位玩家未回复通知
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {notifyHistory.filter(n => n.targetPlayerIds.length > n.respondedIds.length).slice(0, 2).map(n => {
                      const unresp = n.targetPlayerIds.filter(id => !n.respondedIds.includes(id));
                      return unresp.map(id => {
                        const name = n.targetPlayerNames[n.targetPlayerIds.indexOf(id)];
                        return <span key={`${n.id}-${id}`} className="px-2 py-0.5 bg-white border border-orange-200 text-xs text-orange-700 rounded">{name}（{n.type}）</span>;
                      });
                    })}
                  </div>
                </div>
                <button onClick={() => { setNotifyTab('history'); setShowNotifyPanel(true); }} className="text-xs text-orange-700 hover:text-orange-900 font-medium">查看详情</button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <span className="text-sm text-slate-500">筛选：</span>
            {(['all', '待确认', '已付定金', '已确认', '候补', '已取消'] as const).map(status => (
              <button key={status} onClick={() => setFilterStatus(status)} className={`px-3 py-1 rounded-full text-sm font-medium transition-all ${filterStatus === status ? 'bg-primary-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                {status === 'all' ? '全部' : status}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-semibold text-slate-900">报名名单</h3>
              <span className="text-sm text-slate-500">共 {filteredRegistrations.length} 人</span>
            </div>
            <div className="divide-y divide-slate-100">
              {filteredRegistrations.length === 0 ? (
                <div className="py-12 text-center text-slate-400">暂无报名记录</div>
              ) : (
                filteredRegistrations.map(reg => (
                  <div key={reg.id} className={`p-4 hover:bg-slate-50 transition-colors ${reg.status === '已取消' ? 'opacity-60' : ''}`}>
                    {editingId === reg.id ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-4 gap-3">
                          <div><label className="text-xs text-slate-500">状态</label><select value={editForm.status || ''} onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as RegistrationStatus }))} className="w-full mt-1 px-2 py-1.5 border border-slate-300 rounded text-sm"><option value="待确认">待确认</option><option value="已付定金">已付定金</option><option value="已确认">已确认</option><option value="候补">候补</option><option value="已取消">已取消</option></select></div>
                          <div><label className="text-xs text-slate-500">定金</label><div className="flex items-center gap-2 mt-1"><input type="checkbox" checked={editForm.depositPaid || false} onChange={(e) => setEditForm(prev => ({ ...prev, depositPaid: e.target.checked }))} className="w-4 h-4" /><input type="number" value={editForm.depositAmount || 0} onChange={(e) => setEditForm(prev => ({ ...prev, depositAmount: Number(e.target.value) }))} className="w-20 px-2 py-1.5 border border-slate-300 rounded text-sm" /></div></div>
                          <div><label className="text-xs text-slate-500">支付方式</label><select value={editForm.paymentMethod || ''} onChange={(e) => setEditForm(prev => ({ ...prev, paymentMethod: e.target.value as PaymentMethod }))} className="w-full mt-1 px-2 py-1.5 border border-slate-300 rounded text-sm"><option value="">选择</option><option value="微信">微信</option><option value="支付宝">支付宝</option><option value="现金">现金</option><option value="其他">其他</option></select></div>
                          <div><label className="text-xs text-slate-500">已核验身份</label><div className="mt-1"><input type="checkbox" checked={editForm.idVerified || false} onChange={(e) => setEditForm(prev => ({ ...prev, idVerified: e.target.checked }))} className="w-4 h-4" /></div></div>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                          <div><label className="text-xs text-slate-500">分配角色</label><select value={editForm.assignedRole || ''} onChange={(e) => setEditForm(prev => ({ ...prev, assignedRole: e.target.value ? e.target.value as RoleType : undefined }))} className="w-full mt-1 px-2 py-1.5 border border-slate-300 rounded text-sm"><option value="">未分配</option>{currentSession.roleSlots.map(slot => <option key={slot.roleType} value={slot.roleType}>{slot.roleType}</option>)}</select></div>
                          <div><label className="text-xs text-slate-500">预计到店</label><input type="time" value={editForm.arrivalTime || ''} onChange={(e) => setEditForm(prev => ({ ...prev, arrivalTime: e.target.value }))} className="w-full mt-1 px-2 py-1.5 border border-slate-300 rounded text-sm" /></div>
                          <div><label className="text-xs text-slate-500">身份备注</label><input type="text" value={editForm.idNotes || ''} onChange={(e) => setEditForm(prev => ({ ...prev, idNotes: e.target.value }))} className="w-full mt-1 px-2 py-1.5 border border-slate-300 rounded text-sm" placeholder="如：身份证已核验" /></div>
                        </div>
                        <div><label className="text-xs text-slate-500">备注</label><input type="text" value={editForm.notes || ''} onChange={(e) => setEditForm(prev => ({ ...prev, notes: e.target.value }))} className="w-full mt-1 px-2 py-1.5 border border-slate-300 rounded text-sm" /></div>
                        <div className="flex justify-end gap-2">
                          <button onClick={cancelEdit} className="px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100 rounded">取消</button>
                          <button onClick={saveEdit} className="px-3 py-1.5 text-sm bg-primary-600 text-white rounded hover:bg-primary-700">保存</button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                          <span className="text-primary-700 font-semibold text-sm">{reg.playerName.charAt(0)}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 flex-wrap">
                            <h4 className="font-medium text-slate-900">{reg.playerName}</h4>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[reg.status]}`}>{reg.status}</span>
                            {reg.assignedRole ? (
                              <span className={`px-2 py-0.5 rounded text-xs font-medium border ${roleColors[reg.assignedRole as keyof typeof roleColors]}`}>{reg.assignedRole}</span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-xs font-medium bg-yellow-50 text-yellow-700 border border-yellow-200">待分配角色</span>
                            )}
                            {reg.fromWaitlistId && <span className="px-2 py-0.5 rounded text-xs font-medium bg-primary-50 text-primary-700 border border-primary-200">候补转报名</span>}
                          </div>
                          <div className="mt-2 flex items-center gap-4 text-sm text-slate-600 flex-wrap">
                            <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-slate-400" />{reg.phone}</span>
                            {reg.wechatId && <span className="text-slate-500">微信: {reg.wechatId}</span>}
                            {reg.arrivalTime && <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-slate-400" />{reg.arrivalTime} 到店</span>}
                          </div>
                          <div className="mt-2 flex items-center gap-4">
                            <button onClick={() => toggleDeposit(reg)} className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors ${reg.depositPaid ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                              {reg.depositPaid ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}定金{reg.depositPaid ? ` ¥${reg.depositAmount}` : ' 未付'}{reg.paymentMethod && ` · ${reg.paymentMethod}`}
                            </button>
                            <button onClick={() => toggleIdVerified(reg)} className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors ${reg.idVerified ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
                              {reg.idVerified ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}身份核验
                            </button>
                            {reg.notes && <span className="text-xs text-slate-500 bg-slate-50 px-2 py-1 rounded"><MessageSquare className="w-3 h-3 inline mr-1" />{reg.notes}</span>}
                          </div>
                          {reg.idNotes && <p className="mt-1 text-xs text-blue-600">身份证备注：{reg.idNotes}</p>}
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {(reg.status === '待确认' || reg.status === '已付定金' || reg.status === '候补') && (
                            <button onClick={() => confirmStatus(reg.id, '已确认')} className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors" title="确认报名"><Check className="w-4 h-4" /></button>
                          )}
                          {reg.status !== '已取消' && (
                            <button onClick={() => confirmStatus(reg.id, '已取消')} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="取消报名"><X className="w-4 h-4" /></button>
                          )}
                          <button onClick={() => startEdit(reg)} className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors" title="编辑"><Edit2 className="w-4 h-4" /></button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}

      {showNotifyPanel && currentSession && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary-600" />
                <h3 className="text-lg font-semibold text-slate-900">{notifyTab === 'draft' ? '通知草稿' : '发送记录'}</h3>
              </div>
              <button onClick={() => { setShowNotifyPanel(false); setShowPreview(false); }} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>

            <div className="flex border-b border-slate-200">
              <button onClick={() => setNotifyTab('timeline')} className={`px-6 py-2.5 text-sm font-medium ${notifyTab === 'timeline' ? 'text-primary-700 border-b-2 border-primary-500 bg-primary-50/50' : 'text-slate-500 hover:text-slate-700'}`}>
                <TrendingUp className="w-3.5 h-3.5 inline mr-1" />
                成局时间线
              </button>
              <button onClick={() => setNotifyTab('draft')} className={`px-6 py-2.5 text-sm font-medium ${notifyTab === 'draft' ? 'text-primary-700 border-b-2 border-primary-500 bg-primary-50/50' : 'text-slate-500 hover:text-slate-700'}`}>
                草稿
              </button>
              <button onClick={() => setNotifyTab('history')} className={`px-6 py-2.5 text-sm font-medium ${notifyTab === 'history' ? 'text-primary-700 border-b-2 border-primary-500 bg-primary-50/50' : 'text-slate-500 hover:text-slate-700'}`}>
                历史记录 {notifyHistory.length > 0 && <span className="ml-1 px-1.5 py-0.5 rounded-full text-xs bg-primary-100 text-primary-700">{notifyHistory.length}</span>}
              </button>
            </div>

            {notifyTab === 'draft' && (
              <div className="flex border-b border-slate-200">
                {(['成局通知', '补位邀请', '定金提醒'] as NotifyType[]).map(type => {
                  const draft = notifyDrafts.find(d => d.type === type);
                  return (
                    <button
                      key={type}
                      onClick={() => { setSelectedNotifyType(type); setShowPreview(false); }}
                      className={`flex-1 px-4 py-3 text-sm font-medium transition-colors relative ${
                        selectedNotifyType === type
                          ? 'text-primary-700 bg-primary-50'
                          : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {type}
                      {draft && draft.targets.length > 0 && (
                        <span className={`ml-2 px-1.5 py-0.5 rounded-full text-xs ${
                          selectedNotifyType === type ? 'bg-primary-200 text-primary-800' : 'bg-slate-200 text-slate-600'
                        }`}>
                          {draft.targets.length}人
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-6">
              {notifyTab === 'draft' && currentDraft && (
                <>
                  <div className="mb-4 p-3 bg-slate-50 rounded-lg">
                    <p className="text-sm text-slate-600">
                      将发送给 <span className="font-semibold text-slate-900">{currentDraft.targets.length}</span> 位玩家
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {currentDraft.targets.map(t => (
                        <span key={t.id} className="px-2 py-0.5 bg-white border border-slate-200 text-xs text-slate-600 rounded">
                          {t.playerName}
                        </span>
                      ))}
                      {currentDraft.targets.length === 0 && (
                        <span className="text-xs text-slate-400">暂无符合的玩家</span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">通知标题</label>
                      <div className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900">
                        {currentDraft.title}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">通知内容</label>
                      <div className="px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 whitespace-pre-line leading-relaxed">
                        {currentDraft.body}
                      </div>
                    </div>
                  </div>

                  {showPreview && currentDraft.targets.length > 0 && (
                    <div className="mt-6 space-y-3">
                      <h4 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                        <Eye className="w-4 h-4" />
                        发送预览
                      </h4>
                      {currentDraft.targets.map(target => (
                        <div key={target.id} className="p-4 bg-white border border-slate-200 rounded-xl">
                          <div className="flex items-center gap-3 mb-3">
                            <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                              <span className="text-primary-700 font-semibold text-xs">{target.playerName.charAt(0)}</span>
                            </div>
                            <div>
                              <p className="font-medium text-slate-900 text-sm">{target.playerName}</p>
                              <p className="text-xs text-slate-500">{target.phone}{target.wechatId ? ` · 微信: ${target.wechatId}` : ''}</p>
                            </div>
                          </div>
                          <div className="bg-primary-50 rounded-lg p-3">
                            <p className="text-sm font-medium text-primary-900">{currentDraft.title}</p>
                            <p className="text-xs text-primary-700 mt-1 whitespace-pre-line">{currentDraft.body}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {notifyTab === 'timeline' && (
                <div className="space-y-4">
                  {paymentFollowup && (paymentFollowup.unpaid > 0 || paymentFollowup.urgent) && (
                    <div className={`p-4 rounded-xl border ${paymentFollowup.urgent ? 'bg-red-50 border-red-200' : 'bg-orange-50 border-orange-200'}`}>
                      <h5 className={`text-sm font-semibold flex items-center gap-2 mb-2 ${paymentFollowup.urgent ? 'text-red-800' : 'text-orange-800'}`}>
                        <AlertCircle className="w-4 h-4" />
                        下一步操作提醒
                      </h5>
                      <div className="space-y-2 text-sm">
                        {paymentFollowup.urgent && (
                          <p className="text-red-700">
                            ⚠️ 退款截止时间：{paymentFollowup.refundDeadline}，还有
                            <span className="font-bold"> {paymentFollowup.unpaid} </span>
                            人未付定金，建议立即催款！
                          </p>
                        )}
                        {!paymentFollowup.urgent && paymentFollowup.unpaid > 0 && (
                          <p className="text-orange-700">
                            还有 <span className="font-bold">{paymentFollowup.unpaid}</span> 人未付定金
                            （¥{paymentFollowup.unpaidAmount.toLocaleString()}），
                            可在开场前统一发送定金提醒。
                          </p>
                        )}
                        {paymentFollowup.unpaidPlayers.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {paymentFollowup.unpaidPlayers.map(name => (
                              <span key={name} className="px-2 py-0.5 bg-white border border-slate-200 text-xs text-slate-600 rounded">
                                {name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {timelineEvents.length === 0 ? (
                    <div className="py-12 text-center">
                      <TrendingUp className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                      <p className="text-slate-500">暂无成局进度记录</p>
                    </div>
                  ) : (
                    <div className="relative">
                      <div className="absolute left-[18px] top-0 bottom-0 w-0.5 bg-slate-200"></div>
                      <div className="space-y-0">
                        {timelineEvents.map((event, idx) => {
                          const eventIcon = {
                            invite_sent: <Users className="w-3.5 h-3.5" />,
                            player_responded: event.title.includes('拒绝') ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />,
                            converted_to_reg: <ArrowRight className="w-3.5 h-3.5" />,
                            deposit_reminder: <DollarSign className="w-3.5 h-3.5" />,
                            deposit_paid: <CheckCircle className="w-3.5 h-3.5" />,
                            session_confirmed: <CheckCircle className="w-3.5 h-3.5 text-green-500" />,
                            session_full: <UserCheck className="w-3.5 h-3.5" />,
                          }[event.type];
                          const eventColor = {
                            invite_sent: 'bg-blue-100 text-blue-600 border-blue-300',
                            player_responded: event.title.includes('拒绝') ? 'bg-red-100 text-red-600 border-red-300' : 'bg-green-100 text-green-600 border-green-300',
                            converted_to_reg: 'bg-primary-100 text-primary-600 border-primary-300',
                            deposit_reminder: 'bg-yellow-100 text-yellow-600 border-yellow-300',
                            deposit_paid: 'bg-green-100 text-green-600 border-green-300',
                            session_confirmed: 'bg-green-100 text-green-600 border-green-300',
                            session_full: 'bg-purple-100 text-purple-600 border-purple-300',
                          }[event.type];
                          const isLast = idx === timelineEvents.length - 1;
                          return (
                            <div key={event.id} className={`relative flex gap-4 ${isLast ? '' : 'pb-5'}`}>
                              <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center flex-shrink-0 bg-white z-10 ${eventColor}`}>
                                {eventIcon}
                              </div>
                              <div className="flex-1 pt-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-sm font-medium text-slate-900">{event.title}</span>
                                  <span className="text-xs text-slate-400">{formatTime(event.time)}</span>
                                </div>
                                <p className="text-xs text-slate-500 mt-0.5">{event.description}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {notifyTab === 'history' && (
                filteredNotifyHistory.length === 0 ? (
                  <div className="py-12 text-center">
                    <History className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="text-slate-500 mb-3">当前筛选条件下暂无记录</p>
                    <button
                      onClick={() => { setHistoryFilterType('all'); setHistoryFilterResponse('all'); setHistoryFilterTime('all'); }}
                      className="inline-flex items-center gap-1 px-4 py-2 bg-primary-50 text-primary-700 text-sm rounded-lg hover:bg-primary-100 transition-colors font-medium"
                    >
                      查看全部记录
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="mb-4 space-y-3">
                      <div className="p-3 bg-slate-50 rounded-lg">
                        <p className="text-xs text-slate-500 mb-2">通知类型：</p>
                        <div className="flex flex-wrap gap-2">
                          {(['all', '成局通知', '补位邀请', '定金提醒'] as const).map(type => (
                            <button
                              key={type}
                              onClick={() => setHistoryFilterType(type)}
                              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                                historyFilterType === type
                                  ? 'bg-primary-600 text-white'
                                  : type === 'all'
                                    ? 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                                    : type === '成局通知'
                                      ? 'bg-green-50 text-green-700 border border-green-200 hover:bg-green-100'
                                      : type === '补位邀请'
                                        ? 'bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100'
                                        : 'bg-yellow-50 text-yellow-700 border border-yellow-200 hover:bg-yellow-100'
                              }`}
                            >
                              {type === 'all' ? '全部' : type}
                              <span className="ml-1 text-[10px] opacity-70">({historyStats.type[type] || 0})</span>
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="p-3 bg-slate-50 rounded-lg">
                        <p className="text-xs text-slate-500 mb-2">回复状态：</p>
                        <div className="flex flex-wrap gap-2">
                          {(['all', 'responded', 'unresponded', 'rejected'] as const).map(r => (
                            <button
                              key={r}
                              onClick={() => setHistoryFilterResponse(r)}
                              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                                historyFilterResponse === r
                                  ? 'bg-primary-600 text-white'
                                  : r === 'all'
                                    ? 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                                    : r === 'responded'
                                      ? 'bg-green-50 text-green-700 border border-green-200 hover:bg-green-100'
                                      : r === 'unresponded'
                                        ? 'bg-orange-50 text-orange-700 border border-orange-200 hover:bg-orange-100'
                                        : 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                              }`}
                            >
                              {r === 'all' ? '全部' : r === 'responded' ? '已确认' : r === 'unresponded' ? '未回应' : '已拒绝'}
                              <span className="ml-1 text-[10px] opacity-70">({historyStats.response[r] || 0})</span>
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="p-3 bg-slate-50 rounded-lg">
                        <p className="text-xs text-slate-500 mb-2">发送时间：</p>
                        <div className="flex flex-wrap gap-2">
                          {(['all', 'today', 'last3', 'last7'] as const).map(t => (
                            <button
                              key={t}
                              onClick={() => setHistoryFilterTime(t)}
                              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                                historyFilterTime === t
                                  ? 'bg-primary-600 text-white'
                                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              {t === 'all' ? '全部时间' : t === 'today' ? '今天' : t === 'last3' ? '近3天' : '近7天'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="space-y-4">
                    {filteredNotifyHistory.map(record => {
                      const confirmed = record.respondedIds.length;
                      const rejected = record.rejectedIds.length;
                      const unresponded = record.targetPlayerIds.length - confirmed - rejected;
                      return (
                        <div key={record.id} className="p-4 bg-white border border-slate-200 rounded-xl">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                                  record.type === '成局通知' ? 'bg-green-100 text-green-700' :
                                  record.type === '补位邀请' ? 'bg-blue-100 text-blue-700' :
                                  'bg-yellow-100 text-yellow-700'
                                }`}>{record.type}</span>
                                <span className="text-xs text-slate-500">{formatTime(record.sentAt)}</span>
                              </div>
                              <p className="text-sm font-medium text-slate-900 mt-1">{record.title}</p>
                            </div>
                            <div className="text-right flex-shrink-0">
                              <p className="text-xs text-slate-500">
                                <span className="font-medium text-green-600">{confirmed}</span>
                                <span className="text-slate-400"> / </span>
                                <span className="font-medium text-red-500">{rejected}</span>
                                <span className="text-slate-400"> / </span>
                                <span className="font-medium text-slate-700">{record.targetPlayerIds.length}</span>
                                <span className="ml-1">确认/拒绝/总计</span>
                              </p>
                              {unresponded > 0 && <p className="text-xs text-orange-500 mt-0.5">{unresponded}人未回应</p>}
                            </div>
                          </div>

                          <div className="mb-3 p-2.5 bg-slate-50 rounded-lg">
                            <p className="text-xs text-slate-600 whitespace-pre-line line-clamp-3">{record.body}</p>
                          </div>

                          <div>
                            <p className="text-xs text-slate-500 mb-2">玩家回复：</p>
                            <div className="flex flex-wrap gap-1.5">
                              {record.targetPlayerNames.map((name, idx) => {
                                const pid = record.targetPlayerIds[idx];
                                const isConfirmed = record.respondedIds.includes(pid);
                                const isRejected = record.rejectedIds.includes(pid);
                                return (
                                  <div key={pid} className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs border">
                                    {isConfirmed ? (
                                      <>
                                        <CheckCircle className="w-3 h-3 text-green-500" />
                                        <span className="text-green-700 bg-green-50">{name} 已确认</span>
                                      </>
                                    ) : isRejected ? (
                                      <>
                                        <XCircle className="w-3 h-3 text-red-500" />
                                        <span className="text-red-700 bg-red-50">{name} 已拒绝</span>
                                      </>
                                    ) : (
                                      <>
                                        <Clock className="w-3 h-3 text-orange-400" />
                                        <span className="text-orange-700 bg-orange-50">{name} 未回应</span>
                                        <button
                                          onClick={() => markNotifyResponded(record.id, pid, 'confirmed')}
                                          className="ml-1 px-1.5 py-0.5 text-[10px] bg-green-50 border border-green-200 text-green-700 rounded hover:bg-green-100"
                                          title="模拟确认"
                                        >
                                          确认
                                        </button>
                                        <button
                                          onClick={() => markNotifyResponded(record.id, pid, 'rejected')}
                                          className="ml-0.5 px-1.5 py-0.5 text-[10px] bg-red-50 border border-red-200 text-red-700 rounded hover:bg-red-100"
                                          title="模拟拒绝"
                                        >
                                          拒绝
                                        </button>
                                      </>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  </>
                )
              )}
            </div>

            {notifyTab === 'draft' && (
              <div className="p-4 border-t border-slate-200 flex items-center justify-between bg-slate-50">
                <button
                  onClick={() => setShowPreview(!showPreview)}
                  className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-white transition-colors text-sm font-medium"
                >
                  <Eye className="w-4 h-4" />
                  {showPreview ? '收起预览' : '预览发送'}
                </button>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => { setShowNotifyPanel(false); setShowPreview(false); }}
                    className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-white transition-colors text-sm font-medium"
                  >
                    取消
                  </button>
                  <button
                    onClick={handleSendNotify}
                    disabled={!currentDraft || currentDraft.targets.length === 0}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send className="w-4 h-4" />
                    确认发送 ({currentDraft?.targets.length || 0}人)
                  </button>
                </div>
              </div>
            )}

            {notifyTab === 'timeline' && (
              <div className="p-4 border-t border-slate-200 flex items-center justify-between bg-slate-50">
                <button
                  onClick={() => { setNotifyTab('draft'); }}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-white transition-colors text-sm font-medium"
                >
                  去发通知
                </button>
                <button
                  onClick={() => { setShowNotifyPanel(false); }}
                  className="ml-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
                >
                  关闭
                </button>
              </div>
            )}

            {notifyTab === 'history' && (
              <div className="p-4 border-t border-slate-200 flex items-center justify-end bg-slate-50">
                <button
                  onClick={() => { setNotifyTab('draft'); }}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-white transition-colors text-sm font-medium"
                >
                  返回草稿
                </button>
                <button
                  onClick={() => { setShowNotifyPanel(false); }}
                  className="ml-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
                >
                  关闭
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
