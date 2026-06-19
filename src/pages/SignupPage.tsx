import { useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { roleColors } from '../data/mockData';
import type { RoleType } from '../types';
import { Calendar, Clock, MapPin, User, Users, CreditCard, Shield, Check, ArrowLeft, AlertCircle } from 'lucide-react';

const roleTypes: RoleType[] = ['菠萝头', '情感位', '反串位', '硬核位', '恐怖位', '机制位'];

export default function SignupPage() {
  const { token } = useParams<{ token: string }>();
  const { sessions, addRegistration, getConfirmedCount } = useApp();

  const session = useMemo(() => {
    return sessions.find(s => s.shareToken === token);
  }, [sessions, token]);

  const confirmedCount = session ? getConfirmedCount(session.id) : 0;
  const isFull = session ? confirmedCount >= session.totalPlayers : false;

  const [formData, setFormData] = useState({
    playerName: '',
    phone: '',
    wechatId: '',
    preferredRoles: [] as RoleType[],
  });

  const [submitted, setSubmitted] = useState(false);

  const handleRoleToggle = (role: RoleType) => {
    setFormData(prev => ({
      ...prev,
      preferredRoles: prev.preferredRoles.includes(role)
        ? prev.preferredRoles.filter(r => r !== role)
        : [...prev.preferredRoles, role],
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    if (formData.preferredRoles.length === 0) {
      alert('请至少选择一个可接受的角色类型');
      return;
    }

    addRegistration({
      sessionId: session.id,
      playerName: formData.playerName,
      phone: formData.phone,
      wechatId: formData.wechatId || undefined,
      preferredRoles: formData.preferredRoles,
      depositPaid: false,
      idVerified: false,
    });

    setSubmitted(true);
  };

  if (!session) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">场次不存在</h2>
          <p className="text-slate-500 mb-6">该报名链接无效或场次已被取消</p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            返回首页
          </Link>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 to-accent-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-green-500" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">报名成功！</h2>
          <p className="text-slate-500 mb-4">
            你已成功报名《{session.scriptName}》，店家会尽快与你联系确认
          </p>
          
          <div className="bg-slate-50 rounded-xl p-4 text-left mb-6">
            <h4 className="font-medium text-slate-900 mb-2">场次信息</h4>
            <div className="space-y-1.5 text-sm text-slate-600">
              <p><span className="text-slate-400">剧本：</span>{session.scriptName}</p>
              <p><span className="text-slate-400">时间：</span>{session.date} {session.startTime}</p>
              <p><span className="text-slate-400">门店：</span>{session.city} · {session.store}</p>
              <p><span className="text-slate-400">主持人：</span>{session.host}</p>
            </div>
          </div>

          <div className="bg-yellow-50 rounded-xl p-4 text-left mb-6 border border-yellow-100">
            <h4 className="font-medium text-yellow-800 mb-1 flex items-center gap-1">
              <CreditCard className="w-4 h-4" />
              定金说明
            </h4>
            <p className="text-sm text-yellow-700">
              定金 ¥{session.depositRule.amount}，请添加店家微信支付
            </p>
            {session.depositRule.description && (
              <p className="text-xs text-yellow-600 mt-1">{session.depositRule.description}</p>
            )}
          </div>

          <p className="text-sm text-slate-400">
            报名姓名：{formData.playerName}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-accent-50">
      <div className="max-w-lg mx-auto px-4 py-8">
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-primary-600 to-accent-600 p-6 text-white">
            <div className="flex items-center gap-2 text-white/80 text-sm mb-2">
              <span className="px-2 py-0.5 bg-white/20 rounded-full">
                {isFull ? '已满员' : `${confirmedCount}/${session.totalPlayers}人`}
              </span>
              <span>{session.city}</span>
            </div>
            <h1 className="text-2xl font-bold">{session.scriptName}</h1>
            {session.notes && (
              <p className="text-white/80 text-sm mt-1">{session.notes}</p>
            )}
          </div>

          <div className="p-6">
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="flex items-start gap-2">
                <Calendar className="w-5 h-5 text-primary-500 mt-0.5" />
                <div>
                  <p className="text-xs text-slate-500">开本日期</p>
                  <p className="text-sm font-medium text-slate-900">{session.date}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="w-5 h-5 text-primary-500 mt-0.5" />
                <div>
                  <p className="text-xs text-slate-500">开始时间</p>
                  <p className="text-sm font-medium text-slate-900">
                    {session.startTime}
                    {session.endTime && ` - ${session.endTime}`}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-5 h-5 text-primary-500 mt-0.5" />
                <div>
                  <p className="text-xs text-slate-500">门店地址</p>
                  <p className="text-sm font-medium text-slate-900">{session.store}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <User className="w-5 h-5 text-primary-500 mt-0.5" />
                <div>
                  <p className="text-xs text-slate-500">主持人</p>
                  <p className="text-sm font-medium text-slate-900">{session.host}</p>
                </div>
              </div>
            </div>

            <div className="mb-6">
              <h3 className="text-sm font-medium text-slate-900 mb-3 flex items-center gap-2">
                <Users className="w-4 h-4 text-primary-500" />
                角色配置
              </h3>
              <div className="flex flex-wrap gap-2">
                {session.roleSlots.map((slot, index) => (
                  <span
                    key={index}
                    className={`px-3 py-1.5 rounded-full text-sm font-medium border ${roleColors[slot.roleType]}`}
                  >
                    {slot.roleType} × {slot.count}
                    {slot.description && <span className="opacity-70"> · {slot.description}</span>}
                  </span>
                ))}
              </div>
            </div>

            <div className="mb-6">
              <h3 className="text-sm font-medium text-slate-900 mb-2 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-primary-500" />
                定金规则
              </h3>
              <div className="bg-yellow-50 border border-yellow-100 rounded-xl p-4">
                <div className="flex items-center justify-between">
                  <span className="text-slate-700">定金金额</span>
                  <span className="text-lg font-bold text-yellow-700">¥{session.depositRule.amount}</span>
                </div>
                <div className="flex items-center justify-between mt-2 text-sm">
                  <span className="text-slate-500">退款截止</span>
                  <span className="text-slate-600">开场前 {session.depositRule.refundDeadlineHours} 小时</span>
                </div>
                {session.depositRule.description && (
                  <p className="text-xs text-yellow-600 mt-2 pt-2 border-t border-yellow-100">
                    {session.depositRule.description}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {isFull ? (
          <div className="mt-6 bg-white rounded-2xl shadow-lg p-6 text-center">
            <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Users className="w-6 h-6 text-orange-500" />
            </div>
            <h3 className="font-semibold text-slate-900 mb-1">本场已满员</h3>
            <p className="text-sm text-slate-500">可联系店家加入候补，有位置会第一时间通知</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 bg-white rounded-2xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">填写报名信息</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  姓名 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.playerName}
                  onChange={(e) => setFormData(prev => ({ ...prev, playerName: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                  placeholder="请输入你的姓名"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  手机号 <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                  placeholder="请输入手机号码"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  微信号
                </label>
                <input
                  type="text"
                  value={formData.wechatId}
                  onChange={(e) => setFormData(prev => ({ ...prev, wechatId: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                  placeholder="方便店家加你微信联系"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  可接受角色 <span className="text-red-500">*</span>
                  <span className="text-xs text-slate-400 font-normal ml-2">（可多选）</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {roleTypes.map(role => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => handleRoleToggle(role)}
                      className={`px-4 py-2 rounded-full text-sm font-medium border transition-all ${
                        formData.preferredRoles.includes(role)
                          ? roleColors[role] + ' ring-2 ring-offset-1 ring-primary-400'
                          : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {role}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 p-4 bg-blue-50 rounded-xl flex items-start gap-3">
              <Shield className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-blue-700">
                你的个人信息仅用于本次报名联系，店家会严格保密
              </p>
            </div>

            <button
              type="submit"
              className="w-full mt-6 py-3 bg-gradient-to-r from-primary-600 to-accent-600 text-white rounded-xl font-medium hover:opacity-90 transition-opacity"
            >
              提交报名
            </button>

            <p className="text-center text-xs text-slate-400 mt-3">
              提交后请等待店家确认，支付定金后锁定名额
            </p>
          </form>
        )}

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="text-sm text-slate-400 hover:text-slate-600 transition-colors"
          >
            返回工作台
          </Link>
        </div>
      </div>
    </div>
  );
}
