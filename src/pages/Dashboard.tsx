import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { statusColors, roleColors } from '../data/mockData';
import { Calendar, MapPin, User, Clock, Plus, Share2 } from 'lucide-react';
import type { Session } from '../types';

export default function Dashboard() {
  const { sessions, getConfirmedCount, getSessionStatus, getRegistrationsBySession } = useApp();
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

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
    session.roleSlots.forEach(slot => {
      roleCounts[slot.roleType] = 0;
    });
    
    confirmed.forEach(reg => {
      if (reg.assignedRole) {
        roleCounts[reg.assignedRole] = (roleCounts[reg.assignedRole] || 0) + 1;
      } else if (reg.preferredRoles.length > 0) {
        const role = reg.preferredRoles[0];
        roleCounts[role] = (roleCounts[role] || 0) + 1;
      }
    });

    const gaps: { role: string; need: number; has: number }[] = [];
    session.roleSlots.forEach(slot => {
      const has = roleCounts[slot.roleType] || 0;
      if (has < slot.count) {
        gaps.push({ role: slot.roleType, need: slot.count, has });
      }
    });

    return gaps;
  };

  const formatDateLabel = (dateStr: string) => {
    const date = new Date(dateStr);
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return {
      month: date.getMonth() + 1,
      day: date.getDate(),
      weekday: weekdays[date.getDay()],
      isToday: dateStr === new Date().toISOString().split('T')[0],
    };
  };

  const totalSessions = sessions.length;
  const recruitingCount = sessions.filter(s => getSessionStatus(s.id) === '招募中' || getSessionStatus(s.id) === '差几人').length;
  const fullCount = sessions.filter(s => getSessionStatus(s.id) === '已满').length;
  const needFillCount = sessions.filter(s => getSessionStatus(s.id) === '待补位').length;

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">场次看板</h2>
          <p className="text-slate-500 mt-1">查看未来两周的巡本场次排期</p>
        </div>
        <Link
          to="/sessions/new"
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
        >
          <Plus className="w-4 h-4" />
          创建场次
        </Link>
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

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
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
                  <button
                    key={date}
                    onClick={() => setSelectedDate(date)}
                    className={`flex flex-col items-center px-4 py-3 min-w-[80px] border-r border-slate-100 transition-colors ${
                      selectedDate === date
                        ? 'bg-primary-50 text-primary-700'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <span className={`text-xs ${selectedDate === date ? 'text-primary-600' : 'text-slate-400'}`}>
                      {info.month}月
                    </span>
                    <span className={`text-lg font-bold ${selectedDate === date ? 'text-primary-700' : 'text-slate-900'}`}>
                      {info.day}
                    </span>
                    <span className={`text-xs ${info.isToday ? 'text-primary-600 font-medium' : 'text-slate-500'}`}>
                      {info.isToday ? '今天' : info.weekday}
                    </span>
                    {hasSessions && (
                      <div className="w-1.5 h-1.5 rounded-full bg-primary-500 mt-1"></div>
                    )}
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
                <div key={date} className="w-[160px] border-r border-slate-100 min-h-[400px] p-2">
                  {sessionsByDate[date]?.map((session) => {
                    const status = getSessionStatus(session.id);
                    const confirmed = getConfirmedCount(session.id);
                    const gaps = getRoleGapInfo(session);
                    
                    return (
                      <Link
                        key={session.id}
                        to={`/sessions/${session.id}`}
                        className="block bg-white border border-slate-200 rounded-lg p-3 mb-2 hover:border-primary-300 hover:shadow-sm transition-all"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <h4 className="font-semibold text-slate-900 text-sm line-clamp-1">{session.scriptName}</h4>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${statusColors[status]}`}>
                            {status}
                          </span>
                        </div>
                        
                        <div className="space-y-1 text-xs text-slate-500">
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {session.startTime}
                          </div>
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {session.city}
                          </div>
                          <div className="flex items-center gap-1">
                            <User className="w-3 h-3" />
                            {session.host}
                          </div>
                        </div>

                        <div className="mt-3 pt-2 border-t border-slate-100">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-500">报名进度</span>
                            <span className="font-medium text-slate-700">
                              {confirmed}/{session.totalPlayers}人
                            </span>
                          </div>
                          <div className="mt-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all ${
                                status === '已满' ? 'bg-green-500' : 
                                status === '待补位' ? 'bg-red-400' : 'bg-primary-500'
                              }`}
                              style={{ width: `${(confirmed / session.totalPlayers) * 100}%` }}
                            ></div>
                          </div>
                        </div>

                        {gaps.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {gaps.map((gap) => (
                              <span
                                key={gap.role}
                                className={`text-xs px-1.5 py-0.5 rounded border ${roleColors[gap.role as keyof typeof roleColors]}`}
                              >
                                缺{gap.need - gap.has}{gap.role}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="mt-2 flex items-center gap-2">
                          <Link
                            to={`/roster?session=${session.id}`}
                            className="flex-1 text-xs text-center py-1 bg-slate-100 text-slate-600 rounded hover:bg-slate-200 transition-colors"
                            onClick={(e) => e.stopPropagation()}
                          >
                            名单
                          </Link>
                          <button
                            className="p-1 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded transition-colors"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              const url = `${window.location.origin}/signup/${session.shareToken}`;
                              navigator.clipboard.writeText(url);
                            }}
                            title="复制报名链接"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </Link>
                    );
                  })}
                  
                  {sessionsByDate[date]?.length === 0 && (
                    <div className="text-center text-xs text-slate-400 py-8">
                      无场次
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">角色类型说明</h3>
        <div className="grid grid-cols-3 gap-4">
          {Object.entries(roleColors).map(([role, colorClass]) => (
            <div key={role} className="flex items-center gap-3">
              <span className={`px-3 py-1 rounded-full text-sm font-medium border ${colorClass}`}>
                {role}
              </span>
              <span className="text-sm text-slate-500">
                {role === '菠萝头' ? '不哭担当，铁石心肠'
                : role === '情感位' ? '情感丰富，容易共情'
                : role === '反串位' ? '可扮演异性角色'
                : role === '硬核位' ? '推理担当，逻辑清晰'
                : role === '恐怖位' ? '胆子大，氛围担当'
                : '擅长游戏机制'}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
