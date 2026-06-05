import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Save, Edit, Download, FileText } from 'lucide-react';
import { useCaseStore } from '@/stores/caseStore';
import { PRESET_CAUSES, ETHNICITIES, ID_CARD_TYPES, PersonnelType } from '@/types';

function CaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    currentCase,
    loading,
    error,
    fetchCaseById,
    updateCase,
    saveInterviewee,
    savePersonnel,
    exportWord,
    clearCurrentCase,
  } = useCaseStore();

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  // 表单数据
  const [caseData, setCaseData] = useState({
    caseNumber: '',
    bureauName: '',
    caseName: '',
    cause: '',
    inquiryStartTime: '',
    inquiryEndTime: '',
    location: '',
    status: 'draft' as 'draft' | 'completed',
  });

  const [intervieweeData, setIntervieweeData] = useState({
    name: '',
    gender: '',
    ethnicity: '',
    age: '',
    idCardType: '',
    idCardNumber: '',
    address: '',
    businessAddress: '',
    phone: '',
  });

  const [personnelData, setPersonnelData] = useState({
    inquirer1: { name: '', certificateNumber: '', phone: '' },
    inquirer2: { name: '', certificateNumber: '', phone: '' },
    recorder: { name: '', certificateNumber: '', phone: '' },
    agent: { name: '', certificateNumber: '', phone: '' },
    bystander: { name: '', certificateNumber: '', phone: '' },
  });

  useEffect(() => {
    if (id) {
      fetchCaseById(id);
    }
    return () => clearCurrentCase();
  }, [id, fetchCaseById, clearCurrentCase]);

  useEffect(() => {
    if (currentCase) {
      setCaseData({
        caseNumber: currentCase.caseNumber || '',
        bureauName: currentCase.bureauName || '',
        caseName: currentCase.caseName || '',
        cause: currentCase.cause || '',
        inquiryStartTime: currentCase.inquiryStartTime || '',
        inquiryEndTime: currentCase.inquiryEndTime || '',
        location: currentCase.location || '',
        status: currentCase.status || 'draft',
      });

      if (currentCase.interviewee) {
        setIntervieweeData({
          name: currentCase.interviewee.name || '',
          gender: currentCase.interviewee.gender || '',
          ethnicity: currentCase.interviewee.ethnicity || '',
          age: currentCase.interviewee.age?.toString() || '',
          idCardType: currentCase.interviewee.idCardType || '',
          idCardNumber: currentCase.interviewee.idCardNumber || '',
          address: currentCase.interviewee.address || '',
          businessAddress: currentCase.interviewee.businessAddress || '',
          phone: currentCase.interviewee.phone || '',
        });
      }

      // 初始化人员数据
      const initPersonnel = (type: PersonnelType) => {
        const person = currentCase.personnel?.find((p) => p.type === type);
        return {
          name: person?.name || '',
          certificateNumber: person?.certificateNumber || '',
          phone: person?.phone || '',
        };
      };

      setPersonnelData({
        inquirer1: initPersonnel('inquirer1'),
        inquirer2: initPersonnel('inquirer2'),
        recorder: initPersonnel('recorder'),
        agent: initPersonnel('agent'),
        bystander: initPersonnel('bystander'),
      });
    }
  }, [currentCase]);

  const handleCaseChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setCaseData((prev) => ({ ...prev, [name]: value }));
  };

  const handleIntervieweeChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setIntervieweeData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePersonnelChange = (
    type: keyof typeof personnelData,
    field: string,
    value: string
  ) => {
    setPersonnelData((prev) => ({
      ...prev,
      [type]: { ...prev[type], [field]: value },
    }));
  };

  const handleSave = async () => {
    if (!id) return;
    setSaving(true);
    setSaveMessage('');

    try {
      // 保存案件基本信息
      await updateCase(id, caseData);

      // 保存被询问人信息
      await saveInterviewee(id, {
        name: intervieweeData.name,
        gender: intervieweeData.gender,
        ethnicity: intervieweeData.ethnicity,
        age: intervieweeData.age ? parseInt(intervieweeData.age) : undefined,
        idCardType: intervieweeData.idCardType,
        idCardNumber: intervieweeData.idCardNumber,
        address: intervieweeData.address,
        businessAddress: intervieweeData.businessAddress,
        phone: intervieweeData.phone,
      });

      // 保存人员信息
      const personnelTypes: PersonnelType[] = ['inquirer1', 'inquirer2', 'recorder', 'agent', 'bystander'];
      for (const type of personnelTypes) {
        const person = personnelData[type];
        if (person.name.trim()) {
          await savePersonnel(id, {
            type,
            name: person.name,
            certificateNumber: person.certificateNumber,
            phone: person.phone,
          });
        }
      }

      setSaveMessage('保存成功！');
      setIsEditing(false);
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (err) {
      console.error('保存失败:', err);
      setSaveMessage('保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    if (!id) return;
    try {
      await exportWord(id);
    } catch (err) {
      alert('导出失败');
    }
  };

  if (loading && !currentCase) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!currentCase) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">案件不存在</p>
        <button onClick={() => navigate('/')} className="btn-primary mt-4">
          返回列表
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* 顶部操作栏 */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => navigate('/')}
          className="flex items-center text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          返回案件列表
        </button>

        <div className="flex items-center space-x-3">
          {saveMessage && (
            <span className="text-green-600 text-sm">{saveMessage}</span>
          )}
          <button onClick={handleExport} className="btn-secondary flex items-center space-x-2">
            <Download className="w-4 h-4" />
            <span>导出Word</span>
          </button>
          <Link
            to={`/record/${id}`}
            className="btn-primary flex items-center space-x-2"
          >
            <FileText className="w-4 h-4" />
            <span>编辑笔录</span>
          </Link>
          {!isEditing ? (
            <button onClick={() => setIsEditing(true)} className="btn-secondary flex items-center space-x-2">
              <Edit className="w-4 h-4" />
              <span>编辑</span>
            </button>
          ) : (
            <>
              <button
                onClick={() => setIsEditing(false)}
                className="btn-secondary"
                disabled={saving}
              >
                取消
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="btn-primary flex items-center space-x-2"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? '保存中...' : '保存'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 mb-6">
          {error}
        </div>
      )}

      <div className="grid gap-6">
        {/* 案件基本信息 */}
        <div className="card">
          <h2 className="section-title">案件基本信息</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="label">案件编号</label>
              {isEditing ? (
                <input
                  type="text"
                  name="caseNumber"
                  value={caseData.caseNumber}
                  onChange={handleCaseChange}
                  className="input-field"
                />
              ) : (
                <p className="text-gray-900">{caseData.caseNumber || '自动生成'}</p>
              )}
            </div>

            <div>
              <label className="label">案件状态</label>
              {isEditing ? (
                <select
                  name="status"
                  value={caseData.status}
                  onChange={handleCaseChange}
                  className="input-field"
                >
                  <option value="draft">草稿</option>
                  <option value="completed">已完成</option>
                </select>
              ) : (
                <span
                  className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                    caseData.status === 'completed'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-yellow-100 text-yellow-700'
                  }`}
                >
                  {caseData.status === 'completed' ? '已完成' : '草稿'}
                </span>
              )}
            </div>

            <div>
              <label className="label">烟草专卖局名称</label>
              {isEditing ? (
                <input
                  type="text"
                  name="bureauName"
                  value={caseData.bureauName}
                  onChange={handleCaseChange}
                  className="input-field"
                />
              ) : (
                <p className="text-gray-900">{caseData.bureauName}</p>
              )}
            </div>

            <div>
              <label className="label">案件名称</label>
              {isEditing ? (
                <input
                  type="text"
                  name="caseName"
                  value={caseData.caseName}
                  onChange={handleCaseChange}
                  className="input-field"
                />
              ) : (
                <p className="text-gray-900">{caseData.caseName}</p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="label">案由</label>
              {isEditing ? (
                <select
                  name="cause"
                  value={caseData.cause}
                  onChange={handleCaseChange}
                  className="input-field"
                >
                  {PRESET_CAUSES.map((cause) => (
                    <option key={cause} value={cause}>
                      {cause}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-gray-900">{caseData.cause}</p>
              )}
            </div>

            <div>
              <label className="label">询问开始时间</label>
              {isEditing ? (
                <input
                  type="datetime-local"
                  name="inquiryStartTime"
                  value={caseData.inquiryStartTime}
                  onChange={handleCaseChange}
                  className="input-field"
                />
              ) : (
                <p className="text-gray-900">{caseData.inquiryStartTime}</p>
              )}
            </div>

            <div>
              <label className="label">询问结束时间</label>
              {isEditing ? (
                <input
                  type="datetime-local"
                  name="inquiryEndTime"
                  value={caseData.inquiryEndTime}
                  onChange={handleCaseChange}
                  className="input-field"
                />
              ) : (
                <p className="text-gray-900">{caseData.inquiryEndTime}</p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="label">询问地点</label>
              {isEditing ? (
                <input
                  type="text"
                  name="location"
                  value={caseData.location}
                  onChange={handleCaseChange}
                  className="input-field"
                />
              ) : (
                <p className="text-gray-900">{caseData.location}</p>
              )}
            </div>
          </div>
        </div>

        {/* 被询问人信息 */}
        <div className="card">
          <h2 className="section-title">被询问人信息</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="label">姓名</label>
              {isEditing ? (
                <input
                  type="text"
                  name="name"
                  value={intervieweeData.name}
                  onChange={handleIntervieweeChange}
                  className="input-field"
                />
              ) : (
                <p className="text-gray-900">{intervieweeData.name || '-'}</p>
              )}
            </div>

            <div>
              <label className="label">性别</label>
              {isEditing ? (
                <select
                  name="gender"
                  value={intervieweeData.gender}
                  onChange={handleIntervieweeChange}
                  className="input-field"
                >
                  <option value="">请选择</option>
                  <option value="男">男</option>
                  <option value="女">女</option>
                </select>
              ) : (
                <p className="text-gray-900">{intervieweeData.gender || '-'}</p>
              )}
            </div>

            <div>
              <label className="label">民族</label>
              {isEditing ? (
                <select
                  name="ethnicity"
                  value={intervieweeData.ethnicity}
                  onChange={handleIntervieweeChange}
                  className="input-field"
                >
                  <option value="">请选择</option>
                  {ETHNICITIES.map((e) => (
                    <option key={e} value={e}>
                      {e}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-gray-900">{intervieweeData.ethnicity || '-'}</p>
              )}
            </div>

            <div>
              <label className="label">年龄</label>
              {isEditing ? (
                <input
                  type="number"
                  name="age"
                  value={intervieweeData.age}
                  onChange={handleIntervieweeChange}
                  className="input-field"
                />
              ) : (
                <p className="text-gray-900">{intervieweeData.age || '-'}</p>
              )}
            </div>

            <div>
              <label className="label">证件类型</label>
              {isEditing ? (
                <select
                  name="idCardType"
                  value={intervieweeData.idCardType}
                  onChange={handleIntervieweeChange}
                  className="input-field"
                >
                  <option value="">请选择</option>
                  {ID_CARD_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="text-gray-900">{intervieweeData.idCardType || '-'}</p>
              )}
            </div>

            <div>
              <label className="label">证件号码</label>
              {isEditing ? (
                <input
                  type="text"
                  name="idCardNumber"
                  value={intervieweeData.idCardNumber}
                  onChange={handleIntervieweeChange}
                  className="input-field"
                />
              ) : (
                <p className="text-gray-900">{intervieweeData.idCardNumber || '-'}</p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="label">住址</label>
              {isEditing ? (
                <input
                  type="text"
                  name="address"
                  value={intervieweeData.address}
                  onChange={handleIntervieweeChange}
                  className="input-field"
                />
              ) : (
                <p className="text-gray-900">{intervieweeData.address || '-'}</p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="label">经营地址</label>
              {isEditing ? (
                <input
                  type="text"
                  name="businessAddress"
                  value={intervieweeData.businessAddress}
                  onChange={handleIntervieweeChange}
                  className="input-field"
                />
              ) : (
                <p className="text-gray-900">{intervieweeData.businessAddress || '-'}</p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="label">联系电话</label>
              {isEditing ? (
                <input
                  type="text"
                  name="phone"
                  value={intervieweeData.phone}
                  onChange={handleIntervieweeChange}
                  className="input-field"
                />
              ) : (
                <p className="text-gray-900">{intervieweeData.phone || '-'}</p>
              )}
            </div>
          </div>
        </div>

        {/* 询问人和记录人 */}
        <div className="card">
          <h2 className="section-title">询问人和记录人</h2>
          <div className="space-y-6">
            {(['inquirer1', 'inquirer2'] as const).map((type, idx) => (
              <div key={type} className="grid gap-4 md:grid-cols-3 border-b border-gray-100 pb-4 last:border-0">
                <div className="md:col-span-3">
                  <label className="label font-semibold">询问人 {idx + 1}</label>
                </div>
                <div>
                  <label className="label">姓名</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={personnelData[type].name}
                      onChange={(e) => handlePersonnelChange(type, 'name', e.target.value)}
                      className="input-field"
                    />
                  ) : (
                    <p className="text-gray-900">{personnelData[type].name || '-'}</p>
                  )}
                </div>
                <div>
                  <label className="label">执法证号</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={personnelData[type].certificateNumber}
                      onChange={(e) => handlePersonnelChange(type, 'certificateNumber', e.target.value)}
                      className="input-field"
                    />
                  ) : (
                    <p className="text-gray-900">{personnelData[type].certificateNumber || '-'}</p>
                  )}
                </div>
                <div>
                  <label className="label">联系电话</label>
                  {isEditing ? (
                    <input
                      type="text"
                      value={personnelData[type].phone}
                      onChange={(e) => handlePersonnelChange(type, 'phone', e.target.value)}
                      className="input-field"
                    />
                  ) : (
                    <p className="text-gray-900">{personnelData[type].phone || '-'}</p>
                  )}
                </div>
              </div>
            ))}

            <div className="grid gap-4 md:grid-cols-3 border-b border-gray-100 pb-4">
              <div className="md:col-span-3">
                <label className="label font-semibold">记录人</label>
              </div>
              <div>
                <label className="label">姓名</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={personnelData.recorder.name}
                    onChange={(e) => handlePersonnelChange('recorder', 'name', e.target.value)}
                    className="input-field"
                  />
                ) : (
                  <p className="text-gray-900">{personnelData.recorder.name || '-'}</p>
                )}
              </div>
              <div>
                <label className="label">执法证号</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={personnelData.recorder.certificateNumber}
                    onChange={(e) => handlePersonnelChange('recorder', 'certificateNumber', e.target.value)}
                    className="input-field"
                  />
                ) : (
                  <p className="text-gray-900">{personnelData.recorder.certificateNumber || '-'}</p>
                )}
              </div>
              <div>
                <label className="label">联系电话</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={personnelData.recorder.phone}
                    onChange={(e) => handlePersonnelChange('recorder', 'phone', e.target.value)}
                    className="input-field"
                  />
                ) : (
                  <p className="text-gray-900">{personnelData.recorder.phone || '-'}</p>
                )}
              </div>
            </div>

            {/* 委托代理人 */}
            <div className="grid gap-4 md:grid-cols-3 border-b border-gray-100 pb-4">
              <div className="md:col-span-3">
                <label className="label font-semibold">委托代理人（选填）</label>
              </div>
              <div>
                <label className="label">姓名</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={personnelData.agent.name}
                    onChange={(e) => handlePersonnelChange('agent', 'name', e.target.value)}
                    className="input-field"
                  />
                ) : (
                  <p className="text-gray-900">{personnelData.agent.name || '-'}</p>
                )}
              </div>
              <div>
                <label className="label">证件号码</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={personnelData.agent.certificateNumber}
                    onChange={(e) => handlePersonnelChange('agent', 'certificateNumber', e.target.value)}
                    className="input-field"
                  />
                ) : (
                  <p className="text-gray-900">{personnelData.agent.certificateNumber || '-'}</p>
                )}
              </div>
              <div>
                <label className="label">联系电话</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={personnelData.agent.phone}
                    onChange={(e) => handlePersonnelChange('agent', 'phone', e.target.value)}
                    className="input-field"
                  />
                ) : (
                  <p className="text-gray-900">{personnelData.agent.phone || '-'}</p>
                )}
              </div>
            </div>

            {/* 在场人 */}
            <div className="grid gap-4 md:grid-cols-3">
              <div className="md:col-span-3">
                <label className="label font-semibold">在场人（选填）</label>
              </div>
              <div>
                <label className="label">姓名</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={personnelData.bystander.name}
                    onChange={(e) => handlePersonnelChange('bystander', 'name', e.target.value)}
                    className="input-field"
                  />
                ) : (
                  <p className="text-gray-900">{personnelData.bystander.name || '-'}</p>
                )}
              </div>
              <div>
                <label className="label">身份证号</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={personnelData.bystander.certificateNumber}
                    onChange={(e) => handlePersonnelChange('bystander', 'certificateNumber', e.target.value)}
                    className="input-field"
                  />
                ) : (
                  <p className="text-gray-900">{personnelData.bystander.certificateNumber || '-'}</p>
                )}
              </div>
              <div>
                <label className="label">联系电话</label>
                {isEditing ? (
                  <input
                    type="text"
                    value={personnelData.bystander.phone}
                    onChange={(e) => handlePersonnelChange('bystander', 'phone', e.target.value)}
                    className="input-field"
                  />
                ) : (
                  <p className="text-gray-900">{personnelData.bystander.phone || '-'}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CaseDetailPage;
