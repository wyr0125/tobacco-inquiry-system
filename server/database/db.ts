import initSqlJs, { Database } from 'sql.js';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '../../data/tobacco_records.db');

// 确保数据目录存在
const dataDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

let db: Database | null = null;
let SQL: any = null;

// 初始化数据库
export async function initializeDatabase(): Promise<void> {
  SQL = await initSqlJs();
  
  // 尝试加载现有数据库
  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // 创建表
  db.run(`
    CREATE TABLE IF NOT EXISTS cases (
      id TEXT PRIMARY KEY,
      case_number TEXT UNIQUE NOT NULL,
      bureau_name TEXT NOT NULL,
      case_name TEXT NOT NULL,
      cause TEXT NOT NULL,
      inquiry_start_time TEXT NOT NULL,
      inquiry_end_time TEXT NOT NULL,
      location TEXT NOT NULL,
      status TEXT DEFAULT 'draft',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS interviewees (
      id TEXT PRIMARY KEY,
      case_id TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      gender TEXT,
      ethnicity TEXT,
      age INTEGER,
      id_card_type TEXT,
      id_card_number TEXT,
      address TEXT,
      business_address TEXT,
      phone TEXT,
      FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS personnel (
      id TEXT PRIMARY KEY,
      case_id TEXT NOT NULL,
      type TEXT NOT NULL,
      name TEXT NOT NULL,
      certificate_number TEXT,
      phone TEXT,
      FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS record_contents (
      id TEXT PRIMARY KEY,
      case_id TEXT UNIQUE NOT NULL,
      procedure_notice TEXT,
      qa_items TEXT,
      remarks TEXT,
      confirm_text TEXT,
      FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS inquiry_templates (
      id TEXT PRIMARY KEY,
      cause TEXT UNIQUE NOT NULL,
      legal_basis TEXT,
      penalty_basis TEXT,
      legal_responsibility TEXT,
      applicable_situations TEXT,
      inquiry_outline TEXT
    )
  `);

  // 创建索引
  db.run(`CREATE INDEX IF NOT EXISTS idx_cases_status ON cases(status)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_cases_cause ON cases(cause)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_cases_created_at ON cases(created_at)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_personnel_case_id ON personnel(case_id)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_personnel_type ON personnel(type)`);

  // 插入预设模板
  insertDefaultTemplates();
  
  // 保存数据库
  saveDatabase();
}

// 保存数据库到文件
export function saveDatabase(): void {
  if (db) {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  }
}

// 获取数据库实例
export function getDatabase(): Database {
  if (!db) {
    throw new Error('数据库未初始化');
  }
  return db;
}

