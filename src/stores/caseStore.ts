import { create } from 'zustand';
import { casesApi } from '@/api';
import type { Case, CaseWithDetails, Interviewee, Personnel, RecordContent } from '@/types';

interface CaseStore {
  cases: Case[];
  currentCase: CaseWithDetails | null;
  inquiryTemplates: any[];
  loading: boolean;
  error: string | null;

  // 案件操作
  fetchCases: () => Promise<void>;
  fetchCaseById: (id: string) => Promise<void>;
  createCase: (data: Partial<Case>) => Promise<Case>;
  updateCase: (id: string, data: Partial<Case>) => Promise<void>;
  deleteCase: (id: string) => Promise<void>;

  // 被询问人操作
  saveInterviewee: (caseId: string, data: Partial<Interviewee>) => Promise<void>;

  // 人员操作
  savePersonnel: (caseId: string, data: Partial<Personnel>) => Promise<void>;
  deletePersonnel: (caseId: string, personnelId: string) => Promise<void>;

  // 笔录操作
  saveRecordContent: (caseId: string, data: Partial<RecordContent>) => Promise<void>;

  // 询问要点
  fetchInquiryTemplates: () => Promise<void>;

  // 导出
  exportWord: (caseId: string) => Promise<void>;

  // 清除当前案件
  clearCurrentCase: () => void;

  // 清除错误
  clearError: () => void;
}

