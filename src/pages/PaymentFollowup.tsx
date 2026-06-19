import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

import { Wallet, Clock, Calendar, MapPin, AlertTriangle, CheckCircle2, CircleDollarSign, Users, ArrowRight, Send } from 'lucide-react';

export default function PaymentFollowup() {
  const navigate = useNavigate();
  const { getPaymentFollowups, addNotifyRecord, getSessionById, getRegistrationsBySession } = useApp();

  const followups = useMemo(() => getPaymentFollowups(), [getPaymentFollowups]);
  const [filterUrgent, setFilterUrgent] = useState<'all' | 'urgent' | 'normal'>('all');

  const filteredFollowups = useMemo(() => {
    if (filterUrgent === 'all') return followups;
    if (filterUrgent === 'urgent') return followups.filter(f => f.urgent);
    return followups.filter(f => !f.urgent);
  }, [followups, filterUrgent]);

  const totals = useMemo(() => {
    return {
      totalPaid: followups.reduce((sum, f) => sum + f.paidAmount, 0),
      totalUnpaid: followups.reduce((sum, f) => sum + f.unpaidAmount, 0),
      totalUnpaidCount: followups.reduce((sum, f) => sum + f.unpaid, 0),
      urgentCount: followups.filter(f => f.urgent).length,
    };
  }, [followups]);

  const handleBatchRemind = () => {
    const urgentSessions = followups.filter(f => f.urgent && f.unpaid > 0);
    let count = 0;
    urgentSessions.forEach(f => {
      const session = getSessionById(f.session.id);
      const regs = getRegistrationsBySession(f.session.id);
      const unpaidRegs = regs.filter(r => !r.depositPaid && r.status !== '已取消' && r.status !== '候补');
      if (unpaidRegs.length > 0 && session) {
        addNotifyRecord({
          sessionId: session.id,
          type: '定金提醒',
          title: `💰 定金提醒：《${session.scriptName}》请尽快支付定金`,
          body: `您好！您报名的《${session.scriptName}》还需要支付定金来锁定名额。\n\n定金金额：¥${session.depositRule.amount}\n退款截止：开场前${session.depositRule.refundDeadlineHours}小时\n\n请尽快联系店家支付定金，超时名额将释放给候补玩家。`,
          targetPlayerIds: unpaidRegs.map(r => r.id),
          targetPlayerNames: unpaidRegs.map(r => r.playerName),
          respondedIds: [],
          rejectedIds: [],
        });
        count += unpaidRegs.length;
      }
    });
    alert(`已向 ${urgentSessions.length} 场 ${count} 位玩家发送定金催款提醒！`);
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">收款跟进</h2>
          <p className="text-slate-500 mt-1">按场次汇总定金支付情况，统一催款</p>
        </div>
        <div className="flex items-center gap-2">
          {totals.urgentCount > 0 && (
            <button
              onClick={handleBatchRemind}
              className="inline-flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors font-medium"
            >
              <Send className="w-4 h-4" />
              一键催款（紧急 {totals.urgentCount} 场）
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-slate-500">已收定金</p>
              <p className="text-2xl font-bold text-green-600">¥{totals.totalPaid.toLocaleString()}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center">
              <CircleDollarSign className="w-5 h-5 text-orange-600" />
            </div>
            <div>
              <p className="text-xs text-slate-500">待收定金</p>
              <p className="text-2xl font-bold text-orange-600">¥{totals.totalUnpaid.toLocaleString()}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
              <Users className="w-5 h-5 text-slate-600" />
            </div>
            <div>
              <p className="text-xs text-slate-500">待付款人数</p>
              <p className="text-2xl font-bold text-slate-700">{totals.totalUnpaidCount}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-xs text-slate-500">紧急场次</p>
              <p className="text-2xl font-bold text-red-600">{totals.urgentCount}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 mb-6">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            <Wallet className="w-5 h-5 text-primary-600" />
            场次收款列表
          </h3>
          <div className="flex items-center gap-2">
            {(['all', 'urgent', 'normal'] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilterUrgent(f)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  filterUrgent === f
                    ? 'bg-primary-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {f === 'all' ? '全部' : f === 'urgent' ? '紧急' : '正常'}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredFollowups.length === 0 ? (
            <div className="py-16 text-center">
              <Wallet className="w-12 h-12 text-slate-200 mx-auto mb-2" />
              <p className="text-slate-400">暂无相关场次</p>
            </div>
          ) : (
            filteredFollowups.map(f => (
              <div key={f.session.id} className="p-5 hover:bg-slate-50 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-start gap-3">
                    {f.urgent && (
                      <div className="mt-1 px-2 py-0.5 bg-red-100 text-red-700 text-xs font-medium rounded-full flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />紧急
                      </div>
                    )}
                    <div>
                      <h4 className="font-semibold text-slate-900 text-base">{f.session.scriptName}</h4>
                      <div className="mt-1 flex items-center gap-4 text-sm text-slate-500 flex-wrap">
                        <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{f.session.date} {f.session.startTime}</span>
                        <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{f.session.city} · {f.session.store}</span>
                        <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" />{f.paid + f.unpaid}/{f.session.totalPlayers}人</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <button
                      onClick={() => navigate(`/roster?session=${f.session.id}`)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-sm text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                    >
                      查看名单 <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-4">
                  <div className="p-3 bg-green-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                      <span className="text-xs text-green-700 font-medium">已付款</span>
                    </div>
                    <p className="text-lg font-bold text-green-700">{f.paid} 人</p>
                    <p className="text-xs text-green-600">¥{f.paidAmount.toLocaleString()}</p>
                  </div>

                  <div className={`p-3 rounded-lg ${f.urgent ? 'bg-red-50' : 'bg-orange-50'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <CircleDollarSign className={`w-4 h-4 ${f.urgent ? 'text-red-600' : 'text-orange-600'}`} />
                      <span className={`text-xs font-medium ${f.urgent ? 'text-red-700' : 'text-orange-700'}`}>待付款</span>
                    </div>
                    <p className={`text-lg font-bold ${f.urgent ? 'text-red-700' : 'text-orange-700'}`}>{f.unpaid} 人</p>
                    <p className={`text-xs ${f.urgent ? 'text-red-600' : 'text-orange-600'}`}>¥{f.unpaidAmount.toLocaleString()}</p>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <Clock className="w-4 h-4 text-slate-600" />
                      <span className="text-xs text-slate-600 font-medium">退款截止</span>
                    </div>
                    <p className={`text-sm font-bold ${f.urgent ? 'text-red-600' : 'text-slate-700'}`}>{f.refundDeadline}</p>
                    <p className="text-xs text-slate-500">开场前 {f.session.depositRule.refundDeadlineHours} 小时</p>
                  </div>

                  <div className="p-3 bg-primary-50 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <Wallet className="w-4 h-4 text-primary-600" />
                      <span className="text-xs text-primary-700 font-medium">定金 / 人</span>
                    </div>
                    <p className="text-lg font-bold text-primary-700">¥{f.session.depositRule.amount}</p>
                    <p className="text-xs text-primary-600">应收 ¥{(f.session.depositRule.amount * f.session.totalPlayers).toLocaleString()}</p>
                  </div>
                </div>

                {f.unpaid > 0 && (
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <p className="text-xs text-slate-500 mb-2">未付款玩家：</p>
                    <div className="flex flex-wrap gap-2">
                      {f.unpaidPlayers.map(name => (
                        <span key={name} className="px-2.5 py-1 bg-orange-50 text-orange-700 text-xs font-medium border border-orange-200 rounded-full">
                          {name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