// 插入默认模板
function insertDefaultTemplates(): void {
  const templates = [
    {
      id: '1',
      cause: '销售非法生产的烟草专卖品',
      legal_basis: '《烟草专卖法》第三条、《烟草专卖法实施条例》第二条',
      penalty_basis: '《烟草专卖法》第三十一条、无烟草专卖批发企业许可证经营烟草制品批发业务的处罚',
      legal_responsibility: '责令关闭、停止烟草制品销售业务，没收违法所得，并处罚款',
      applicable_situations: '1. 无证生产烟草专卖品；2. 超出许可证范围生产；3. 假冒他人注册商标；4. 以假充真、以次充好',
      inquiry_outline: JSON.stringify([
        { element: '何人', points: ['销售人基本信息', '是否具有经营资格', '与被假冒品牌的关系'] },
        { element: '何时', points: ['开始销售时间', '持续销售时间', '最后销售时间'] },
        { element: '何地', points: ['销售地点', '储存地点', '进货来源地'] },
        { element: '何事', points: ['销售了什么产品', '品牌、规格、数量', '销售价格'] },
        { element: '何因', points: ['进货渠道', '是否知道产品非法', '价格优势原因'] },
        { element: '何果', points: ['违法所得金额', '已销售数量', '库存数量'] },
        { element: '何法', points: ['交易方式', '支付方式', '是否有书面凭证'] }
      ])
    },
    {
      id: '2',
      cause: '未在当地烟草专卖批发企业进货',
      legal_basis: '《烟草专卖法》第二十五条、《烟草专卖法实施条例》第二十五条',
      penalty_basis: '《烟草专卖法》第三十条、取得烟草专卖零售许可证的企业或者个人违反本条例规定未在当地烟草专卖批发企业进货的处罚',
      legal_responsibility: '处以进货总额5%以上10%以下的罚款',
      applicable_situations: '1. 从其他零售商进货；2. 从无批发资质的企业进货；3. 跨地区进货',
      inquiry_outline: JSON.stringify([
        { element: '何人', points: ['进货人基本信息', '经营资格', '店铺经营情况'] },
        { element: '何时', points: ['进货时间', '进货频率', '持续时间'] },
        { element: '何地', points: ['进货地点', '进货来源', '储存地点'] },
        { element: '何事', points: ['进什么烟', '品牌、规格', '数量和价格'] },
        { element: '何因', points: ['为何不在当地进货', '进货价格差异', '与当地企业的关系'] },
        { element: '何果', points: ['涉案金额', '已售数量', '库存情况'] },
        { element: '何法', points: ['运输方式', '支付方式', '是否有单据'] }
      ])
    },
    {
      id: '3',
      cause: '生产、销售假冒伪劣烟草专卖品',
      legal_basis: '《烟草专卖法》第三十五条、《产品质量法》相关规定',
      penalty_basis: '《烟草专卖法》第三十五条、生产、销售假冒他人注册商标的烟草专卖品的处罚',
      legal_responsibility: '责令停止生产、销售，没收违法生产、销售的烟草专卖品和违法所得，并处罚款',
      applicable_situations: '1. 假冒注册商标；2. 以假充真；3. 以次充好；4. 掺杂掺假',
      inquiry_outline: JSON.stringify([
        { element: '何人', points: ['生产/销售人员', '是否知假买假', '主观故意性'] },
        { element: '何时', points: ['开始时间', '持续时间', '最后时间'] },
        { element: '何地', points: ['生产地点', '销售地点', '储存地点'] },
        { element: '何事', points: ['具体行为', '品牌、规格', '数量金额'] },
        { element: '何因', points: ['动机', '获利情况', '原料来源'] },
        { element: '何果', points: ['销售金额', '非法所得', '危害程度'] },
        { element: '何法', points: ['制假工艺', '销售渠道', '防伪标识鉴别'] }
      ])
    },
    {
      id: '4',
      cause: '储存、销售无烟草专卖防伪标识卷烟',
      legal_basis: '《烟草专卖法》相关规定、《烟草产品防伪管理办法》',
      penalty_basis: '《烟草专卖法》及相关法规关于无标识卷烟的规定',
      legal_responsibility: '没收无标识卷烟和违法所得，并处罚款',
      applicable_situations: '1. 真品卷烟无防伪标识；2. 假烟无标识；3. 标识被损毁',
      inquiry_outline: JSON.stringify([
        { element: '何人', points: ['储存/销售人', '经营资格', '主观认知'] },
        { element: '何时', points: ['存放时间', '开始销售时间', '发现时间'] },
        { element: '何地', points: ['存放地点', '销售地点', '来源地'] },
        { element: '何事', points: ['无标识卷烟数量', '品牌', '防伪标识缺失原因'] },
        { element: '何因', points: ['产品来源', '是否知情', '价格情况'] },
        { element: '何果', points: ['库存数量', '已售数量', '涉案金额'] },
        { element: '何法', points: ['进货渠道', '付款方式', '凭证情况'] }
      ])
    },
    {
      id: '5',
      cause: '以经营为目的，非法收购卷烟、雪茄烟',
      legal_basis: '《烟草专卖法》相关规定',
      penalty_basis: '《烟草专卖法》关于非法收购烟草专卖品的规定',
      legal_responsibility: '处以非法收购总额10%以上50%以下的罚款',
      applicable_situations: '1. 回收卷烟；2. 收购散支烟；3. 收购走私烟；4. 二次销售退回产品',
      inquiry_outline: JSON.stringify([
        { element: '何人', points: ['收购人信息', '经营资格', '收购目的'] },
        { element: '何时', points: ['开始收购时间', '收购频率', '持续时间'] },
        { element: '何地', points: ['收购地点', '存放地点', '销售地点'] },
        { element: '何事', points: ['收购了什么', '品牌规格', '数量价格'] },
        { element: '何因', points: ['收购动机', '获利方式', '货源渠道'] },
        { element: '何果', points: ['收购总额', '已转售数量', '非法所得'] },
        { element: '何法', points: ['收购方式', '付款方式', '销售去向'] }
      ])
    }
  ];

  templates.forEach(template => {
    try {
      db!.run(`
        INSERT OR REPLACE INTO inquiry_templates 
        (id, cause, legal_basis, penalty_basis, legal_responsibility, applicable_situations, inquiry_outline)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [template.id, template.cause, template.legal_basis, template.penalty_basis, 
          template.legal_responsibility, template.applicable_situations, template.inquiry_outline]);
    } catch (e) {
      // 忽略重复插入错误
    }
  });
}

export default { initializeDatabase, getDatabase, saveDatabase };
