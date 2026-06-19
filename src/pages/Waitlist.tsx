import { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { roleColors } from '../data/mockData';
import type { RoleType, WaitlistPlayer } from '../types';
import { Search, Filter, UserPlus, Send, MapPin, Calendar, Star, X, ChevronDown } from 'lucide-react';

const roleTypes: RoleType[] = ['菠萝头', '情感位', '反串位', '硬核位', '恐怖位', '机制位'];

export default function Waitlist() {
  const { waitlist, sessions, inviteWaitlistPlayer, addWaitlistPlayer, getSessionStatus } = useApp();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoles, setSelectedRoles] = useState<RoleType[]>([]);
  const [selectedCity, setSelectedCity] = useState('');
  const [crossCityOnly, setCrossCityOnly] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<WaitlistPlayer | null>(null);

  const cities = useMemo(() => {
    const citySet = new Set(waitlist.map(p => p.city));
    return Array.from(citySet);
  }, [waitlist]);

  const filteredPlayers = useMemo(() => {
    return waitlist.filter(player => {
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

  const recruitableSessions = useMemo(() => {
    return sessions.filter(s => {
      const status = getSessionStatus(s.id);
      return status === '招募中' || status === '差几人' || status === '待补位';
    }).sort((a, b) => a.date.localeCompare(b.date));
  }, [sessions, getSessionStatus]);

  const toggleRole = (role: RoleType) => {
    setSelectedRoles(prev =>
      prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role]
    );
  };

  const handleInvite = (player: WaitlistPlayer) => {
    setSelectedPlayer(player);
    setShowInviteModal(true);
  };

  const sendInvite = (sessionId: string) => {
    if (selectedPlayer) {
      inviteWaitlistPlayer(selectedPlayer.id, sessionId);
      setShowInviteModal(false);
      setSelectedPlayer(null);
      alert('邀请已发送！');
    }
  };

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
      playerName: '',
      phone: '',
      wechatId: '',
      city: '',
      availableDates: [],
      preferredRoles: [],
      willingCrossCity: false,
      targetScripts: '',
      notes: '',
    });
  };

  const addDate = (date: string) => {
    if (date && !newPlayer.availableDates.includes(date)) {
      setNewPlayer(prev => ({
        ...prev,
        availableDates: [...prev.availableDates, date].sort(),
      }));
    }
  };

  const removeDate = (date: string) => {
    setNewPlayer(prev => ({
      ...prev,
      availableDates: prev.availableDates.filter(d => d !== date),
    }));
  };

  const toggleNewRole = (role: RoleType) => {
    setNewPlayer(prev => ({
      ...prev,
      preferredRoles: prev.preferredRoles.includes(role)
        ? prev.preferredRoles.filter(r => r !== role)
        : [...prev.preferredRoles, role],
    }));
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">候补池</h2>
          <p className="text-slate-500 mt-1">管理候补玩家，缺人时按条件一键邀请</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
        >
          <UserPlus className="w-4 h-4" />
          添加候补玩家
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-6">
        <div className="flex items-center gap-4 flex-wrap">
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

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400" />
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm bg-white"
            >
              <option value="">全部城市</option>
              {cities.map(city => (
                <option key={city} value={city}>{city}</option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={crossCityOnly}
              onChange={(e) => setCrossCityOnly(e.target.checked)}
              className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
            />
            <span className="text-sm text-slate-600">可跨城</span>
          </label>
        </div>

        <div className="flex items-center gap-2 mt-3 flex-wrap">
          <span className="text-sm text-slate-500">角色筛选：</span>
          {roleTypes.map(role => (
            <button
              key={role}
              onClick={() => toggleRole(role)}
              className={`px-3 py-1 rounded-full text-xs font-medium border transition-all ${
                selectedRoles.includes(role)
                  ? roleColors[role] + ' ring-2 ring-offset-1 ring-primary-400'
                  : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {role}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <p className="text-sm text-slate-500">候补总人数</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{waitlist.length}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <p className="text-sm text-slate-500">筛选结果</p>
          <p className="text-2xl font-bold text-primary-600 mt-1">{filteredPlayers.length}</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <p className="text-sm text-slate-500">可跨城玩家</p>
          <p className="text-2xl font-bold text-green-600 mt-1">
            {waitlist.filter(p => p.willingCrossCity).length}
          </p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <p className="text-sm text-slate-500">待补位场次</p>
          <p className="text-2xl font-bold text-orange-500 mt-1">{recruitableSessions.length}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="font-semibold text-slate-900">候补玩家列表</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {filteredPlayers.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              没有符合条件的候补玩家
            </div>
          ) : (
            filteredPlayers.map(player => (
              <div key={player.id} className="p-4 hover:bg-slate-50 transition-colors">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
                    <span className="text-primary-700 font-semibold text-sm">
                      {player.playerName.charAt(0)}
                    </span>
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3">
                      <h4 className="font-medium text-slate-900">{player.playerName}</h4>
                      <span className="text-sm text-slate-500">{player.phone}</span>
                      {player.wechatId && (
                        <span className="text-xs text-slate-400">微信: {player.wechatId}</span>
                      )}
                      {player.willingCrossCity && (
                        <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full font-medium">
                          可跨城
                        </span>
                      )}
                    </div>
                    
                    <div className="mt-2 flex items-center gap-4 text-sm text-slate-600">
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {player.city}
                      </div>
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        可到 {player.availableDates.length} 天
                      </div>
                      <div className="flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-slate-400" />
                        想玩 {player.targetScripts?.length || 0} 个本
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {player.preferredRoles.map(role => (
                        <span
                          key={role}
                          className={`px-2 py-0.5 rounded text-xs font-medium border ${roleColors[role]}`}
                        >
                          {role}
                        </span>
                      ))}
                    </div>

                    {player.notes && (
                      <p className="mt-2 text-xs text-slate-500 bg-slate-50 px-2 py-1 rounded">
                        备注：{player.notes}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => handleInvite(player)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary-50 text-primary-700 rounded-lg hover:bg-primary-100 transition-colors text-sm font-medium flex-shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    邀请
                  </button>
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
              <button
                onClick={() => setShowAddModal(false)}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleAddPlayer} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    姓名 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newPlayer.playerName}
                    onChange={(e) => setNewPlayer(prev => ({ ...prev, playerName: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    电话 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="tel"
                    value={newPlayer.phone}
                    onChange={(e) => setNewPlayer(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm"
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">微信号</label>
                  <input
                    type="text"
                    value={newPlayer.wechatId}
                    onChange={(e) => setNewPlayer(prev => ({ ...prev, wechatId: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    所在城市 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newPlayer.city}
                    onChange={(e) => setNewPlayer(prev => ({ ...prev, city: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm"
                    placeholder="如：上海"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  可接受角色 <span className="text-red-500">*</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {roleTypes.map(role => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => toggleNewRole(role)}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${
                        newPlayer.preferredRoles.includes(role)
                          ? roleColors[role]
                          : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  可到时间
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="date"
                    onChange={(e) => addDate(e.target.value)}
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {newPlayer.availableDates.map(date => (
                    <span
                      key={date}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-primary-50 text-primary-700 text-xs rounded"
                    >
                      {date}
                      <button
                        type="button"
                        onClick={() => removeDate(date)}
                        className="hover:text-primary-900"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newPlayer.willingCrossCity}
                  onChange={(e) => setNewPlayer(prev => ({ ...prev, willingCrossCity: e.target.checked }))}
                  className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
                />
                <span className="text-sm text-slate-700">愿意跨城拼车</span>
              </label>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  想玩的剧本
                </label>
                <input
                  type="text"
                  value={newPlayer.targetScripts}
                  onChange={(e) => setNewPlayer(prev => ({ ...prev, targetScripts: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm"
                  placeholder="多个剧本用逗号分隔"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">备注</label>
                <textarea
                  value={newPlayer.notes}
                  onChange={(e) => setNewPlayer(prev => ({ ...prev, notes: e.target.value }))}
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors text-sm font-medium"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
                >
                  添加
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showInviteModal && selectedPlayer && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <h3 className="text-lg font-semibold text-slate-900">邀请玩家</h3>
              <button
                onClick={() => { setShowInviteModal(false); setSelectedPlayer(null); }}
                className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-sm text-slate-600 mb-4">
                邀请 <span className="font-medium text-slate-900">{selectedPlayer.playerName}</span> 加入哪个场次？
              </p>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {recruitableSessions.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-4">暂无招募中的场次</p>
                ) : (
                  recruitableSessions.map(session => {
                    const isInvited = selectedPlayer.invitedSessions.includes(session.id);
                    const status = getSessionStatus(session.id);
                    return (
                      <button
                        key={session.id}
                        onClick={() => !isInvited && sendInvite(session.id)}
                        disabled={isInvited}
                        className={`w-full p-3 rounded-lg border text-left transition-all ${
                          isInvited
                            ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
                            : 'bg-white border-slate-200 hover:border-primary-300 hover:bg-primary-50'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-slate-900">{session.scriptName}</span>
                          <span className="text-xs text-slate-500">
                            {session.date} {session.startTime}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          {session.city} · {session.store}
                        </div>
                        <div className="text-xs text-slate-400 mt-1">
                          状态：{status}
                          {isInvited && ' · 已邀请'}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
