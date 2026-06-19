import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { roleColors, statusColors } from '../data/mockData';
import type { PlayerRegistration, RegistrationStatus, PaymentMethod, RoleType } from '../types';
import { Check, X, Clock, MapPin, User, Phone, MessageSquare, Send, Edit2 } from 'lucide-react';

export default function Roster() {
  const [searchParams, setSearchParams] = useSearchParams();
  const sessionId = searchParams.get('session') || '';
  const { sessions, getRegistrationsBySession, getSessionById, getConfirmedCount, updateRegistration } = useApp();
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<PlayerRegistration>>({});
  const [showNotifyConfirm, setShowNotifyConfirm] = useState(false);
  const [filterStatus, setFilterStatus] = useState<RegistrationStatus | 'all'>('all');

  const currentSession = sessionId ? getSessionById(sessionId) : null;
  const registrations = sessionId ? getRegistrationsBySession(sessionId) : [];
  const confirmedCount = sessionId ? getConfirmedCount(sessionId) : 0;

  const sessionOptions = useMemo(() => {
    return sessions.sort((a, b) => a.date.localeCompare(b.date));
  }, [sessions]);

  const filteredRegistrations = useMemo(() => {
    if (filterStatus === 'all') return registrations;
    return registrations.filter(r => r.status === filterStatus);
  }, [registrations, filterStatus]);

  const handleSessionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (value) {
      searchParams.set('session', value);
    } else {
      searchParams.delete('session');
    }
    setSearchParams(searchParams);
  };

  const startEdit = (reg: PlayerRegistration) => {
    setEditingId(reg.id);
    setEditForm({
      depositPaid: reg.depositPaid,
      depositAmount: reg.depositAmount,
      paymentMethod: reg.paymentMethod,
      idVerified: reg.idVerified,
      idNotes: reg.idNotes,
      arrivalTime: reg.arrivalTime,
      assignedRole: reg.assignedRole,
      notes: reg.notes,
      status: reg.status,
    });
  };

  const saveEdit = () => {
    if (editingId) {
      updateRegistration(editingId, editForm);
      setEditingId(null);
      setEditForm({});
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({});
  };

  const confirmStatus = (regId: string, status: RegistrationStatus) => {
    updateRegistration(regId, { status });
  };

  const toggleDeposit = (reg: PlayerRegistration) => {
    if (reg.depositPaid) {
      updateRegistration(reg.id, { depositPaid: false, depositAmount: undefined, paymentMethod: undefined });
    } else {
      updateRegistration(reg.id, {
        depositPaid: true,
        depositAmount: currentSession?.depositRule.amount || 0,
        paymentMethod: '微信',
      });
    }
  };

  const toggleIdVerified = (reg: PlayerRegistration) => {
    updateRegistration(reg.id, { idVerified: !reg.idVerified });
  };

  const sendBatchNotification = () => {
    setShowNotifyConfirm(false);
    alert('成局通知已发送给所有已确认的玩家！');
  };

  const canNotify = currentSession && confirmedCount >= currentSession.totalPlayers;

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      '待确认': 0,
      '已付定金': 0,
      '已确认': 0,
      '已取消': 0,
    };
    registrations.forEach(r => {
      if (counts[r.status] !== undefined) {
        counts[r.status]++;
      }
    });
    return counts;
  }, [registrations]);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">名单确认</h2>
          <p className="text-slate-500 mt-1">逐个核对定金、身份证明和到店时间</p>
        </div>
        {canNotify && (
          <button
            onClick={() => setShowNotifyConfirm(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
          >
            <Send className="w-4 h-4" />
            发送成局通知
          </button>
        )}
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
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {currentSession.date} {currentSession.startTime}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" />
                    {currentSession.city} · {currentSession.store}
                  </span>
                  <span className="flex items-center gap-1">
                    <User className="w-4 h-4" />
                    {currentSession.host}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-slate-900">
                  {confirmedCount}<span className="text-lg text-slate-400">/{currentSession.totalPlayers}</span>
                </p>
                <p className="text-sm text-slate-500">已确认报名</p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-4 mt-4 pt-4 border-t border-slate-100">
              <div className="text-center p-3 bg-slate-50 rounded-lg">
                <p className="text-xl font-semibold text-slate-700">{statusCounts['待确认']}</p>
                <p className="text-xs text-slate-500">待确认</p>
              </div>
              <div className="text-center p-3 bg-yellow-50 rounded-lg">
                <p className="text-xl font-semibold text-yellow-700">{statusCounts['已付定金']}</p>
                <p className="text-xs text-yellow-600">已付定金</p>
              </div>
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <p className="text-xl font-semibold text-green-700">{statusCounts['已确认']}</p>
                <p className="text-xs text-green-600">已确认</p>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <p className="text-xl font-semibold text-gray-500">{statusCounts['已取消']}</p>
                <p className="text-xs text-gray-400">已取消</p>
              </div>
            </div>

            {canNotify && (
              <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center justify-between">
                <span className="text-sm text-green-700">
                  🎉 人已齐，可以发送成局通知啦！
                </span>
                <button
                  onClick={() => setShowNotifyConfirm(true)}
                  className="px-4 py-1.5 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors font-medium"
                >
                  一键发送通知
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <span className="text-sm text-slate-500">筛选：</span>
            {(['all', '待确认', '已付定金', '已确认', '已取消'] as const).map(status => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-all ${
                  filterStatus === status
                    ? 'bg-primary-600 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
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
                  <div
                    key={reg.id}
                    className={`p-4 hover:bg-slate-50 transition-colors ${
                      reg.status === '已取消' ? 'opacity-60' : ''
                    }`}
                  >
                    {editingId === reg.id ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-4 gap-3">
                          <div>
                            <label className="text-xs text-slate-500">状态</label>
                            <select
                              value={editForm.status || ''}
                              onChange={(e) => setEditForm(prev => ({ ...prev, status: e.target.value as RegistrationStatus }))}
                              className="w-full mt-1 px-2 py-1.5 border border-slate-300 rounded text-sm"
                            >
                              <option value="待确认">待确认</option>
                              <option value="已付定金">已付定金</option>
                              <option value="已确认">已确认</option>
                              <option value="已取消">已取消</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-xs text-slate-500">定金</label>
                            <div className="flex items-center gap-2 mt-1">
                              <input
                                type="checkbox"
                                checked={editForm.depositPaid || false}
                                onChange={(e) => setEditForm(prev => ({ ...prev, depositPaid: e.target.checked }))}
                                className="w-4 h-4"
                              />
                              <input
                                type="number"
                                value={editForm.depositAmount || 0}
                                onChange={(e) => setEditForm(prev => ({ ...prev, depositAmount: Number(e.target.value) }))}
                                className="w-20 px-2 py-1.5 border border-slate-300 rounded text-sm"
                                placeholder="金额"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="text-xs text-slate-500">支付方式</label>
                            <select
                              value={editForm.paymentMethod || ''}
                              onChange={(e) => setEditForm(prev => ({ ...prev, paymentMethod: e.target.value as PaymentMethod }))}
                              className="w-full mt-1 px-2 py-1.5 border border-slate-300 rounded text-sm"
                            >
                              <option value="">选择</option>
                              <option value="微信">微信</option>
                              <option value="支付宝">支付宝</option>
                              <option value="现金">现金</option>
                              <option value="其他">其他</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-xs text-slate-500">已核验身份</label>
                            <div className="mt-1">
                              <input
                                type="checkbox"
                                checked={editForm.idVerified || false}
                                onChange={(e) => setEditForm(prev => ({ ...prev, idVerified: e.target.checked }))}
                                className="w-4 h-4"
                              />
                            </div>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                          <div>
                            <label className="text-xs text-slate-500">分配角色</label>
                            <select
                              value={editForm.assignedRole || ''}
                              onChange={(e) => setEditForm(prev => ({ ...prev, assignedRole: e.target.value ? e.target.value as RoleType : undefined }))}
                              className="w-full mt-1 px-2 py-1.5 border border-slate-300 rounded text-sm"
                            >
                              <option value="">未分配</option>
                              {currentSession.roleSlots.map(slot => (
                                <option key={slot.roleType} value={slot.roleType}>{slot.roleType}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="text-xs text-slate-500">预计到店</label>
                            <input
                              type="time"
                              value={editForm.arrivalTime || ''}
                              onChange={(e) => setEditForm(prev => ({ ...prev, arrivalTime: e.target.value }))}
                              className="w-full mt-1 px-2 py-1.5 border border-slate-300 rounded text-sm"
                            />
                          </div>
                          <div>
                            <label className="text-xs text-slate-500">身份备注</label>
                            <input
                              type="text"
                              value={editForm.idNotes || ''}
                              onChange={(e) => setEditForm(prev => ({ ...prev, idNotes: e.target.value }))}
                              className="w-full mt-1 px-2 py-1.5 border border-slate-300 rounded text-sm"
                              placeholder="如：身份证已核验"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="text-xs text-slate-500">备注</label>
                          <input
                            type="text"
                            value={editForm.notes || ''}
                            onChange={(e) => setEditForm(prev => ({ ...prev, notes: e.target.value }))}
                            className="w-full mt-1 px-2 py-1.5 border border-slate-300 rounded text-sm"
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={cancelEdit}
                            className="px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-100 rounded"
                          >
                            取消
                          </button>
                          <button
                            onClick={saveEdit}
                            className="px-3 py-1.5 text-sm bg-primary-600 text-white rounded hover:bg-primary-700"
                          >
                            保存
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                          <span className="text-primary-700 font-semibold text-sm">
                            {reg.playerName.charAt(0)}
                          </span>
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 flex-wrap">
                            <h4 className="font-medium text-slate-900">{reg.playerName}</h4>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[reg.status]}`}>
                              {reg.status}
                            </span>
                            {reg.assignedRole && (
                              <span className={`px-2 py-0.5 rounded text-xs font-medium border ${roleColors[reg.assignedRole as keyof typeof roleColors]}`}>
                                {reg.assignedRole}
                              </span>
                            )}
                          </div>

                          <div className="mt-2 flex items-center gap-4 text-sm text-slate-600 flex-wrap">
                            <span className="flex items-center gap-1">
                              <Phone className="w-3.5 h-3.5 text-slate-400" />
                              {reg.phone}
                            </span>
                            {reg.wechatId && (
                              <span className="text-slate-500">微信: {reg.wechatId}</span>
                            )}
                            {reg.arrivalTime && (
                              <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-slate-400" />
                                {reg.arrivalTime} 到店
                              </span>
                            )}
                          </div>

                          <div className="mt-2 flex items-center gap-4">
                            <button
                              onClick={() => toggleDeposit(reg)}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors ${
                                reg.depositPaid
                                  ? 'bg-green-100 text-green-700'
                                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                              }`}
                            >
                              {reg.depositPaid ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                              定金{reg.depositPaid ? ` ¥${reg.depositAmount}` : ' 未付'}
                              {reg.paymentMethod && ` · ${reg.paymentMethod}`}
                            </button>

                            <button
                              onClick={() => toggleIdVerified(reg)}
                              className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors ${
                                reg.idVerified
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                              }`}
                            >
                              {reg.idVerified ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                              身份核验
                            </button>

                            {reg.notes && (
                              <span className="text-xs text-slate-500 bg-slate-50 px-2 py-1 rounded">
                                <MessageSquare className="w-3 h-3 inline mr-1" />
                                {reg.notes}
                              </span>
                            )}
                          </div>

                          {reg.idNotes && (
                            <p className="mt-1 text-xs text-blue-600">身份证备注：{reg.idNotes}</p>
                          )}
                        </div>

                        <div className="flex items-center gap-1 flex-shrink-0">
                          {reg.status === '待确认' && (
                            <button
                              onClick={() => confirmStatus(reg.id, '已确认')}
                              className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                              title="确认报名"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          )}
                          {reg.status === '已付定金' && (
                            <button
                              onClick={() => confirmStatus(reg.id, '已确认')}
                              className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                              title="确认到店"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          )}
                          {reg.status !== '已取消' && (
                            <button
                              onClick={() => confirmStatus(reg.id, '已取消')}
                              className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                              title="取消报名"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            onClick={() => startEdit(reg)}
                            className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors"
                            title="编辑"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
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

      {showNotifyConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-slate-900 mb-2">发送成局通知</h3>
              <p className="text-sm text-slate-600 mb-4">
                将发送通知给 <span className="font-medium">{confirmedCount}</span> 位已确认的玩家，
                通知内容包括：剧本信息、开本时间、门店地址等。
              </p>
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
                <p className="text-sm text-green-700">
                  🎉 {currentSession?.scriptName} · {currentSession?.date} {currentSession?.startTime}
                </p>
                <p className="text-xs text-green-600 mt-1">
                  {currentSession?.city} · {currentSession?.store}
                </p>
              </div>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowNotifyConfirm(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium"
                >
                  取消
                </button>
                <button
                  onClick={sendBatchNotification}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                >
                  确认发送
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
