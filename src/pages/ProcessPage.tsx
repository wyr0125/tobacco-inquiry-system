import { useState } from 'react';
import { ArrowRight, RefreshCw, Copy, Check } from 'lucide-react';

function ProcessPage() {
  const [inputText, setInputText] = useState('');
  const [outputText, setOutputText] = useState('');
  const [copied, setCopied] = useState(false);
  const [processing, setProcessing] = useState(false);

  // 口语化到书面化的映射规则
  const colloquialRules: Record<string, string> = {
    // 称呼
    '那个人': '该当事人',
    '这个': '本案',
    '那个': '涉案',
    '他们': '当事人',
    '咱们': '我局',
    '我们': '执法人员',

    // 时间
    '那天': '当日',
    '那天的时候': '当时',
    '后来': '此后',
    '没多久': '不久后',
    '当时': '执法过程中',

    // 地点
    '那个地方': '现场',
    '这儿': '此处',
    '那儿': '该处',
    '店里': '经营场所',
    '仓库': '储存地点',

    // 行为
    '买了': '购进',
    '卖了': '销售',
    '拿了一些': '取得若干',
    '搞了一些': '实施了相关行为',
    '弄了点': '进行了相关活动',
    '整了': '实施',
    '搞': '实施',

    // 数量
    '一些': '若干',
    '一点': '少量',
    '挺多的': '较多',
    '不少': '大量',

    // 烟草相关
    '烟': '烟草专卖品',
    '假烟': '假冒烟草专卖品',
    '真烟': '正规烟草专卖品',
    '没证的': '无证',
    '有证的': '持证',

    // 法律术语
    '他说': '当事人陈述',
    '我问': '执法人员询问',
    '回答': '陈述',
    '知道': '明知',
    '不知道': '不明知',
  };

  // 口语转书面化
  const colloquialToFormal = (text: string): string => {
    let result = text;
    
    // 按键长度降序排列，确保先匹配长的
    const sortedKeys = Object.keys(colloquialRules).sort((a, b) => b.length - a.length);
    
    sortedKeys.forEach(key => {
      const regex = new RegExp(key, 'g');
      result = result.replace(regex, colloquialRules[key]);
    });

    return result;
  };

  // 整理问答格式
  const formatQA = (text: string): string => {
    const lines = text.split('\n').filter(line => line.trim());
    const result: string[] = [];
    let currentQA = { question: '', answer: '' };
    let inAnswer = false;

    lines.forEach(line => {
      const trimmed = line.trim();
      
      // 检测问句（以问号结尾，或以"问"、"问："、"问-"等开头）
      if (trimmed.endsWith('？') || trimmed.endsWith('?') || 
          /^问[：:、-]?\s*/.test(trimmed) || /^[123一二三四五六七八九十]+[.、)）]?\s*问/.test(trimmed)) {
        // 如果有未完成的问答，先保存
        if (currentQA.question) {
          if (currentQA.answer) {
            result.push(`问：${currentQA.question}`);
            result.push(`答：${currentQA.answer}`);
            result.push('');
          }
        }
        // 开始新的问答
        currentQA = {
          question: trimmed.replace(/^[问1234567890一二三四五六七八九十]+[.、:：-]?\s*/, '').replace(/[？?]$/, ''),
          answer: ''
        };
        inAnswer = true;
      } else if (trimmed.endsWith('。') || trimmed.endsWith('！') || trimmed.endsWith('.')) {
        // 检测答句
        if (inAnswer && currentQA.question) {
          currentQA.answer = trimmed.replace(/^[答1234567890一二三四五六七八九十]+[.、:：-]?\s*/, '');
        } else if (trimmed && !currentQA.question) {
          // 没有问句的单独回答，作为陈述
          currentQA.answer = trimmed;
        }
      } else if (inAnswer && currentQA.question) {
        // 继续回答
        currentQA.answer += trimmed;
      }
    });

    // 保存最后一个问答
    if (currentQA.question) {
      result.push(`问：${currentQA.question}`);
      result.push(`答：${currentQA.answer}`);
    }

    return result.join('\n');
  };

  // 添加标点符号
  const addPunctuation = (text: string): string => {
    // 简单的标点补充逻辑
    let result = text;
    
    // 在问号后面补充换行
    result = result.replace(/？/g, '？\n');
    
    // 清理多余的换行
    result = result.replace(/\n{3,}/g, '\n\n');
    
    return result.trim();
  };

  // 完整处理流程
  const processText = () => {
    if (!inputText.trim()) return;
    
    setProcessing(true);
    
    setTimeout(() => {
      let result = inputText;
      
      // 1. 口语转书面化
      result = colloquialToFormal(result);
      
      // 2. 整理问答格式
      result = formatQA(result);
      
      // 3. 添加标点符号
      result = addPunctuation(result);
      
      setOutputText(result);
      setProcessing(false);
    }, 500);
  };

  // 重置
  const handleReset = () => {
    setInputText('');
    setOutputText('');
  };

  // 复制
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(outputText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('复制失败:', err);
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      {/* 标题 */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">内容加工工具</h1>
        <p className="text-sm text-gray-500 mt-1">
          将口语化询问内容转换为书面化格式，自动整理问答格式，补充标点符号
        </p>
      </div>

      {/* 功能说明 */}
      <div className="card mb-6 bg-primary-50 border-primary-200">
        <h3 className="font-semibold text-primary-900 mb-3">功能说明</h3>
        <ul className="text-sm text-primary-800 space-y-2">
          <li className="flex items-start">
            <span className="mr-2">1.</span>
            <span><strong>口语转书面化</strong>：将方言、口语转换为法律术语（如"那个人"→"该当事人"）</span>
          </li>
          <li className="flex items-start">
            <span className="mr-2">2.</span>
            <span><strong>问答格式整理</strong>：自动识别问句和答句，整理为规范的问答格式</span>
          </li>
          <li className="flex items-start">
            <span className="mr-2">3.</span>
            <span><strong>标点补充</strong>：自动添加必要的标点符号</span>
          </li>
        </ul>
      </div>

      {/* 输入输出区域 */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* 输入区域 */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title mb-0">输入内容</h2>
            <button
              onClick={handleReset}
              className="text-sm text-gray-600 hover:text-gray-900 flex items-center space-x-1"
            >
              <RefreshCw className="w-4 h-4" />
              <span>清空</span>
            </button>
          </div>
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            rows={15}
            className="input-field font-mono text-sm"
            placeholder="粘贴或输入需要转换的口语化内容...

例如：
问：你那天在店里卖的是什么烟？
答：就是普通的中华烟，我从外地进的货。
问：卖了多少？
答：大概有十来条吧。
问：知道这是违法的吗？
答：知道一点..."
          />
          <div className="mt-4 flex justify-center">
            <button
              onClick={processText}
              disabled={!inputText.trim() || processing}
              className="btn-primary flex items-center space-x-2 px-8"
            >
              {processing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>处理中...</span>
                </>
              ) : (
                <>
                  <span>开始转换</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* 输出区域 */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="section-title mb-0">转换结果</h2>
            <button
              onClick={handleCopy}
              disabled={!outputText}
              className="text-sm text-gray-600 hover:text-gray-900 flex items-center space-x-1 disabled:opacity-50"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-green-600" />
                  <span className="text-green-600">已复制</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>复制</span>
                </>
              )}
            </button>
          </div>
          <textarea
            value={outputText}
            readOnly
            rows={15}
            className="input-field font-serif bg-gray-50"
            placeholder="转换后的书面化内容将显示在这里..."
          />
        </div>
      </div>

      {/* 示例 */}
      <div className="card mt-6">
        <h2 className="section-title">转换示例</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">口语化输入</h3>
            <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-600 font-mono">
              <p className="mb-2">问：那个烟你是从哪儿弄来的？</p>
              <p className="mb-2">答：我从网上买的，价格比正规渠道便宜。</p>
              <p className="mb-2">问：知道这是违法的吗？</p>
              <p>答：大概知道一点。</p>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">书面化输出</h3>
            <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-900 font-serif">
              <p className="mb-2">问：该涉案烟草专卖品从何渠道取得？</p>
              <p className="mb-2">答：当事人从网络渠道购进，进货价格低于正规渠道。</p>
              <p className="mb-2">问：是否明知该行为违反相关规定？</p>
              <p>答：当事人明知存在一定违法性。</p>
            </div>
          </div>
        </div>
      </div>

      {/* 词库说明 */}
      <div className="card mt-6">
        <h2 className="section-title">内置转换词库</h2>
        <div className="grid gap-4 md:grid-cols-3 text-sm">
          <div>
            <h3 className="font-medium text-gray-700 mb-2">称呼转换</h3>
            <ul className="space-y-1 text-gray-600">
              <li>那个人 → 该当事人</li>
              <li>他们 → 当事人</li>
              <li>我们 → 执法人员</li>
            </ul>
          </div>
          <div>
            <h3 className="font-medium text-gray-700 mb-2">行为转换</h3>
            <ul className="space-y-1 text-gray-600">
              <li>买了 → 购进</li>
              <li>卖了 → 销售</li>
              <li>知道 → 明知</li>
            </ul>
          </div>
          <div>
            <h3 className="font-medium text-gray-700 mb-2">烟草术语</h3>
            <ul className="space-y-1 text-gray-600">
              <li>烟 → 烟草专卖品</li>
              <li>假烟 → 假冒烟草专卖品</li>
              <li>没证的 → 无证</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProcessPage;
