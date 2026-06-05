import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import casesRouter from './routes/cases.js';
import inquiryRouter from './routes/inquiry.js';
import { initializeDatabase, saveDatabase } from './database/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// 初始化数据库
await initializeDatabase();

const app = express();
const PORT = process.env.PORT || 3001;

// 中间件
app.use(cors());
app.use(express.json());

// API路由
app.use('/api/cases', casesRouter);
app.use('/api/inquiry-points', inquiryRouter);

// Word文档导出路由
app.post('/api/cases/:id/export', async (req, res) => {
  try {
    const { id } = req.params;
    const db = (await import('./database/db.js')).getDatabase();
    
    // 获取案件信息
    const caseResult = db.exec('SELECT * FROM cases WHERE id = ?', [id]);
    if (!caseResult.length || !caseResult[0].values.length) {
      return res.status(404).json({ error: '案件不存在' });
    }
    const caseData = caseResult[0].values[0];
    const caseColumns = caseResult[0].columns;
    const caseObj: any = {};
    caseColumns.forEach((col, idx) => {
      caseObj[col] = caseData[idx];
    });

    // 获取被询问人信息
    const intervieweeResult = db.exec('SELECT * FROM interviewees WHERE case_id = ?', [id]);
    const interviewee = intervieweeResult.length && intervieweeResult[0].values.length ? 
      intervieweeResult[0].values[0] : null;
    const intervieweeColumns = intervieweeResult.length ? intervieweeResult[0].columns : [];
    let intervieweeObj: any = null;
    if (interviewee) {
      intervieweeObj = {};
      intervieweeColumns.forEach((col, idx) => {
        intervieweeObj[col] = interviewee[idx];
      });
    }

    // 获取人员信息
    const personnelResult = db.exec('SELECT * FROM personnel WHERE case_id = ?', [id]);
    const personnel: any[] = [];
    if (personnelResult.length) {
      const personnelColumns = personnelResult[0].columns;
      personnelResult[0].values.forEach((row: any[]) => {
        const person: any = {};
        personnelColumns.forEach((col, idx) => {
          person[col] = row[idx];
        });
        personnel.push(person);
      });
    }

    // 获取笔录内容
    const recordResult = db.exec('SELECT * FROM record_contents WHERE case_id = ?', [id]);
    const recordContent = recordResult.length && recordResult[0].values.length ? 
      recordResult[0].values[0] : null;
    const recordColumns = recordResult.length ? recordResult[0].columns : [];
    let recordObj: any = null;
    if (recordContent) {
      recordObj = {};
      recordColumns.forEach((col, idx) => {
        recordObj[col] = recordContent[idx];
      });
    }

    // 生成Word文档
    const docx = await import('docx');
    const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType } = docx;

    // 准备数据
    const inquirer1 = personnel.find((p: any) => p.type === 'inquirer1');
    const inquirer2 = personnel.find((p: any) => p.type === 'inquirer2');
    const recorder = personnel.find((p: any) => p.type === 'recorder');
    const agent = personnel.find((p: any) => p.type === 'agent');
    const bystander = personnel.find((p: any) => p.type === 'bystander');

    const procedureNotice = recordObj?.procedure_notice || '';
    const qaItems = recordObj?.qa_items ? JSON.parse(recordObj.qa_items) : [];
    const remarks = recordObj?.remarks || '';
    const confirmText = recordObj?.confirm_text || '';

    // 创建表格的辅助函数
    const createTable = (rows: any[]) => {
      return new Table({
        rows: rows.map(row => new TableRow({
          children: row.map((cell: string) => new TableCell({
            children: [new Paragraph({
              children: [new TextRun({ text: cell || '', size: 24 })],
              alignment: AlignmentType.CENTER
            })],
            margins: {
              top: 100,
              bottom: 100,
              left: 100,
              right: 100
            }
          }))
        })),
        width: { size: 100, type: WidthType.PERCENTAGE }
      });
    };

    const children: any[] = [];

    // 标题
    children.push(
      new Paragraph({
        children: [new TextRun({ text: `${caseObj.bureau_name}`, bold: true, size: 32 })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 }
      }),
      new Paragraph({
        children: [new TextRun({ text: '询  问  笔  录', bold: true, size: 36 })],
        alignment: AlignmentType.CENTER,
        spacing: { after: 400 }
      })
    );

    // 基本信息表格
    children.push(
      createTable([
        ['案件编号', caseObj.case_number || '', '案    由', caseObj.cause],
        ['案件名称', caseObj.case_name, '', '']
      ]),
      new Paragraph({ spacing: { after: 200 } })
    );

    children.push(
      createTable([
        ['询问时间', `${caseObj.inquiry_start_time} 至 ${caseObj.inquiry_end_time}`, '', ''],
        ['询问地点', caseObj.location, '', '']
      ]),
      new Paragraph({ spacing: { after: 200 } })
    );

    // 询问人和记录人
    children.push(
      createTable([
        ['询问人', inquirer1?.name || '', '执法证号', inquirer1?.certificate_number || ''],
        ['询问人', inquirer2?.name || '', '执法证号', inquirer2?.certificate_number || ''],
        ['记录人', recorder?.name || '', '执法证号', recorder?.certificate_number || '']
      ]),
      new Paragraph({ spacing: { after: 200 } })
    );

    // 被询问人信息
    if (intervieweeObj) {
      children.push(
        createTable([
          ['被询问人姓名', intervieweeObj.name, '性    别', intervieweeObj.gender || ''],
          ['民    族', intervieweeObj.ethnicity || '', '年    龄', intervieweeObj.age?.toString() || ''],
          ['证件类型', intervieweeObj.id_card_type || '', '证件号码', intervieweeObj.id_card_number || ''],
          ['住    址', intervieweeObj.address || '', '', ''],
          ['经营地址', intervieweeObj.business_address || '', '', ''],
          ['联系电话', intervieweeObj.phone || '', '', '']
        ]),
        new Paragraph({ spacing: { after: 200 } })
      );
    }

    // 委托代理人和在场人
    if (agent || bystander) {
      const agentRow = agent ? ['委托代理人', agent.name, '证件号码', agent.certificate_number || ''] : ['', '', '', ''];
      const bystanderRow = bystander ? ['在 场  人', bystander.name, '身份证号', bystander.certificate_number || ''] : ['', '', '', ''];
      children.push(
        createTable([agentRow, bystanderRow]),
        new Paragraph({ spacing: { after: 300 } })
      );
    }

    // 正文标题
    children.push(
      new Paragraph({
        children: [new TextRun({ text: '正    文', bold: true, size: 28 })],
        spacing: { before: 300, after: 200 }
      })
    );

    // 执法程序告知
    children.push(
      new Paragraph({
        children: [new TextRun({ text: '一、执法程序告知', bold: true, size: 24 })],
        spacing: { before: 200, after: 100 }
      })
    );

    const noticeLines = procedureNotice.split('\n');
    noticeLines.forEach(line => {
      if (line.trim()) {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: line.trim(), size: 24 })],
            indent: { firstLine: 480 }
          })
        );
      }
    });

    children.push(
      new Paragraph({
        children: [new TextRun({ text: '二、案件事实询问', bold: true, size: 24 })],
        spacing: { before: 300, after: 200 }
      })
    );

    // 问答内容
    if (qaItems.length > 0) {
      qaItems.forEach((item: any) => {
        children.push(
          new Paragraph({
            children: [new TextRun({ text: `问：${item.question}`, size: 24 })],
            indent: { firstLine: 480 },
            spacing: { after: 100 }
          }),
          new Paragraph({
            children: [new TextRun({ text: `答：${item.answer}`, size: 24 })],
            indent: { firstLine: 480 },
            spacing: { after: 200 }
          })
        );
      });
    }

    // 核对确认
    children.push(
      new Paragraph({
        children: [new TextRun({ text: '三、核对确认', bold: true, size: 24 })],
        spacing: { before: 300, after: 100 }
      }),
      new Paragraph({
        children: [new TextRun({ text: confirmText, size: 24 })],
        indent: { firstLine: 480 },
        spacing: { after: 300 }
      })
    );

    // 签名栏
    children.push(
      new Paragraph({
        children: [new TextRun({ text: '四、签名确认', bold: true, size: 24 })],
        spacing: { before: 300, after: 200 }
      })
    );

    const signatureRows = [
      ['被询问人签名：', '________________', '日期：', '年  月  日']
    ];
    if (agent) {
      signatureRows.push(['委托代理人签名：', '________________', '日期：', '年  月  日']);
    }
    if (bystander) {
      signatureRows.push(['在 场 人签名：', '________________', '日期：', '年  月  日']);
    }
    signatureRows.push(
      ['询问人签名：', inquirer1?.name || '________________', '执法证号：', inquirer1?.certificate_number || ''],
      ['询问人签名：', inquirer2?.name || '________________', '执法证号：', inquirer2?.certificate_number || ''],
      ['记 录 人签名：', recorder?.name || '________________', '执法证号：', recorder?.certificate_number || '']
    );

    children.push(
      createTable(signatureRows),
      new Paragraph({ spacing: { after: 200 } })
    );

    // 备注
    if (remarks) {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: '备    注', bold: true, size: 24 })],
          spacing: { before: 300, after: 100 }
        }),
        new Paragraph({
          children: [new TextRun({ text: remarks, size: 24 })],
          indent: { firstLine: 480 }
        })
      );
    }

    // 创建文档
    const doc = new Document({
      sections: [{
        properties: {
          page: {
            margin: {
              top: 1440,
              right: 1440,
              bottom: 1440,
              left: 1440
            }
          }
        },
        children: children
      }]
    });

    const buffer = await Packer.toBuffer(doc);

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename=询问笔录_${caseObj.case_number || caseObj.id}.docx`);
    res.send(buffer);
  } catch (error) {
    console.error('导出失败:', error);
    res.status(500).json({ error: '导出失败' });
  }
});

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});
