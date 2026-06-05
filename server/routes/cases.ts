import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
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

// 获取所有案件
router.get('/', (req, res) => {
  try {
    const db = getDatabase();
    const result = db.exec('SELECT * FROM cases ORDER BY created_at DESC');
    const cases = resultToObjects(result);
    
    res.json(cases.map((c) => ({
      id: c.id,
      caseNumber: c.case_number,
      bureauName: c.bureau_name,
      caseName: c.case_name,
      cause: c.cause,
      inquiryStartTime: c.inquiry_start_time,
      inquiryEndTime: c.inquiry_end_time,
      location: c.location,
      status: c.status,
      createdAt: c.created_at,
      updatedAt: c.updated_at
    })));
  } catch (error) {
    console.error('获取案件列表失败:', error);
    res.status(500).json({ error: '获取案件列表失败' });
  }
});

// 获取单个案件详情
router.get('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    
    const caseResult = db.exec('SELECT * FROM cases WHERE id = ?', [id]);
    if (!caseResult.length || !caseResult.length) {
      return res.status(404).json({ error: '案件不存在' });
    }
    
    const caseData = resultToObject(caseResult);
    if (!caseData) {
      return res.status(404).json({ error: '案件不存在' });
    }

    const intervieweeResult = db.exec('SELECT * FROM interviewees WHERE case_id = ?', [id]);
    const interviewee = resultToObject(intervieweeResult);
    
    const personnelResult = db.exec('SELECT * FROM personnel WHERE case_id = ?', [id]);
    const personnel = resultToObjects(personnelResult);
    
    const recordResult = db.exec('SELECT * FROM record_contents WHERE case_id = ?', [id]);
    const recordContent = resultToObject(recordResult);

    res.json({
      ...caseData,
      interviewee,
      personnel,
      recordContent
    });
  } catch (error) {
    console.error('获取案件详情失败:', error);
    res.status(500).json({ error: '获取案件详情失败' });
  }
});

// 创建新案件
router.post('/', (req, res) => {
  try {
    const id = uuidv4();
    const {
      caseNumber,
      bureauName,
      caseName,
      cause,
      inquiryStartTime,
      inquiryEndTime,
      location
    } = req.body;

    // 生成案件编号
    const finalCaseNumber = caseNumber || `烟询〔${new Date().getFullYear()}〕第${Date.now().toString().slice(-6)}号`;

    const db = getDatabase();
    
    db.run(`
      INSERT INTO cases (id, case_number, bureau_name, case_name, cause, inquiry_start_time, inquiry_end_time, location)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [id, finalCaseNumber, bureauName, caseName, cause, inquiryStartTime, inquiryEndTime, location]);

    // 创建空的笔录内容
    db.run(`
      INSERT INTO record_contents (id, case_id, procedure_notice, qa_items, remarks, confirm_text)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [uuidv4(), id, '', '[]', '', '']);

    saveDatabase();
    
    const newCase = resultToObject(db.exec('SELECT * FROM cases WHERE id = ?', [id]));

    res.status(201).json({
      ...newCase,
      interviewee: null,
      personnel: [],
      recordContent: null
    });
  } catch (error) {
    console.error('创建案件失败:', error);
    res.status(500).json({ error: '创建案件失败' });
  }
});

// 更新案件
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const {
      caseNumber,
      bureauName,
      caseName,
      cause,
      inquiryStartTime,
      inquiryEndTime,
      location,
      status
    } = req.body;

    const db = getDatabase();
    
    const existing = resultToObject(db.exec('SELECT * FROM cases WHERE id = ?', [id]));
    if (!existing) {
      return res.status(404).json({ error: '案件不存在' });
    }

    db.run(`
      UPDATE cases 
      SET case_number = COALESCE(?, case_number),
          bureau_name = COALESCE(?, bureau_name),
          case_name = COALESCE(?, case_name),
          cause = COALESCE(?, cause),
          inquiry_start_time = COALESCE(?, inquiry_start_time),
          inquiry_end_time = COALESCE(?, inquiry_end_time),
          location = COALESCE(?, location),
          status = COALESCE(?, status),
          updated_at = datetime('now')
      WHERE id = ?
    `, [caseNumber, bureauName, caseName, cause, inquiryStartTime, inquiryEndTime, location, status, id]);

    saveDatabase();
    
    const updated = resultToObject(db.exec('SELECT * FROM cases WHERE id = ?', [id]));
    res.json(updated);
  } catch (error) {
    console.error('更新案件失败:', error);
    res.status(500).json({ error: '更新案件失败' });
  }
});

