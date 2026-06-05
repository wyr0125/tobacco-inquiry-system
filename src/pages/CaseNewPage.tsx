import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { useCaseStore } from '@/stores/caseStore';
import { PRESET_CAUSES } from '@/types';

function CaseNewPage() {
  const navigate = useNavigate();
  const { createCase, loading, error } = useCaseStore();

  const [formData, setFormData] = useState({
    caseNumber: '',
    bureauName: '',
    caseName: '',
    cause: '',
    inquiryStartTime: '',
    inquiryEndTime: '',
    location: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.bureauName.trim()) {
      newErrors.bureauName = '请输入烟草专卖局名称';
    }
    if (!formData.caseName.trim()) {
      newErrors.caseName = '请输入案件名称';
    }
    if (!formData.cause) {
      newErrors.cause = '请选择案由';
    }
    if (!formData.inquiryStartTime) {
      newErrors.inquiryStartTime = '请选择询问开始时间';
    }
    if (!formData.inquiryEndTime) {
      newErrors.inquiryEndTime = '请选择询问结束时间';
    }
    if (formData.inquiryStartTime && formData.inquiryEndTime) {
      if (new Date(formData.inquiryEndTime) < new Date(formData.inquiryStartTime)) {
        newErrors.inquiryEndTime = '结束时间不能早于开始时间';
      }
    }
    if (!formData.location.trim()) {
      newErrors.location = '请输入询问地点';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;

    try {
      const newCase = await createCase(formData);
      navigate(`/record/${newCase.id}`);
    } catch (err) {
      console.error('创建案件失败:', err);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* 返回按钮 */}
      <button
        onClick={() => navigate('/')}
        className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        返回案件列表
      </button>

      {/* 标题 */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">新建案件</h1>
        <p className="text-sm text-gray-500 mt-1">填写案件基本信息</p>
      </div>

      {/* 错误提示 */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 mb-6">
          {error}
        </div>
      )}

      {/* 表单 */}
      <form onSubmit={handleSubmit} className="card space-y-6">
        {/* 基本信息 */}
        <div>
          <h2 className="section-title">基本信息</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="label">案件编号</label>
              <input
                type="text"
                name="caseNumber"
                value={formData.caseNumber}
                onChange={handleChange}
                placeholder="系统将自动生成"
                className="input-field"
              />
              <p className="text-xs text-gray-500 mt-1">留空将自动生成</p>
            </div>

            <div>
              <label className="label">
                烟草专卖局名称 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="bureauName"
                value={formData.bureauName}
                onChange={handleChange}
                placeholder="如：XX省XX市烟草专卖局"
                className={`input-field ${errors.bureauName ? 'border-red-500' : ''}`}
              />
              {errors.bureauName && (
                <p className="text-red-500 text-sm mt-1">{errors.bureauName}</p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="label">
                案件名称 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="caseName"
                value={formData.caseName}
                onChange={handleChange}
                placeholder="简要描述案件"
                className={`input-field ${errors.caseName ? 'border-red-500' : ''}`}
              />
              {errors.caseName && (
                <p className="text-red-500 text-sm mt-1">{errors.caseName}</p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="label">
                案由 <span className="text-red-500">*</span>
              </label>
              <select
                name="cause"
                value={formData.cause}
                onChange={handleChange}
                className={`input-field ${errors.cause ? 'border-red-500' : ''}`}
              >
                <option value="">请选择案由</option>
                {PRESET_CAUSES.map((cause) => (
                  <option key={cause} value={cause}>
                    {cause}
                  </option>
                ))}
              </select>
              {errors.cause && (
                <p className="text-red-500 text-sm mt-1">{errors.cause}</p>
              )}
            </div>
          </div>
        </div>

        {/* 询问信息 */}
        <div>
          <h2 className="section-title">询问信息</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="label">
                询问开始时间 <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                name="inquiryStartTime"
                value={formData.inquiryStartTime}
                onChange={handleChange}
                className={`input-field ${errors.inquiryStartTime ? 'border-red-500' : ''}`}
              />
              {errors.inquiryStartTime && (
                <p className="text-red-500 text-sm mt-1">{errors.inquiryStartTime}</p>
              )}
            </div>

            <div>
              <label className="label">
                询问结束时间 <span className="text-red-500">*</span>
              </label>
              <input
                type="datetime-local"
                name="inquiryEndTime"
                value={formData.inquiryEndTime}
                onChange={handleChange}
                className={`input-field ${errors.inquiryEndTime ? 'border-red-500' : ''}`}
              />
              {errors.inquiryEndTime && (
                <p className="text-red-500 text-sm mt-1">{errors.inquiryEndTime}</p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="label">
                询问地点 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="如：XX市烟草专卖局询问室"
                className={`input-field ${errors.location ? 'border-red-500' : ''}`}
              />
              {errors.location && (
                <p className="text-red-500 text-sm mt-1">{errors.location}</p>
              )}
            </div>
          </div>
        </div>

        {/* 提交按钮 */}
        <div className="flex items-center justify-end space-x-4 pt-4 border-t border-gray-200">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="btn-secondary"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={loading}
            className="btn-primary flex items-center space-x-2"
          >
            <Save className="w-4 h-4" />
            <span>{loading ? '保存中...' : '保存并继续'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

export default CaseNewPage;
