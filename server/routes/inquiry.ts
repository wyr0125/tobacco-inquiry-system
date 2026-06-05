import { Router } from 'express';
import { getDatabase, saveDatabase } from '../database/db.js';

const router = Router();

// 辅助函数：将sql.js结果转换为对象数组
function resultToObjects(result: any[]): any[] {
  if (!result || !result.length) return [];
  const { columns, values } = result[0];
  return values.map((row: any[]) => {
    const obj: any = {};
    columns.forEach((col: string, idx: number) => {
      obj[col] = row[idx];
    });
    return obj;
  });
}

function resultToObject(result: any[]): any | null {
  const objects = resultToObjects(result);
  return objects.length > 0 ? objects[0] : null;
}

// 获取所有预设案由的询问要点
router.get('/', (req, res) => {
  try {
    const db = getDatabase();
    const result = db.exec('SELECT * FROM inquiry_templates');
    const templates = resultToObjects(result);
    
    res.json(templates.map((t) => ({
      id: t.id,
      cause: t.cause,
      legalBasis: t.legal_basis,
      penaltyBasis: t.penalty_basis,
      legalResponsibility: t.legal_responsibility,
      applicableSituations: t.applicable_situations,
      inquiryOutline: t.inquiry_outline ? JSON.parse(t.inquiry_outline) : []
    })));
  } catch (error) {
    console.error('获取询问要点失败:', error);
    res.status(500).json({ error: '获取询问要点失败' });
  }
});

// 获取指定案由的询问要点
router.get('/:cause', (req, res) => {
  try {
    const { cause } = req.params;
    const decodedCause = decodeURIComponent(cause);
    
    const db = getDatabase();
    const result = db.exec('SELECT * FROM inquiry_templates WHERE cause = ?', [decodedCause]);
    const template = resultToObject(result);
    
    if (!template) {
      return res.status(404).json({ error: '未找到该案由的询问要点' });
    }

    res.json({
      id: template.id,
      cause: template.cause,
      legalBasis: template.legal_basis,
      penaltyBasis: template.penalty_basis,
      legalResponsibility: template.legal_responsibility,
      applicableSituations: template.applicable_situations,
      inquiryOutline: template.inquiry_outline ? JSON.parse(template.inquiry_outline) : []
    });
  } catch (error) {
    console.error('获取询问要点失败:', error);
    res.status(500).json({ error: '获取询问要点失败' });
  }
});

// 自定义案由关键词匹配
router.post('/custom', (req, res) => {
  try {
    const { cause } = req.body;
    
    // 提取关键词
    const keywords = extractKeywords(cause);
    
    // 查找相关模板
    const db = getDatabase();
    let relatedTemplates: any[] = [];
    
    keywords.forEach((keyword: string) => {
      const result = db.exec(`
        SELECT * FROM inquiry_templates 
        WHERE cause LIKE ? OR applicable_situations LIKE ?
      `, [`%${keyword}%`, `%${keyword}%`]);
      
      relatedTemplates.push(...resultToObjects(result));
    });

    // 去重
    const uniqueTemplates = Array.from(new Map(relatedTemplates.map(t => [t.id, t])).values());

    // 生成智能询问要点
    const customOutline = generateCustomOutline(cause, keywords);

    res.json({
      cause,
      keywords,
      relatedTemplates: uniqueTemplates.map((t) => ({
        id: t.id,
        cause: t.cause,
        legalBasis: t.legal_basis,
        penaltyBasis: t.penalty_basis,
        legalResponsibility: t.legal_responsibility,
        applicableSituations: t.applicable_situations
      })),
      customOutline
    });
  } catch (error) {
    console.error('自定义案由分析失败:', error);
    res.status(500).json({ error: '自定义案由分析失败' });
  }
});

// 提取关键词
function extractKeywords(cause: string): string[] {
  const keywordMap: { [key: string]: string[] } = {
    '非法经营': ['经营', '销售', '批发', '零售'],
    '销售': ['销售', '售卖', '出售', '买卖'],
    '假冒': ['假冒', '伪造', '仿制', '山寨'],
    '储存': ['储存', '存放', '藏匿', '囤积'],
    '运输': ['运输', '运送', '运输', '携带'],
    '收购': ['收购', '回收', '买入', '购进'],
    '伪劣': ['伪劣', '劣质', '掺假', '以次充好'],
    '走私': ['走私', '入境', '偷逃'],
    '无证': ['无证', '无照', '未取得'],
    '超范围': ['超范围', '超越', '超出许可']
  };

  const keywords: string[] = [];
  
  Object.entries(keywordMap).forEach(([key, values]) => {
    if (cause.includes(key)) {
      keywords.push(key);
      values.forEach(v => {
        if (cause.includes(v) && !keywords.includes(v)) {
          keywords.push(v);
        }
      });
    }
  });

  return keywords.length > 0 ? keywords : ['经营'];
}

// 生成自定义询问要点
function generateCustomOutline(cause: string, keywords: string[]): any[] {
  const outline: any[] = [
    {
      element: '何人',
      points: [
        '当事人基本信息',
        '经营资格情况',
        '与案件相关人员信息'
      ]
    },
    {
      element: '何时',
      points: [
        '违法行为开始时间',
        '持续时间',
        '最近一次发生时间'
      ]
    },
    {
      element: '何地',
      points: [
        '违法行为发生地点',
        '相关场所地址',
        '涉及区域范围'
      ]
    },
    {
      element: '何事',
      points: [
        '具体违法行为',
        '涉及物品情况',
        '数量、金额'
      ]
    },
    {
      element: '何因',
      points: [
        '违法动机',
        '获利情况',
        '主观故意性'
      ]
    },
    {
      element: '何果',
      points: [
        '违法所得',
        '造成后果',
        '社会影响'
      ]
    },
    {
      element: '何法',
      points: [
        '实施方式',
        '交易方式',
        '资金流转方式'
      ]
    }
  ];

  // 根据关键词调整要点
  if (keywords.includes('销售')) {
    outline[3].points.push('销售渠道', '买家信息');
  }
  if (keywords.includes('储存')) {
    outline[2].points.push('储存地点', '储存条件');
    outline[3].points.push('储存数量', '储存时间');
  }
  if (keywords.includes('运输')) {
    outline[2].points.push('运输路线', '运输工具');
    outline[6].points.push('承运人信息');
  }
  if (keywords.includes('收购')) {
    outline[6].points.push('收购渠道', '收购价格');
  }

  return outline;
}

export default router;