// 删除案件
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    
    const existing = resultToObject(db.exec('SELECT * FROM cases WHERE id = ?', [id]));
    if (!existing) {
      return res.status(404).json({ error: '案件不存在' });
    }

    // 删除关联数据
    db.run('DELETE FROM interviewees WHERE case_id = ?', [id]);
    db.run('DELETE FROM personnel WHERE case_id = ?', [id]);
    db.run('DELETE FROM record_contents WHERE case_id = ?', [id]);
    db.run('DELETE FROM cases WHERE id = ?', [id]);
    
    saveDatabase();
    res.json({ success: true });
  } catch (error) {
    console.error('删除案件失败:', error);
    res.status(500).json({ error: '删除案件失败' });
  }
});

// 保存被询问人信息
router.post('/:id/interviewee', (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      gender,
      ethnicity,
      age,
      idCardType,
      idCardNumber,
      address,
      businessAddress,
      phone
    } = req.body;

    const db = getDatabase();
    
    const existingInterviewee = resultToObject(db.exec('SELECT * FROM interviewees WHERE case_id = ?', [id]));
    
    if (existingInterviewee) {
      db.run(`
        UPDATE interviewees
        SET name = ?, gender = ?, ethnicity = ?, age = ?, 
            id_card_type = ?, id_card_number = ?, address = ?,
            business_address = ?, phone = ?
        WHERE case_id = ?
      `, [name, gender, ethnicity, age, idCardType, idCardNumber, address, businessAddress, phone, id]);
    } else {
      db.run(`
        INSERT INTO interviewees (id, case_id, name, gender, ethnicity, age, id_card_type, id_card_number, address, business_address, phone)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [uuidv4(), id, name, gender, ethnicity, age, idCardType, idCardNumber, address, businessAddress, phone]);
    }

    saveDatabase();
    
    const interviewee = resultToObject(db.exec('SELECT * FROM interviewees WHERE case_id = ?', [id]));
    res.json(interviewee);
  } catch (error) {
    console.error('保存被询问人信息失败:', error);
    res.status(500).json({ error: '保存被询问人信息失败' });
  }
});

// 保存人员信息
router.post('/:id/personnel', (req, res) => {
  try {
    const { id } = req.params;
    const { type, name, certificateNumber, phone } = req.body;

    const db = getDatabase();
    
    // 检查是否已存在该类型人员
    const existing = resultToObject(db.exec('SELECT * FROM personnel WHERE case_id = ? AND type = ?', [id, type]));
    
    if (existing) {
      db.run(`
        UPDATE personnel
        SET name = ?, certificate_number = ?, phone = ?
        WHERE case_id = ? AND type = ?
      `, [name, certificateNumber, phone, id, type]);
    } else {
      db.run(`
        INSERT INTO personnel (id, case_id, type, name, certificate_number, phone)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [uuidv4(), id, type, name, certificateNumber, phone]);
    }

    saveDatabase();
    
    const personnel = resultToObjects(db.exec('SELECT * FROM personnel WHERE case_id = ?', [id]));
    res.json(personnel);
  } catch (error) {
    console.error('保存人员信息失败:', error);
    res.status(500).json({ error: '保存人员信息失败' });
  }
});

// 删除人员
router.delete('/:id/personnel/:personnelId', (req, res) => {
  try {
    const { id, personnelId } = req.params;
    const db = getDatabase();
    
    db.run('DELETE FROM personnel WHERE id = ? AND case_id = ?', [personnelId, id]);
    saveDatabase();
    res.json({ success: true });
  } catch (error) {
    console.error('删除人员失败:', error);
    res.status(500).json({ error: '删除人员失败' });
  }
});

// 保存笔录内容
router.put('/:id/record', (req, res) => {
  try {
    const { id } = req.params;
    const { procedureNotice, qaItems, remarks, confirmText } = req.body;

    const db = getDatabase();
    
    const existing = resultToObject(db.exec('SELECT * FROM record_contents WHERE case_id = ?', [id]));
    
    if (existing) {
      db.run(`
        UPDATE record_contents
        SET procedure_notice = ?, qa_items = ?, remarks = ?, confirm_text = ?
        WHERE case_id = ?
      `, [procedureNotice, JSON.stringify(qaItems), remarks, confirmText, id]);
    } else {
      db.run(`
        INSERT INTO record_contents (id, case_id, procedure_notice, qa_items, remarks, confirm_text)
        VALUES (?, ?, ?, ?, ?, ?)
      `, [uuidv4(), id, procedureNotice, JSON.stringify(qaItems), remarks, confirmText]);
    }

    saveDatabase();
    
    const recordContent = resultToObject(db.exec('SELECT * FROM record_contents WHERE case_id = ?', [id]));
    res.json(recordContent);
  } catch (error) {
    console.error('保存笔录内容失败:', error);
    res.status(500).json({ error: '保存笔录内容失败' });
  }
});

export default router;
