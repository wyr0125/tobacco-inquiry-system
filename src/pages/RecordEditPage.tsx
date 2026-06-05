import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, Plus, Trash2, FileText, Printer, Lightbulb } from 'lucide-react';
import { useCaseStore } from '@/stores/caseStore';
import { DEFAULT_PROCEDURE_NOTICE, DEFAULT_CONFIRM_TEXT, QaItem } from '@/types';
import { v4 as uuidv4 } from 'uuid';

function RecordEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    currentCase,
    inquiryTemplates,
    loading,
    error,
    fetchCaseById,
    fetchInquiryTemplates,
    saveRecordContent,
    clearCurrentCase,
  } = useCaseStore();

  const [procedureNotice, setProcedureNotice] = useState(DEFAULT_PROCEDURE_NOTICE);
  const [qaItems, setQaItems] = useState<QaItem[]>([]);
  const [remarks, setRemarks] = useState('');
  const [confirmText, setConfirmText] = useState(DEFAULT_CONFIRM_TEXT);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);

  useEffect(() => {
    if (id) {
      fetchCaseById(id);
      fetchInquiryTemplates();
    }
    return () => clearCurrentCase();
  }, [id, fetchCaseById, fetchInquiryTemplates, clearCurrentCase]);

  useEffect(() => {
    if (currentCase?.recordContent) {
      setProcedureNotice(currentCase.recordContent.procedureNotice || DEFAULT_PROCEDURE_NOTICE);
      setQaItems(currentCase.recordContent.qaItems || []);
      setRemarks(currentCase.recordContent.remarks || '');
      setConfirmText(currentCase.recordContent.confirmText || DEFAULT_CONFIRM_TEXT);
    }
  }, [currentCase]);

  useEffect(() => {
    if (currentCase?.cause && inquiryTemplates.length > 0) {
      const template = inquiryTemplates.find((t) => t.cause === currentCase.cause);
      if (template) {
        setSelectedTemplate(template);
      }
    }
  }, [currentCase?.cause, inquiryTemplates]);

  const handleAddQA = () => {
    setQaItems([
      ...qaItems,
      { id: uuidv4(), question: '', answer: '' }
    ]);
  };

  const handleRemoveQA = (qaId: string) => {
    setQaItems(qaItems.filter((item) => item.id !== qaId));
  };

  const handleQAChange = (qaId: string, field: 'question' | 'answer', value: string) => {
    setQaItems(
      qaItems.map((item) =>
        item.id === qaId ? { ...item, [field]: value } : item
      )
    );
  };

  const handleSave = async () => {
    if (!id) return;
    setSaving(true);
    setSaveMessage('');

    try {
      await saveRecordContent(id, {
        procedureNotice,
        qaItems,
        remarks,
        confirmText,
      });
      setSaveMessage('保存成功！');
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (err) {
      console.error('保存失败:', err);
      setSaveMessage('保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleInsertOutline = (element: string, points: string[]) => {
    const questionText = points.map(p => `是否${p}？`).join('；');
    const newQA: QaItem = {
      id: uuidv4(),
      question: `（${element}）${questionText}`,
      answer: '',
    };
    setQaItems([...qaItems, newQA]);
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
    <div className="max-w-5xl mx-auto">
      {/* 顶部操作栏 */}
      <div className="flex items-center justify-between mb-6 no-print">
        <button
          onClick={() => navigate(`/cases/${id}`)}
          className="flex items-center text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          返回案件详情
        </button>

        <div className="flex items-center space-x-3">
          {saveMessage && (
            <span className="text-green-600 text-sm">{saveMessage}</span>
          )}
          <button onClick={handlePrint} className="btn-secondary flex items-center space-x-2">
            <Printer className="w-4 h-4" />
            <span>打印</span>
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="btn-primary flex items-center space-x-2"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? '保存中...' : '保存'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700 mb-6 no-print">
          {error}
        </div>
      )}

      {/* 案件信息头部 */}
      <div className="card mb-6 no-print">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center">
              <FileText className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">{currentCase.caseName}</h1>
              <p className="text-sm text-gray-500">{currentCase.bureauName}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">案由：{currentCase.cause}</p>
            <p className="text-sm text-gray-500">地点：{currentCase.location}</p>
          </div>
        </div>
      </div>

      {/* 询问要点提示 */}
      {selectedTemplate && (
        <div className="card mb-6 border-l-4 border-primary-500 no-print">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-2">
                <Lightbulb className="w-5 h-5 text-primary-600" />
                <h3 className="font-semibold text-gray-900">智能询问要点</h3>
              </div>
              <div className="grid gap-4 md:grid-cols-2 text-sm">
                <div>
                  <p className="font-medium text-gray-700">认定依据：</p>
                  <p className="text-gray-600">{selectedTemplate.legalBasis}</p>
                </div>
                <div>
                  <p className="font-medium text-gray-700">处罚依据：</p>
                  <p className="text-gray-600">{selectedTemplate.penaltyBasis}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="font-medium text-gray-700">法律责任：</p>
                  <p className="text-gray-600">{selectedTemplate.legalResponsibility}</p>
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowTemplateModal(true)}
              className="ml-4 px-4 py-2 bg-primary-50 text-primary-700 rounded-lg hover:bg-primary-100 text-sm"
            >
              查看完整提纲
            </button>
          </div>
        </div>
      )}

      {/* 笔录内容 */}
      <div className="space-y-6">
        {/* 执法程序告知 */}
        <div className="card">
          <h2 className="section-title">一、执法程序告知</h2>
          <textarea
            value={procedureNotice}
            onChange={(e) => setProcedureNotice(e.target.value)}
            rows={10}
            className="input-field font-serif leading-relaxed"
            placeholder="填写执法程序告知内容..."
          />
        </div>

        {/* 案件事实询问 */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title mb-0">二、案件事实询问</h2>
            <button
              onClick={handleAddQA}
              className="btn-secondary flex items-center space-x-2 text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>添加问答</span>
            </button>
          </div>

          {qaItems.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p>暂无问答内容</p>
              <button onClick={handleAddQA} className="btn-primary mt-4">
                添加第一个问答
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {qaItems.map((item, index) => (
                <div key={item.id} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-gray-700">问答 {index + 1}</span>
                    <button
                      onClick={() => handleRemoveQA(item.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="label">问：</label>
                      <textarea
                        value={item.question}
                        onChange={(e) => handleQAChange(item.id, 'question', e.target.value)}
                        rows={2}
                        className="input-field"
                        placeholder="输入问题..."
                      />
                    </div>
                    <div>
                      <label className="label">答：</label>
                      <textarea
                        value={item.answer}
                        onChange={(e) => handleQAChange(item.id, 'answer', e.target.value)}
                        rows={4}
                        className="input-field"
                        placeholder="输入回答..."
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 核对确认 */}
        <div className="card">
          <h2 className="section-title">三、核对确认</h2>
          <textarea
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            rows={3}
            className="input-field font-serif"
            placeholder="填写核对确认内容..."
          />
        </div>

        {/* 备注 */}
        <div className="card">
          <h2 className="section-title">四、备注</h2>
          <textarea
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            rows={3}
            className="input-field"
            placeholder="填写备注信息..."
          />
        </div>
      </div>

      {/* 询问要点模板弹窗 */}
      {showTemplateModal && selectedTemplate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 no-print">
          <div className="bg-white rounded-xl max-w-3xl w-full max-h-[80vh] overflow-hidden">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900">询问要点模板</h3>
              <p className="text-sm text-gray-500 mt-1">{selectedTemplate.cause}</p>
            </div>
            <div className="p-6 overflow-y-auto max-h-[calc(80vh-140px)]">
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">认定依据</h4>
                  <p className="text-gray-700">{selectedTemplate.legalBasis}</p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">处罚依据</h4>
                  <p className="text-gray-700">{selectedTemplate.penaltyBasis}</p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">法律责任</h4>
                  <p className="text-gray-700">{selectedTemplate.legalResponsibility}</p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">适用情形</h4>
                  <p className="text-gray-700">{selectedTemplate.applicableSituations}</p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">询问提纲（基于七何要素）</h4>
                  <div className="space-y-3">
                    {selectedTemplate.inquiryOutline?.map((outline: any, idx: number) => (
                      <div key={idx} className="bg-gray-50 rounded-lg p-3">
                        <div className="flex items-center justify-between">
                          <h5 className="font-medium text-primary-700">{outline.element}</h5>
                          <button
                            onClick={() => handleInsertOutline(outline.element, outline.points)}
                            className="text-xs text-primary-600 hover:text-primary-700"
                          >
                            插入到问答
                          </button>
                        </div>
                        <ul className="mt-2 text-sm text-gray-600 space-y-1">
                          {outline.points.map((point: string, pIdx: number) => (
                            <li key={pIdx} className="flex items-start">
                              <span className="mr-2">•</span>
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="p-6 border-t border-gray-200 flex justify-end">
              <button
                onClick={() => setShowTemplateModal(false)}
                className="btn-secondary"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default RecordEditPage;
