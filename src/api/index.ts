import type { Case, Interviewee, Personnel, RecordContent, InquiryTemplate } from '@/types';

const API_BASE = '/api';

// 通用请求函数
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${url}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: '请求失败' }));
    throw new Error(error.error || '请求失败');
  }

  return response.json();
}

// 案件API
export const casesApi = {
  // 获取所有案件
  getAll: () => request<any[]>('/cases'),

  // 获取单个案件详情
  getById: (id: string) => request<any>(`/cases/${id}`),

  // 创建案件
  create: (data: Partial<Case>) => 
    request<any>('/cases', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // 更新案件
  update: (id: string, data: Partial<Case>) =>
    request<any>(`/cases/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // 删除案件
  delete: (id: string) =>
    request<{ success: boolean }>(`/cases/${id}`, {
      method: 'DELETE',
    }),

  // 保存被询问人信息
  saveInterviewee: (caseId: string, data: Partial<Interviewee>) =>
    request<any>(`/cases/${caseId}/interviewee`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // 保存人员信息
  savePersonnel: (caseId: string, data: Partial<Personnel>) =>
    request<any>(`/cases/${caseId}/personnel`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // 删除人员
  deletePersonnel: (caseId: string, personnelId: string) =>
    request<{ success: boolean }>(`/cases/${caseId}/personnel/${personnelId}`, {
      method: 'DELETE',
    }),

  // 保存笔录内容
  saveRecordContent: (caseId: string, data: Partial<RecordContent>) =>
    request<any>(`/cases/${caseId}/record`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // 导出Word文档
  exportWord: async (caseId: string): Promise<Blob> => {
    const response = await fetch(`${API_BASE}/cases/${caseId}/export`, {
      method: 'POST',
    });

    if (!response.ok) {
      throw new Error('导出失败');
    }

    return response.blob();
  },
};

// 询问要点API
export const inquiryApi = {
  // 获取所有预设案由的询问要点
  getAll: () => request<InquiryTemplate[]>('/inquiry-points'),

  // 获取指定案由的询问要点
  getByCause: (cause: string) =>
    request<InquiryTemplate>(`/inquiry-points/${encodeURIComponent(cause)}`),

  // 自定义案由分析
  analyzeCustom: (cause: string) =>
    request<any>('/inquiry-points/custom', {
      method: 'POST',
      body: JSON.stringify({ cause }),
    }),
};

// 辅助函数：下载文件
export function downloadBlob(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}
