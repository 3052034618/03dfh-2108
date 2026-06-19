import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { statusColors, roleColors } from '../data/mockData';
import { Calendar, MapPin, User, Clock, Plus, X, Users, ChevronRight, RotateCcw } from 'lucide-react';
import type { Session } from '../types';

export default function Dashboard() {
  const { sessions, getConfirmedCount, getSessionStatus, getRegistrationsBySession, getRoleFillingInfo, waitlist, resetToMockData } = useApp();
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [detailSessionId, setDetailSessionId] = useState<string | null>(null);

  const dates = useMemo(() => {
    const result = [];
    const today = new Date();
    for (let i = 0; i < 14; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      result.push(date.toISOString().split('T')[0]);
    }
    return result;
  }, []);

  const sessionsByDate = useMemo(() => {
    const grouped: Record<string, typeof sessions> = {};
    dates.forEach(date => {
      grouped[date] = sessions.filter(s => s.date === date).sort((a, b) => a.startTime.localeCompare(b.startTime));
    });
    return grouped;
  }, [sessions, dates]);

  const getRoleGapInfo = (session: Session) => {
    const registrations = getRegistrationsBySession(session.id);
    const confirmed = registrations.filter(r => r.status === '已确认' || r.status === '已付定金');
    const roleCounts: Record<string, number> = {};
    session.roleSlots.forEach(slot => { roleCounts[slot.roleType] = 0; });
    confirmed.forEach(reg => {
      if (reg.assignedRole) { roleCounts[reg.assignedRole] = (roleCounts[reg.assignedRole] || 0) + 1; }
      else if (reg.preferredRoles.length > 0) { const role = reg.preferredRoles[0]; roleCounts[role] = (roleCounts[role] || 0) + 1; }
    });
    const gaps: { role: string; need: number; has: number }[] = [];
    session.roleSlots.forEach(slot => { const has = roleCounts[slot.roleType] || 0; if (has < slot.count) { gaps.push({ role: slot.roleType, need: slot.count, has }); } });
    return gaps;
  };

  const formatDateLabel = (dateStr: string) => {
    const date = new Date(dateStr);
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return { month: date.getMonth() + 1, day: date.getDate(), weekday: weekdays[date.getDay()], isToday: dateStr === new Date().toISOString().split('T')[0] };
  };

  const totalSessions = sessions.length;
  const recruitingCount = sessions.filter(s => getSessionStatus(s.id) === '招募中' || getSessionStatus(s.id) === '差几人').length;
  const fullCount = sessions.filter(s => getSessionStatus(s.id) === '已满').length;
  const needFillCount = sessions.filter(s => getSessionStatus(s.id) === '待补位').length;

  const detailSession = detailSessionId ? sessions.find(s => s.id === detailSessionId) : null;
  const detailFilling = detailSessionId ? getRoleFillingInfo(detailSessionId) : [];
  const detailRegs = detailSessionId ? getRegistrationsBySession(detailSessionId) : [];
  const detailConfirmed = detailRegs.filter(r => r.status === '已确认' || r.status === '已付定金');
  const detailInvitedFromWaitlist = detailSessionId
    ? waitlist.filter(w => w.invitedSessions.includes(detailSessionId))
    : [];

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">场次看板</h2>
          <p className="text-slate-500 mt-1">查看未来两周的巡本场次排期，点击场次查看缺口详情</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={resetToMockData}
            className="inline-flex items-center gap-2 px-3 py-2 border border-slate-300 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors text-sm"
          >
            <RotateCcw className="w-4 h-4" />
            重置示例数据
          </button>
          <Link
            to="/sessions/new"
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
          >
            <Plus className="w-4 h-4" />
            创建场次
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl p-5 border border-slate-200">
          <p className="text-sm text-slate-500">总场次</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">{totalSessions}</p>
          <p className="text-xs text-slate-400 mt-1">未来两周</p>
        </div>
        <div className="bg-white rounded-xl p-5 border border-slate-200">
          <p className="text-sm text-slate-500">招募中</p>
          <p className="text-3xl font-bold text-blue-600 mt-1">{recruitingCount}</p>
          <p className="text-xs text-slate-400 mt-1">可继续报名</p>
        </div>
        <div className="bg-white rounded-xl p-5 border border-slate-200">
          <p className="text-sm text-slate-500">已成团</p>
          <p className="text-3xl font-bold text-green-600 mt-1">{fullCount}</p>
          <p className="text-xs text-slate-400 mt-1">人齐确认</p>
        </div>
        <div className="bg-white rounded-xl p-5 border border-slate-200">
          <p className="text-sm text-slate-500">待补位</p>
          <p className="text-3xl font-bold text-red-500 mt-1">{needFillCount}</p>
          <p className="text-xs text-slate-400 mt-1">需要快速找人</p>
        </div>
      </div>

      <div className="flex gap-6">
        <div className="flex-1 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="flex border-b border-slate-200">
            <div className="p-4 border-r border-slate-200 w-40 flex-shrink-0">
              <span className="text-sm font-medium text-slate-700">日期</span>
            </div>
            <div className="flex-1 overflow-x-auto scrollbar-thin">
              <div className="flex">
                {dates.map((date) => {
                  const info = formatDateLabel(date);
                  const hasSessions = sessionsByDate[date]?.length > 0;
                  return (
                    <button key={date} onClick={() => setSelectedDate(date)} className={`flex flex-col items-center px-4 py-3 min-w-[80px] border-r border-slate-100 transition-colors ${selectedDate === date ? 'bg-primary-50 text-primary-700' : 'hover:bg-slate-50'}`}>
                      <span className={`text-xs ${selectedDate === date ? 'text-primary-600' : 'text-slate-400'}`}>{info.month}月</span>
                      <span className={`text-lg font-bold ${selectedDate === date ? 'text-primary-700' : 'text-slate-900'}`}>{info.day}</span>
                      <span className={`text-xs ${info.isToday ? 'text-primary-600 font-medium' : 'text-slate-500'}`}>{info.isToday ? '今天' : info.weekday}</span>
                      {hasSessions && <div className="w-1.5 h-1.5 rounded-full bg-primary-500 mt-1"></div>}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex">
            <div className="p-4 border-r border-slate-200 w-40 flex-shrink-0 bg-slate-50">
              <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <Calendar className="w-4 h-4" />
                场次列表
              </div>
            </div>
            <div className="flex-1 overflow-x-auto scrollbar-thin">
              <div className="flex min-w-max">
                {dates.map((date) => (
                  <div key={date} className="w-[160px] border-r border-slate-100 min-h-[360px] p-2">
                    {sessionsByDate[date]?.map((session) => {
                      const status = getSessionStatus(session.id);
                      const confirmed = getConfirmedCount(session.id);
                      const gaps = getRoleGapInfo(session);
                      const isSelected = detailSessionId === session.id;
                      return (
                        <button
                          key={session.id}
                          onClick={() => setDetailSessionId(isSelected ? null : session.id)}
                          className={`block w-full text-left bg-white border rounded-lg p-3 mb-2 transition-all ${
                            isSelected ? 'border-primary-400 bg-primary-50 shadow-sm' : 'border-slate-200 hover:border-primary-300 hover:shadow-sm'
                          }`}
                        >
                          <div className="flex items-start justify-between mb-2">
                            <h4 className="font-semibold text-slate-900 text-sm line-clamp-1">{session.scriptName}</h4>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${statusColors[status]}`}>{status}</span>
                          </div>
                          <div className="space-y-1 text-xs text-slate-500">
                            <div className="flex items-center gap-1"><Clock className="w-3 h-3" />{session.startTime}</div>
                            <div className="flex items-center gap-1"><MapPin className="w-3 h-3" />{session.city}</div>
                            <div className="flex items-center gap-1"><User className="w-3 h-3" />{session.host}</div>
                          </div>
                          <div className="mt-3 pt-2 border-t border-slate-100">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-slate-500">报名进度</span>
                              <span className="font-medium text-slate-700">{confirmed}/{session.totalPlayers}人</span>
                            </div>
                            <div className="mt-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div className={`h-full rounded-full transition-all ${status === '已满' ? 'bg-green-500' : status === '待补位' ? 'bg-red-400' : 'bg-primary-500'}`} style={{ width: `${(confirmed / session.totalPlayers) * 100}%` }}></div>
                            </div>
                          </div>
                          {gaps.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {gaps.map((gap) => (
                                <span key={gap.role} className={`text-xs px-1.5 py-0.5 rounded border ${roleColors[gap.role as keyof typeof roleColors]}`}>缺{gap.need - gap.has}{gap.role}</span>
                              ))}
                            </div>
                          )}
                          {isSelected && (
                            <div className="mt-2 text-xs text-primary-600 font-medium flex items-center gap-1">
                              查看详情 <ChevronRight className="w-3 h-3" />
                            </div>
                          )}
                        </button>
                      );
                    })}
                    {sessionsByDate[date]?.length === 0 && <div className="text-center text-xs text-slate-400 py-8">无场次</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {detailSession && (
          <div className="w-[380px] flex-shrink-0 space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50">
                <h3 className="font-semibold text-slate-900">缺口详情</h3>
                <button onClick={() => setDetailSessionId(null)} className="p-1 hover:bg-slate-200 rounded transition-colors">
                  <X className="w-4 h-4 text-slate-500" />
                </button>
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="font-bold text-slate-900 text-lg">{detailSession.scriptName}</h4>
                    <p className="text-sm text-slate-500 mt-1">{detailSession.date} {detailSession.startTime} · {detailSession.city}</p>
                    <p className="text-xs text-slate-400">{detailSession.store} · DM: {detailSession.host}</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusColors[getSessionStatus(detailSession.id)]}`}>
                    {getSessionStatus(detailSession.id)}
                  </span>
                </div>

                <div className="flex items-center justify-between mb-4 p-3 bg-slate-50 rounded-lg">
                  <span className="text-sm text-slate-600">总进度</span>
                  <div className="flex items-center gap-3">
                    <div className="w-32 h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all ${getSessionStatus(detailSession.id) === '已满' ? 'bg-green-500' : 'bg-primary-500'}`}
                        style={{ width: `${(detailConfirmed.length / detailSession.totalPlayers) * 100}%` }}></div>
                    </div>
                    <span className="text-sm font-bold text-slate-900">{detailConfirmed.length}/{detailSession.totalPlayers}</span>
                  </div>
                </div>

                <h5 className="text-sm font-semibold text-slate-700 mb-3">角色占位情况</h5>
                <div className="space-y-3">
                  {detailFilling.map(rf => {
                    const isFilled = rf.has >= rf.need;
                    return (
                      <div key={rf.role} className={`p-3 rounded-lg border ${isFilled ? 'bg-green-50 border-green-200' : 'bg-white border-slate-200'}`}>
                        <div className="flex items-center justify-between mb-2">
                          <span className={`px-2 py-0.5 rounded text-xs font-medium border ${roleColors[rf.role as keyof typeof roleColors]}`}>{rf.role}</span>
                          <span className={`text-sm font-semibold ${isFilled ? 'text-green-600' : 'text-slate-700'}`}>
                            {rf.has}/{rf.need} {isFilled ? '✓' : `缺${rf.need - rf.has}人`}
                          </span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mb-2">
                          <div className={`h-full rounded-full transition-all ${isFilled ? 'bg-green-500' : 'bg-primary-500'}`}
                            style={{ width: `${(rf.has / rf.need) * 100}%` }}></div>
                        </div>
                        {rf.players.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {rf.players.map((p, i) => (
                              <span key={i} className="px-2 py-0.5 bg-white border border-slate-200 text-xs text-slate-600 rounded">
                                {p.name}
                              </span>
                            ))}
                            {Array.from({ length: Math.max(0, rf.need - rf.has) }).map((_, i) => (
                              <span key={`empty-${i}`} className="px-2 py-0.5 bg-slate-50 border border-dashed border-slate-300 text-xs text-slate-400 rounded">
                                空位
                              </span>
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {Array.from({ length: rf.need }).map((_, i) => (
                              <span key={i} className="px-2 py-0.5 bg-slate-50 border border-dashed border-slate-300 text-xs text-slate-400 rounded">空位</span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {detailInvitedFromWaitlist.length > 0 && (
              <div className="bg-white rounded-xl border border-slate-200 p-4">
                <h5 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary-500" />
                  候补拉人进展
                </h5>
                <p className="text-xs text-slate-500 mb-3">已从候补池邀请 {detailInvitedFromWaitlist.length} 人</p>
                <div className="space-y-2">
                  {detailInvitedFromWaitlist.map(player => (
                    <div key={player.id} className="flex items-center gap-3 p-2 bg-primary-50 rounded-lg">
                      <div className="w-7 h-7 rounded-full bg-primary-200 flex items-center justify-center flex-shrink-0">
                        <span className="text-primary-700 font-semibold text-xs">{player.playerName.charAt(0)}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900">{player.playerName}</p>
                        <div className="flex gap-1 mt-0.5">
                          {player.preferredRoles.map(role => (
                            <span key={role} className={`px-1 py-0.5 rounded text-xs border ${roleColors[role]}`}>{role}</span>
                          ))}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 bg-primary-100 text-primary-700 text-xs rounded-full">已邀请</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <Link
                to={`/roster?session=${detailSession.id}`}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
              >
                <Users className="w-4 h-4" />
                查看名单
              </Link>
              <Link
                to={`/waitlist`}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium"
              >
                从候补池拉人
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
