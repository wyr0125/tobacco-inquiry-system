import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, FileText, Trash2, Edit, Eye, Download, Clock } from 'lucide-react';
import { useCaseStore } from '@/stores/caseStore';

function HomePage() {
  const navigate = useNavigate();
  const { cases, loading, error, fetchCases, deleteCase, exportWord } = useCaseStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'draft' | 'completed'>('all');

  useEffect(() => {
    fetchCases();
  }, [fetchCases]);

  const filteredCases = cases.filter((c) => {
    const matchesSearch =
      c.caseName.includes(searchTerm) ||
      c.cause.includes(searchTerm) ||
      c.caseNumber.includes(searchTerm);
    const matchesStatus = filterStatus === 'all' || c.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (confirm('确定要删除这个案件吗？')) {
      await deleteCase(id);
    }
  };

  const handleExport = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await exportWord(id);
    } catch (err) {
      alert('导出失败');
    }
  };

  if (loading && cases.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 标题和操作 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">案件列表</h1>
          <p className="text-sm text-gray-500 mt-1">管理所有询问笔录案件</p>
        </div>
        <Link to="/cases/new" className="btn-primary flex items-center space-x-2">
          <Plus className="w-4 h-4" />
          <span>新建案件</span>
        </Link>
      </div>

      {/* 搜索和筛选 */}
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4">
          {/* 搜索框 */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="搜索案件名称、案由或编号..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field pl-10"
            />
          </div>

          {/* 状态筛选 */}
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setFilterStatus('all')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filterStatus === 'all'
                  ? 'bg-primary-100 text-primary-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              全部
            </button>
            <button
              onClick={() => setFilterStatus('draft')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filterStatus === 'draft'
                  ? 'bg-yellow-100 text-yellow-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              草稿
            </button>
            <button
              onClick={() => setFilterStatus('completed')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filterStatus === 'completed'
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              已完成
            </button>
          </div>
        </div>
      </div>

      {/* 错误提示 */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          {error}
        </div>
      )}

      {/* 案件列表 */}
      {filteredCases.length === 0 ? (
        <div className="card text-center py-12">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">暂无案件</h3>
          <p className="text-gray-500 mb-4">点击下方按钮创建第一个询问笔录案件</p>
          <Link to="/cases/new" className="btn-primary inline-flex items-center space-x-2">
            <Plus className="w-4 h-4" />
            <span>新建案件</span>
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredCases.map((c) => (
            <div
              key={c.id}
              className="card hover:shadow-md transition-shadow cursor-pointer group"
              onClick={() => navigate(`/cases/${c.id}`)}
            >
              {/* 案件头部 */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate">{c.caseName}</h3>
                  <p className="text-sm text-gray-500 mt-1">{c.caseNumber}</p>
                </div>
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium ${
                    c.status === 'completed'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-yellow-100 text-yellow-700'
                  }`}
                >
                  {c.status === 'completed' ? '已完成' : '草稿'}
                </span>
              </div>

              {/* 案件信息 */}
              <div className="space-y-2 text-sm">
                <div className="flex items-center text-gray-600">
                  <FileText className="w-4 h-4 mr-2" />
                  <span className="truncate">{c.cause}</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <Clock className="w-4 h-4 mr-2" />
                  <span>{c.inquiryStartTime}</span>
                </div>
                <div className="flex items-center text-gray-600">
                  <span className="text-gray-400 mr-2">地点:</span>
                  <span className="truncate">{c.location}</span>
                </div>
              </div>

              {/* 操作按钮 */}
              <div className="flex items-center justify-end space-x-2 mt-4 pt-4 border-t border-gray-100 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/cases/${c.id}`);
                  }}
                  className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                  title="查看详情"
                >
                  <Eye className="w-4 h-4" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/record/${c.id}`);
                  }}
                  className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg"
                  title="编辑笔录"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={(e) => handleExport(c.id, e)}
                  className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                  title="导出Word"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  onClick={(e) => handleDelete(c.id, e)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  title="删除"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default HomePage;
