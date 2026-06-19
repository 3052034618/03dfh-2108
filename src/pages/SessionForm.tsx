import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import type { RoleType, RoleSlot, DepositRule } from '../types';
import { roleColors } from '../data/mockData';
import { ArrowLeft, Plus, Trash2, Save, Share2 } from 'lucide-react';

const roleTypes: RoleType[] = ['菠萝头', '情感位', '反串位', '硬核位', '恐怖位', '机制位'];

export default function SessionForm() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { addSession, updateSession, getSessionById } = useApp();
  const isEdit = !!id;

  const [formData, setFormData] = useState({
    scriptName: '',
    city: '',
    store: '',
    host: '',
    date: '',
    startTime: '19:00',
    endTime: '23:00',
    totalPlayers: 6,
    roleSlots: [] as RoleSlot[],
    depositRule: {
      amount: 100,
      refundDeadlineHours: 24,
      description: '',
    } as DepositRule,
    notes: '',
  });

  const [shareLink, setShareLink] = useState('');

  useEffect(() => {
    if (isEdit && id) {
      const session = getSessionById(id);
      if (session) {
        setFormData({
          scriptName: session.scriptName,
          city: session.city,
          store: session.store,
          host: session.host,
          date: session.date,
          startTime: session.startTime,
          endTime: session.endTime || '',
          totalPlayers: session.totalPlayers,
          roleSlots: [...session.roleSlots],
          depositRule: { ...session.depositRule },
          notes: session.notes || '',
        });
        setShareLink(`${window.location.origin}/signup/${session.shareToken}`);
      }
    }
  }, [isEdit, id, getSessionById]);

  const handleInputChange = (field: string, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleDepositChange = (field: keyof DepositRule, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      depositRule: { ...prev.depositRule, [field]: value },
    }));
  };

  const addRoleSlot = () => {
    if (formData.roleSlots.length >= 6) return;
    const nextRole = roleTypes.find(r => !formData.roleSlots.some(s => s.roleType === r)) || roleTypes[0];
    setFormData(prev => ({
      ...prev,
      roleSlots: [...prev.roleSlots, { roleType: nextRole, count: 1 }],
    }));
  };

  const updateRoleSlot = (index: number, field: keyof RoleSlot, value: string | number) => {
    setFormData(prev => {
      const newSlots = [...prev.roleSlots];
      newSlots[index] = { ...newSlots[index], [field]: value };
      return { ...prev, roleSlots: newSlots };
    });
  };

  const removeRoleSlot = (index: number) => {
    setFormData(prev => ({
      ...prev,
      roleSlots: prev.roleSlots.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.roleSlots.length === 0) {
      alert('请至少添加一个角色位');
      return;
    }

    const totalRoleCount = formData.roleSlots.reduce((sum, slot) => sum + slot.count, 0);
    if (totalRoleCount !== formData.totalPlayers) {
      alert(`角色位总数(${totalRoleCount})必须等于开本人数(${formData.totalPlayers})`);
      return;
    }

    if (isEdit && id) {
      updateSession(id, formData);
    } else {
      addSession(formData);
    }
    navigate('/');
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(shareLink);
    alert('报名链接已复制到剪贴板');
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4 mb-6">
        <Link
          to="/"
          className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-slate-600" />
        </Link>
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            {isEdit ? '编辑场次' : '创建巡本场次'}
          </h2>
          <p className="text-slate-500">
            {isEdit ? '修改场次信息' : '填写场次信息，生成可分享的报名页'}
          </p>
        </div>
      </div>

      {isEdit && shareLink && (
        <div className="mb-6 bg-primary-50 border border-primary-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-sm text-primary-700 font-medium">报名分享链接</p>
            <p className="text-sm text-primary-600 mt-1">{shareLink}</p>
          </div>
          <button
            onClick={copyShareLink}
            className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors text-sm font-medium"
          >
            <Share2 className="w-4 h-4" />
            复制链接
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">基本信息</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                剧本名称 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.scriptName}
                onChange={(e) => handleInputChange('scriptName', e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                placeholder="如：雾都夜行"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                城市 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => handleInputChange('city', e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                placeholder="如：上海"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                门店名称 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.store}
                onChange={(e) => handleInputChange('store', e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                placeholder="如：迷境剧本杀·静安店"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                主持人 (DM) <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.host}
                onChange={(e) => handleInputChange('host', e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                placeholder="如：DM-小夜"
                required
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">场次时间</h3>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                开本日期 <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => handleInputChange('date', e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                开始时间 <span className="text-red-500">*</span>
              </label>
              <input
                type="time"
                value={formData.startTime}
                onChange={(e) => handleInputChange('startTime', e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                预计结束
              </label>
              <input
                type="time"
                value={formData.endTime}
                onChange={(e) => handleInputChange('endTime', e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-900">角色限制</h3>
            <div className="flex items-center gap-4">
              <div className="text-sm text-slate-600">
                开本人数：
                <input
                  type="number"
                  min="3"
                  max="15"
                  value={formData.totalPlayers}
                  onChange={(e) => handleInputChange('totalPlayers', parseInt(e.target.value) || 6)}
                  className="w-16 px-2 py-1 ml-2 border border-slate-300 rounded focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-center"
                />
                人
              </div>
              <button
                type="button"
                onClick={addRoleSlot}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-sm text-primary-600 bg-primary-50 rounded-lg hover:bg-primary-100 transition-colors font-medium"
              >
                <Plus className="w-4 h-4" />
                添加角色位
              </button>
            </div>
          </div>

          {formData.roleSlots.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              还没有添加角色位，点击上方按钮添加
            </div>
          ) : (
            <div className="space-y-3">
              {formData.roleSlots.map((slot, index) => (
                <div
                  key={index}
                  className="flex items-center gap-4 p-3 bg-slate-50 rounded-lg"
                >
                  <select
                    value={slot.roleType}
                    onChange={(e) => updateRoleSlot(index, 'roleType', e.target.value as RoleType)}
                    className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-white"
                  >
                    {roleTypes.map(role => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-600">数量：</span>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={slot.count}
                      onChange={(e) => updateRoleSlot(index, 'count', parseInt(e.target.value) || 1)}
                      className="w-16 px-2 py-1.5 border border-slate-300 rounded focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-center"
                    />
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-medium border ${roleColors[slot.roleType]}`}>
                    {slot.roleType}
                  </span>
                  <div className="flex-1" />
                  <button
                    type="button"
                    onClick={() => removeRoleSlot(index)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <p className="mt-3 text-sm text-slate-500">
            角色位总数：{formData.roleSlots.reduce((sum, slot) => sum + slot.count, 0)} / {formData.totalPlayers}
            {formData.roleSlots.reduce((sum, slot) => sum + slot.count, 0) !== formData.totalPlayers && (
              <span className="text-red-500 ml-2"> (角色位总数需等于开本人数)</span>
            )}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">定金规则</h3>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                定金金额 (元) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                min="0"
                value={formData.depositRule.amount}
                onChange={(e) => handleDepositChange('amount', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                退款截止时间 (开场前小时数)
              </label>
              <input
                type="number"
                min="0"
                value={formData.depositRule.refundDeadlineHours}
                onChange={(e) => handleDepositChange('refundDeadlineHours', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
              />
              <p className="text-xs text-slate-500 mt-1">开场前多少小时可退定金</p>
            </div>
          </div>
          <div className="mt-4">
            <label className="block text-sm font-medium text-slate-700 mb-1">
              补充说明
            </label>
            <input
              type="text"
              value={formData.depositRule.description || ''}
              onChange={(e) => handleDepositChange('description', e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
              placeholder="如：城限本，定金不退等特殊说明"
            />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-900 mb-4">其他备注</h3>
          <textarea
            value={formData.notes}
            onChange={(e) => handleInputChange('notes', e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none"
            placeholder="内部备注信息，不会显示在报名页"
          />
        </div>

        <div className="flex justify-end gap-3 pb-6">
          <Link
            to="/"
            className="px-6 py-2.5 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium"
          >
            取消
          </Link>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
          >
            <Save className="w-4 h-4" />
            {isEdit ? '保存修改' : '创建场次'}
          </button>
        </div>
      </form>
    </div>
  );
}
