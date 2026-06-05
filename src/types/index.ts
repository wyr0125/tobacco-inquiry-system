// 案件状态
export type CaseStatus = 'draft' | 'completed';

// 案件主表
export interface Case {
  id: string;
  caseNumber: string;
  bureauName: string;
  caseName: string;
  cause: string;
  inquiryStartTime: string;
  inquiryEndTime: string;
  location: string;
  status: CaseStatus;
  createdAt: string;
  updatedAt: string;
}

// 被询问人
export interface Interviewee {
  id: string;
  caseId: string;
  name: string;
  gender: string;
  ethnicity: string;
  age: number;
  idCardType: string;
  idCardNumber: string;
  address: string;
  businessAddress: string;
  phone: string;
}

// 人员类型
export type PersonnelType = 'inquirer1' | 'inquirer2' | 'recorder' | 'agent' | 'bystander';

// 人员信息
export interface Personnel {
  id: string;
  caseId: string;
  type: PersonnelType;
  name: string;
  certificateNumber?: string;
  phone?: string;
}

// 问答项
export interface QaItem {
  id: string;
  question: string;
  answer: string;
}

// 笔录内容
export interface RecordContent {
  id: string;
  caseId: string;
  procedureNotice: string;
  qaItems: QaItem[];
  remarks: string;
  confirmText: string;
}

// 完整案件数据（包含所有关联数据）
export interface CaseWithDetails extends Case {
  interviewee?: Interviewee;
  personnel: Personnel[];
  recordContent?: RecordContent;
}

// 询问要点模板
export interface InquiryTemplate {
  id: string;
  cause: string;
  legalBasis: string;
  penaltyBasis: string;
  legalResponsibility: string;
  applicableSituations: string;
  inquiryOutline: string[];
}

// 预设案由列表
export const PRESET_CAUSES = [
  '销售非法生产的烟草专卖品',
  '未在当地烟草专卖批发企业进货',
  '生产、销售假冒伪劣烟草专卖品',
  '储存、销售无烟草专卖防伪标识卷烟',
  '以经营为目的，非法收购卷烟、雪茄烟'
] as const;

// 民族列表
export const ETHNICITIES = [
  '汉族', '蒙古族', '回族', '藏族', '维吾尔族', '苗族', '彝族', '壮族', '布依族', '朝鲜族',
  '满族', '侗族', '瑶族', '白族', '土家族', '哈尼族', '哈萨克族', '傣族', '黎族', '傈僳族',
  '佤族', '畲族', '高山族', '拉祜族', '水族', '东乡族', '纳西族', '景颇族', '科尔克孜族',
  '土族', '达斡尔族', '仫佬族', '羌族', '布朗族', '撒拉族', '毛南族', '仡佬族', '锡伯族',
  '阿昌族', '普米族', '塔吉克族', '怒族', '乌孜别克族', '俄罗斯族', '鄂温克族', '德昂族',
  '保安族', '裕固族', '京族', '塔塔尔族', '独龙族', '鄂伦春族', '赫哲族', '门巴族', '珞巴族',
  '基诺族', '其他'
] as const;

// 证件类型
export const ID_CARD_TYPES = [
  '居民身份证', '护照', '军官证', '士兵证', '港澳居民来往内地通行证', '台湾居民来往大陆通行证', '其他'
] as const;

// 标准执法程序告知内容
export const DEFAULT_PROCEDURE_NOTICE = `执法人员已依法出示执法证件，表明身份。

根据《中华人民共和国行政处罚法》第三十七条、第四十五条等规定，在询问前告知被询问人：

1. 当事人依法享有陈述权、申辩权；
2. 询问人应当如实回答询问，有权申请回避；
3. 执法人员与本案有利害关系可能影响公正处理的，当事人有权申请回避；
4. 询问笔录应当交被询问人核对，经核对无误后，由被询问人在笔录上逐页签名或盖章；
5. 被询问人有权拒绝回答与案件无关的问题；
6. 提供伪证或隐匿证据的法律责任。

现依法进行询问，请你如实回答。

`;

// 标准核对确认内容
export const DEFAULT_CONFIRM_TEXT = `以上笔录已交被询问人核对，被询问人确认上述内容与其陈述相符，无误后签名。`;