export const useCaseStore = create<CaseStore>((set, get) => ({
  cases: [],
  currentCase: null,
  inquiryTemplates: [],
  loading: false,
  error: null,

  fetchCases: async () => {
    set({ loading: true, error: null });
    try {
      const cases = await casesApi.getAll();
      set({ cases, loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },

  fetchCaseById: async (id: string) => {
    set({ loading: true, error: null });
    try {
      const data = await casesApi.getById(id);
      
      // 解析数据
      const caseData: CaseWithDetails = {
        id: data.id,
        caseNumber: data.case_number,
        bureauName: data.bureau_name,
        caseName: data.case_name,
        cause: data.cause,
        inquiryStartTime: data.inquiry_start_time,
        inquiryEndTime: data.inquiry_end_time,
        location: data.location,
        status: data.status,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
        interviewee: data.interviewee ? {
          id: data.interviewee.id,
          caseId: data.interviewee.case_id,
          name: data.interviewee.name,
          gender: data.interviewee.gender,
          ethnicity: data.interviewee.ethnicity,
          age: data.interviewee.age,
          idCardType: data.interviewee.id_card_type,
          idCardNumber: data.interviewee.id_card_number,
          address: data.interviewee.address,
          businessAddress: data.interviewee.business_address,
          phone: data.interviewee.phone,
        } : undefined,
        personnel: data.personnel ? data.personnel.map((p: any) => ({
          id: p.id,
          caseId: p.case_id,
          type: p.type,
          name: p.name,
          certificateNumber: p.certificate_number,
          phone: p.phone,
        })) : [],
        recordContent: data.recordContent ? {
          id: data.recordContent.id,
          caseId: data.recordContent.case_id,
          procedureNotice: data.recordContent.procedure_notice || '',
          qaItems: data.recordContent.qa_items ? JSON.parse(data.recordContent.qa_items) : [],
          remarks: data.recordContent.remarks || '',
          confirmText: data.recordContent.confirm_text || '',
        } : undefined,
      };

      set({ currentCase: caseData, loading: false });
    } catch (error: any) {
      set({ error: error.message, loading: false });
    }
  },

  createCase: async (data: Partial<Case>) => {
    set({ loading: true, error: null });
    try {
      const newCase = await casesApi.create(data);
      const caseData: Case = {
        id: newCase.id,
        caseNumber: newCase.case_number,
        bureauName: newCase.bureau_name,
        caseName: newCase.case_name,
        cause: newCase.cause,
        inquiryStartTime: newCase.inquiry_start_time,
        inquiryEndTime: newCase.inquiry_end_time,
        location: newCase.location,
        status: newCase.status,
        createdAt: newCase.created_at,
        updatedAt: newCase.updated_at,
      };
      
      set(state => ({
        cases: [caseData, ...state.cases],
        loading: false
      }));
      
      return caseData;
    } catch (error: any) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  updateCase: async (id: string, data: Partial<Case>) => {
    set({ loading: true, error: null });
    try {
      await casesApi.update(id, data);
      
      set(state => ({
        cases: state.cases.map(c =>
          c.id === id ? { ...c, ...data, updatedAt: new Date().toISOString() } : c
        ),
        currentCase: state.currentCase?.id === id
          ? { ...state.currentCase, ...data, updatedAt: new Date().toISOString() }
          : state.currentCase,
        loading: false
      }));
    } catch (error: any) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  deleteCase: async (id: string) => {
    set({ loading: true, error: null });
    try {
      await casesApi.delete(id);
      set(state => ({
        cases: state.cases.filter(c => c.id !== id),
        currentCase: state.currentCase?.id === id ? null : state.currentCase,
        loading: false
      }));
    } catch (error: any) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  saveInterviewee: async (caseId: string, data: Partial<Interviewee>) => {
    set({ loading: true, error: null });
    try {
      const result = await casesApi.saveInterviewee(caseId, data);
      
      set(state => ({
        currentCase: state.currentCase?.id === caseId
          ? {
              ...state.currentCase,
              interviewee: {
                id: result.id,
                caseId: result.case_id,
                name: result.name,
                gender: result.gender,
                ethnicity: result.ethnicity,
                age: result.age,
                idCardType: result.id_card_type,
                idCardNumber: result.id_card_number,
                address: result.address,
                businessAddress: result.business_address,
                phone: result.phone,
              }
            }
          : state.currentCase,
        loading: false
      }));
    } catch (error: any) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  savePersonnel: async (caseId: string, data: Partial<Personnel>) => {
    set({ loading: true, error: null });
    try {
      const result = await casesApi.savePersonnel(caseId, data);
      
      const personnel: Personnel[] = result.map((p: any) => ({
        id: p.id,
        caseId: p.case_id,
        type: p.type,
        name: p.name,
        certificateNumber: p.certificate_number,
        phone: p.phone,
      }));

      set(state => ({
        currentCase: state.currentCase?.id === caseId
          ? { ...state.currentCase, personnel }
          : state.currentCase,
        loading: false
      }));
    } catch (error: any) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  deletePersonnel: async (caseId: string, personnelId: string) => {
    set({ loading: true, error: null });
    try {
      await casesApi.deletePersonnel(caseId, personnelId);
      
      set(state => ({
        currentCase: state.currentCase?.id === caseId
          ? {
              ...state.currentCase,
              personnel: state.currentCase.personnel.filter(p => p.id !== personnelId)
            }
          : state.currentCase,
        loading: false
      }));
    } catch (error: any) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  saveRecordContent: async (caseId: string, data: Partial<RecordContent>) => {
    set({ loading: true, error: null });
    try {
      const result = await casesApi.saveRecordContent(caseId, data);
      
      set(state => ({
        currentCase: state.currentCase?.id === caseId
          ? {
              ...state.currentCase,
              recordContent: {
                id: result.id,
                caseId: result.case_id,
                procedureNotice: result.procedure_notice || '',
                qaItems: result.qa_items ? JSON.parse(result.qa_items) : [],
                remarks: result.remarks || '',
                confirmText: result.confirm_text || '',
              }
            }
          : state.currentCase,
        loading: false
      }));
    } catch (error: any) {
      set({ error: error.message, loading: false });
      throw error;
    }
  },

  fetchInquiryTemplates: async () => {
    try {
      const templates = await import('@/api').then(m => m.inquiryApi.getAll());
      set({ inquiryTemplates: templates });
    } catch (error: any) {
      console.error('获取询问要点模板失败:', error);
    }
  },

  exportWord: async (caseId: string) => {
    try {
      const blob = await casesApi.exportWord(caseId);
      const { downloadBlob } = await import('@/api');
      const caseData = get().cases.find(c => c.id === caseId);
      const filename = `询问笔录_${caseData?.caseNumber || caseId}.docx`;
      downloadBlob(blob, filename);
    } catch (error: any) {
      set({ error: error.message });
      throw error;
    }
  },

  clearCurrentCase: () => set({ currentCase: null }),

  clearError: () => set({ error: null }),
}));
