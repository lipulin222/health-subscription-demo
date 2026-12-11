/* =============================================================================
   体重管理 · 减重用药适应性评估（weight-management/Medication-eligibility-assessment）
   -----------------------------------------------------------------------------
   v4 问卷内容按 2026-12-11 新版首诊问卷替换（12 题）：
     · 性别 / 年龄 / 身高体重（BMI 自动算）/ 腰围（可填「不清楚」）/
       过去一年体重变化 / 体重管理挑战（多选）/ 运动习惯 / 饮食习惯（多选）/
       最希望改善 / 目前或曾经的身体情况（多选，含「以上都没有」）/
       髓样癌·MEN2 家族史 / 开放补充
     · 「多囊卵巢综合征 / 妊娠期糖尿病」选项仅女性显示；男性不渲染该选项
     · 「以上都没有」与其他选项互斥；挑战、目标、补充题的「其他」可写补充说明
     · 腰围一题两选一：点「不清楚 / 没有测量过」，或在输入框填具体数值
     · 安全题（未满 18 岁 / 髓样癌·MEN2 / 胰腺炎 / 严重胃肠疾病）
       不在问卷里单独截停：命中后照常走完 汇总 → 提交 → 报告 流程，
       由评估报告页按「不适应」分支呈现（disp 强制为 adapt，
       命中原因写入 zz:assessResult.risk 供报告页取用）
     · 结果分支映射（写入 zz:assessResult.disp，报告页消费）：
         BMI < 24 → adapt（无适应症）
         命中慢病合并症 → chronic（线下优先提示由报告承载）
         其余 → normal
     · 反复反弹不设门槛（医生意见：暂不作为分流条件）

   通用结构（沿用）：
     ⓪ 分流：?state=new 新客全部重填；老客（缺省 / state=old）先确认健康档案，
       档案覆盖的题（性别/年龄/身高体重/确诊疾病）不再重复作答
     ① 一屏一题 + 进度条：单选点中即自动跳题；已答题目可返回修改
     ③ 安全题不再截停，全部答完走报告页「不适应」分支
     ④ 提交前汇总页（逐题可改，档案带入的标「档案」）→ 中转页 → 评估报告
   定位：购前入口页——全篇只做「值不值得往下走」的初步判断，不下诊断、不开处方。
   ============================================================================= */
(function () {
  'use strict';

  /* ===================== 1. 入口 ===================== */
  /* 亲友分享链路：?guest=1 由评估报告「推荐给亲友做评估」带入——
     后台为其建临时档案（临时 UIN），报告页的登录保存/用药方案拦截按此标记生效 */
  var isGuest = /(^|[?&])guest=1(&|$)/.test(location.search);
  var PLAN_URL = '../Assessment-report/index.html' + (isGuest ? '?guest=1' : '');
  var HOME_URL = '../../online-service.html';

  var TITLE_QUIZ = '体重管理状况评估';
  var TITLE_REVIEW = '确认提交内容';
  var TITLE_SUBMIT = '正在生成评估报告';

  /* 分流：?state=new 新客（全部重填）；缺省（或 state=old）老客 —— 与 portal 首页的默认状态一致 */
  var isNew = /(^|[?&])state=new(&|$)/.test(location.search);

  /* ===================== 2. 题目（v4 · 12 题，按 2026-12-11 新版首诊问卷） =====================
     · excl=1：该题「以上都没有」与其他选项互斥
     · oth=1：该题含「其他」，选中后出现补充说明输入框（单选/多选都适用）
     · fopt：仅女性显示的选项（男性不渲染）
     · type：s 单选 / m 多选 / num 单个数字 / n 身高体重 / waist 腰围 / o 开放题       */
  var Q = [
    { t: '你的性别是？', k: 'sex', type: 's', o: ['男', '女'] },
    { t: '你的年龄是？', k: 'age', type: 'num', unit: '岁', risk: 1 },
    { t: '你的身高和当前体重分别是多少？', k: 'size', type: 'n' },
    { t: '你的腰围大约是多少？', k: 'waist', type: 'waist' },
    { t: '过去一年，你的体重有什么变化？', k: 'trend', type: 's',
      o: ['基本稳定', '略有增长', '明显增加', '有所下降', '反复波动，减了又长'] },
    { t: '你在体重管理过程中的挑战有哪些？', k: 'challenge', type: 'm', oth: 1,
      o: ['饮食习惯不好', '缺少运动', '工作压力大', '睡眠不足', '生病或手术后',
        '服用某些药物（如激素类、情绪类药物）', '怀孕 / 产后 / 更年期', '遗传 / 家族因素', '其他'] },
    { t: '你平时的运动习惯是？', k: 'exercise', type: 's',
      o: ['几乎不运动', '偶尔运动，想起来才会动一动', '每周运动 1～2 次', '每周运动 3 次及以上'] },
    { t: '你的日常饮食习惯更接近哪一种？', k: 'diet', type: 'm',
      o: ['经常外卖、外食', '偏爱高油、高糖食物', '饮食不规律', '容易吃多，经常吃到很饱',
        '饮食比较清淡，营养相对均衡'] },
    { t: '你目前最希望改善的是什么？', k: 'goal', type: 's', oth: 1,
      o: ['改善健康指标（血糖 / 血脂 / 血压等）', '减轻关节疼痛', '改善精力，提高体能',
        '追求好身材，穿衣服好看', '改善睡眠质量、打鼾、睡眠呼吸暂停综合症', '其他'] },
    { t: '你现在或曾经是否有过以下情况？', k: 'meta', type: 'm', excl: 1, risk: 1,
      fopt: ['多囊卵巢综合征 / 妊娠期糖尿病'],
      o: ['高血压 / 血压偏高', '糖尿病 / 血糖偏高', '高血脂 / 血脂偏高', '痛风 / 尿酸偏高',
        '脂肪肝', '冠心病 / 心脏病 / 中风', '睡眠呼吸暂停综合征（睡觉憋气）',
        '胃食管反流（烧心）', '多囊卵巢综合征 / 妊娠期糖尿病', '胰腺炎', '胆结石或胆囊炎',
        '严重胃肠疾病（如胃轻瘫、炎症性肠病、长期严重呕吐或腹泻）', '严重肾脏疾病',
        '进食障碍（暴食、催吐、过度节食）', '以上都没有'] },
    { t: '你或你的直系亲属，是否被诊断过甲状腺髓样癌或 2 型多发性内分泌腺瘤病？', k: 'meno', type: 's', risk: 1,
      o: ['有', '没有'] },
    { t: '你还有什么想补充的', k: 'open', type: 'o',
      ph: '如果有既往减重经历、对治疗的期望与顾虑、过敏史、贫血、甲状腺问题，或其他想让医生知道的情况，都可以写在这里。' }
  ];

  var NONE = '以上都没有';
  var WAIST_NONE = '不清楚 / 没有测量过';

  /* ===================== 3. 状态 ===================== */
  var ans = [];          /* 每题答案：单选存字符串，多选存数组 */
  var cur = 0;
  var start = 0;
  var h = 0, w = 0;      /* 身高 cm / 体重 kg */
  var mode = 'quiz';     /* profile | quiz | review | submitting */
  var subStep = 0;
  var subTimer = null;
  var editF = null;
  var reviewFix = false;
  var sizeTouched = false;

  var ICON_BOX = '<svg class="opt__chk" viewBox="0 0 24 24" fill="none"><path d="M5 12.5l4.5 4.5L19 7" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_PEN = '<svg viewBox="0 0 24 24" fill="none"><path d="M4 20h4L18.5 9.5a2.83 2.83 0 0 0-4-4L4 16v4Z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M13.5 6.5 17.5 10.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  var ICON_RECORD_EDIT = '<svg aria-hidden="true" viewBox="0 0 14 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="M9.7 2.3l2 2L4.9 11.1l-2.7.7.7-2.7z"/><path d="M1.5 14.7h11"/></svg>';
  var ICON_OK = '<svg viewBox="0 0 24 24" fill="none"><path d="M5 12.5 9.5 17 19 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var ICON_NO = '<svg viewBox="0 0 24 24" fill="none"><path d="M6 6 18 18M18 6 6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';

  var view = null;
  var bar = null;
  var prog = null;

  /* ===================== 4. 工具 ===================== */
  var esc = ZZ.esc;

  function idx(k) { return Quiz.idx(Q, k); }

  function bmi() {
    if (h > 0 && w > 0) return (w / Math.pow(h / 100, 2)).toFixed(1);
    return '';
  }

  /* 性别：已答取答案，未答取档案（新客题序保证性别最先答） */
  function sex() { return ans[idx('sex')] || USER.sex || '女'; }

  /* 「其他」补充说明的存取：多选数组里以「其他：说明」/「其他」两种形式存在，
     单选则直接存字符串「其他：说明」/「其他」 */
  function otherText(v) {
    if (Array.isArray(v)) {
      for (var i = 0; i < v.length; i++) {
        if (v[i].indexOf('其他：') === 0) return v[i].slice(3);
      }
      return '';
    }
    if (typeof v === 'string' && v.indexOf('其他：') === 0) return v.slice(3);
    return '';
  }

  function hasOther(v) {
    if (Array.isArray(v)) return v.indexOf('其他') > -1 || otherText(v) !== '';
    return typeof v === 'string' && v.indexOf('其他') === 0;
  }

  function setOtherText(k, text) {
    var i = idx(k);
    var v = ans[i];
    var val = text ? '其他：' + text : '其他';
    if (!Array.isArray(v)) { ans[i] = val; return; }
    var out = [];
    for (var j = 0; j < v.length; j++) {
      if (v[j] !== '其他' && v[j].indexOf('其他：') !== 0) out.push(v[j]);
    }
    out.push(val);
    ans[i] = out;
  }

  /* ③ 安全题判定（按医疗团队文档「确认二」+ 医生意见）
     不再在问卷里截停：命中时结果仍走报告页，disp 强制 adapt（不适应），
     命中原因随 zz:assessResult.risk 一并交给报告页 */
  var DETAIL = {
    age: '你未满 18 岁。线上不提供未成年人药物减重，建议到线下儿童内分泌科评估。',
    meno: '你或你的直系亲属有甲状腺髓样癌 / MEN2 相关病史。这类情况下不适合线上药物减重。',
    pancrea: '你有胰腺炎病史，用药有复发风险，不建议线上药物治疗。',
    gut: '你提到有严重胃肠疾病（如胃轻瘫、炎症性肠病、长期严重呕吐或腹泻）。这种情况线上不提供药物治疗，建议先到线下消化科评估。'
  };

  function riskCheck() {
    var i, n, list, j, v;

    i = idx('age');
    n = parseInt(ans[i], 10);
    if (n > 0 && n < 18) return { hit: true, i: i, reason: '未满 18 岁', detail: DETAIL.age };

    i = idx('meno');
    if (ans[i] === '有') return { hit: true, i: i, reason: '甲状腺髓样癌 / MEN2 家族史', detail: DETAIL.meno };

    i = idx('meta');
    list = ans[i];
    if (list) {
      for (j = 0; j < list.length; j++) {
        v = list[j];
        if (v.indexOf('胰腺炎') > -1) return { hit: true, i: i, reason: '胰腺炎病史', detail: DETAIL.pancrea };
        if (v.indexOf('严重胃肠疾病') > -1) return { hit: true, i: i, reason: '严重胃肠疾病', detail: DETAIL.gut };
      }
    }

    return { hit: false, i: -1, reason: '', detail: '' };
  }

  var toast = ZZ.toast;
  var setTitle = ZZ.setTitle;

  /* ===================== 5.1 老客确认档案（Demo 数据模拟健康档案接口） ===================== */
  var USER = {
    name: '李蔓',
    city: '上海',
    age: 32,
    sex: '女',
    height: 162,
    weight: 71.6,
    conditions: ['轻度脂肪肝']
  };

  var FIELDS = [
    { f: 'name', k: '姓名',
      get: function () { return USER.name; },
      save: function (v) { if (v[0]) USER.name = v[0]; } },
    { f: 'city', k: '定居城市',
      get: function () { return USER.city; },
      save: function (v) { if (v[0]) USER.city = v[0]; } },
    { f: 'age', k: '年龄', num: 1, unit: '岁',
      get: function () { return USER.age + ' 岁'; },
      raw: function () { return USER.age; },
      save: function (v) { var n = parseInt(v[0], 10); if (n > 0) USER.age = n; } },
    { f: 'sex', k: '性别', pick: ['女', '男'],
      get: function () { return USER.sex; },
      save: function (v) { if (v[0]) USER.sex = v[0]; } },
    { f: 'height', k: '身高', num: 1, unit: 'cm',
      get: function () { return USER.height + ' cm'; },
      raw: function () { return USER.height; },
      save: function (v) {
        var n = parseFloat(v[0]);
        if (n > 0) { USER.height = n; h = n; }
      } },
    { f: 'weight', k: '体重', num: 1, unit: 'kg',
      get: function () { return USER.weight + ' kg'; },
      raw: function () { return USER.weight; },
      save: function (v) {
        var n = parseFloat(v[0]);
        if (n > 0) { USER.weight = n; w = n; }
      } },
    { f: 'bmi', k: 'BMI',
      get: function () { return bmi() + ' kg/m²'; } },
    { f: 'cond', k: '基础病',
      get: function () { return USER.conditions.length ? USER.conditions.join('、') : '无'; },
      raw: function () { return USER.conditions.join('、'); },
      save: function (v) { USER.conditions = v[0] ? v[0].split(/[、,，\s]+/).filter(Boolean) : []; } }
  ];

  function fieldOf(f) {
    for (var i = 0; i < FIELDS.length; i++) { if (FIELDS[i].f === f) return FIELDS[i]; }
    return null;
  }

  function rowEdit(fd) {
    var ctrl = '';
    if (fd.pick) {
      ctrl = '<select class="info__in" id="edIn">' + fd.pick.map(function (o) {
        return '<option' + (o === USER.sex ? ' selected' : '') + '>' + esc(o) + '</option>';
      }).join('') + '</select>';
    } else {
      ctrl = '<input class="info__in" id="edIn" type="' + (fd.num ? 'number' : 'text') +
        '" inputmode="' + (fd.num ? 'numeric' : 'text') + '" value="' + esc(fd.raw ? fd.raw() : fd.get()) + '">' +
        (fd.unit ? '<i class="info__u">' + esc(fd.unit) + '</i>' : '');
    }
    return '<div class="info__r is-editing">' +
      '<span class="info__k">' + esc(fd.k) + '</span>' +
      '<span class="info__c">' + ctrl + '</span>' +
      '<button class="info__ok" type="button" data-ok aria-label="保存' + esc(fd.k) + '">' + ICON_OK + '</button>' +
      '<button class="info__no" type="button" data-no aria-label="取消">' + ICON_NO + '</button>' +
      '</div>';
  }

  function rowView(fd) {
    var pen = (fd.f === 'bmi') ? ''
      : '<button class="info__ed" type="button" data-f="' + fd.f + '" aria-label="修改' + esc(fd.k) + '">' + ICON_PEN + '</button>';
    return '<div class="info__r">' +
      '<span class="info__k">' + esc(fd.k) + '</span>' +
      '<span class="info__v">' + esc(fd.get()) + '</span>' + pen +
      '</div>';
  }

  function profileHtml() {
    var rows = '';
    for (var i = 0; i < FIELDS.length; i++) {
      rows += (editF === FIELDS[i].f) ? rowEdit(FIELDS[i]) : rowView(FIELDS[i]);
    }
    return '' +
      '<section class="qb card">' +
      '<h1 class="qb__t">确认你的信息</h1>' +
      '<p class="qb__s">以下来自你在卓正登记的历史信息。</p>' +
      '<div class="info">' + rows + '</div>' +
      '</section>';
  }

  function renderProfile() {
    mode = 'profile';
    setTitle(TITLE_QUIZ);
    if (prog) { prog.hidden = true; prog.innerHTML = ''; }
    view.innerHTML = profileHtml();
    renderBar();
    view.scrollTop = 0;
    if (editF) {
      var f = view.querySelector('#edIn') || view.querySelector('.info__in');
      if (f) f.focus();
    }
  }

  function bindView() {
    if (!view) return;
    view.addEventListener('click', function (e) {
      var pen = e.target.closest('[data-f]');
      if (pen) { editF = pen.getAttribute('data-f'); renderProfile(); return; }
      if (e.target.closest('[data-ok]')) { saveEdit(); return; }
      if (e.target.closest('[data-no]')) { editF = null; renderProfile(); return; }

      var rv = e.target.closest('[data-rv]');
      if (rv) {
        reviewFix = true;
        mode = 'quiz';
        setTitle(TITLE_QUIZ);
        goTo(parseInt(rv.getAttribute('data-rv'), 10));
        return;
      }
    });
    view.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      if (e.target && e.target.classList && e.target.classList.contains('info__in') && editF) {
        e.preventDefault();
        saveEdit();
      }
    });
  }

  function saveEdit() {
    var fd = fieldOf(editF);
    if (!fd) { editF = null; renderProfile(); return; }
    var el = view.querySelector('#edIn');
    fd.save([el ? el.value : '']);
    editF = null;
    renderProfile();
  }

  /* 档案里的基础病写法（如「轻度脂肪肝」）映射到第 10 题的选项文案，
     对不上的原样保留，答到该题时用户可自行增减 */
  function profileConditions() {
    var q = Q[idx('meta')];
    var out = [];
    for (var i = 0; i < USER.conditions.length; i++) {
      var c = USER.conditions[i];
      var hit = '';
      for (var j = 0; j < q.o.length; j++) {
        if (q.o[j].indexOf(c) > -1 || c.indexOf(q.o[j]) > -1) { hit = q.o[j]; break; }
      }
      out.push(hit || c);
    }
    return out;
  }

  /* 老客确认档案 → 跳过档案已覆盖的题（性别/年龄/身高体重），从「腰围」继续。
     档案「基础病」带入第 10 题（身体情况）的答案，用户答到该题时可在原答案上增减；
     没有基础病按「以上都没有」处理 */
  function startFromProfile() {
    mode = 'quiz';
    ans[idx('meta')] = (USER.conditions && USER.conditions.length)
      ? profileConditions()
      : [NONE];
    start = idx('waist');
    if (start < 0) start = 0;
    goTo(start);
  }

  /* ===================== 5.2 提交前汇总 ===================== */
  /* 是否已作答（腰围一题两选一：点「不清楚」或填数字） */
  function answeredAt(i) {
    var q = Q[i];
    var a = ans[i];
    if (q.type === 'waist') return a === WAIST_NONE || !!(a && parseFloat(a) > 0);
    return Quiz.answered(q, i, ans);
  }

  function reviewVal(i) {
    var q = Q[i];
    var a = ans[i];
    if (q.type === 'm') { if (a && a.length) return a.join('、'); }
    else if (q.type === 'n') { if (h && w) return h + ' cm / ' + w + ' kg'; }
    else if (q.type === 'num') { if (a && parseFloat(a) > 0) return a + ' ' + (q.unit || ''); }
    else if (q.type === 'waist') {
      if (a === WAIST_NONE) return WAIST_NONE;
      if (a && parseFloat(a) > 0) return a + ' cm';
    }
    else if (typeof a === 'string' && a) return a;

    if (i < start) {
      if (q.k === 'sex') return USER.sex;
      if (q.k === 'age') return USER.age + ' 岁';
      if (q.k === 'size') return USER.height + ' cm / ' + USER.weight + ' kg';
    }
    return '';
  }

  function reviewHtml() {
    var rows = '';
    for (var i = 0; i < Q.length; i++) {
      var q = Q[i];
      var v = reviewVal(i);
      var tag = '';
      rows += '<div class="rv__r">' +
        '<span class="rv__b"><i class="rv__q">' + (i + 1) + '.' + esc(q.t) + '</i>' +
        '<b class="rv__v' + (v ? '' : ' is-empty') + '">' + esc(v || '未填写') + '</b></span>' +
        tag +
        '<button class="rv__ed" type="button" data-rv="' + i + '" aria-label="修改第 ' + (i + 1) + ' 题">' + ICON_RECORD_EDIT + '</button>' +
        '</div>';
    }
    rows += '<div class="rv__r rv__r--calc">' +
      '<span class="rv__b"><span class="rv__head"><span class="rv__n tnum">BMI</span>' +
      '<i class="rv__q">按身高体重自动计算</i></span>' +
      '<b class="rv__v">' + esc((bmi() || '—') + ' kg/m²') + '</b></span>' +
      '<em class="rv__src">自动计算</em></div>';

    return '' +
      '<section class="qb card">' +
      '<h1 class="qb__t">确认你提交的内容</h1>' +
      '<div class="rv">' + rows + '</div>' +
      '</section>';
  }

  function showReview() {
    collectOpen();
    mode = 'review';
    reviewFix = false;
    setTitle(TITLE_REVIEW);
    if (prog) { prog.hidden = true; prog.innerHTML = ''; }
    view.innerHTML = reviewHtml();
    renderBar();
    view.scrollTop = 0;
  }

  /* ===================== 5.2b 提交中转页 ===================== */
  var SUB_STEPS = isGuest ? [
    '已收到问卷',
    '正在创建临时健康档案',
    '正在生成评估报告'
  ] : [
    '已收到你的问卷',
    '正在核对用药安全',
    '正在生成你的评估报告'
  ];
  var SUB_GAP = 800;
  var SUB_TAIL = 600;

  function submittingHtml(done) {
    var rows = '';
    for (var i = 0; i < SUB_STEPS.length; i++) {
      var cls = i < done ? ' is-done' : (i === done ? ' is-on' : '');
      rows += '<div class="sub__r' + cls + '">' +
        '<span class="sub__d" aria-hidden="true"></span>' +
        '<span class="sub__t">' + esc(SUB_STEPS[i]) + '</span>' +
        '</div>';
    }
    var allDone = done >= SUB_STEPS.length;
    return '' +
      '<section class="qb card qb--submitting">' +
      '<div class="subintro">' +
      '<div class="subload' + (allDone ? ' is-done' : '') + '" aria-hidden="true"></div>' +
      '<h1 class="qb__t">正在生成你的评估报告</h1>' +
      '<p class="qb__s">我们正在整理你的问卷并匹配适合的方案，大约需要几秒。</p>' +
      '</div>' +
      '<div class="sub" aria-live="polite">' + rows + '</div>' +
      '</section>' +
      '<p class="foot">本页面会自动跳转。' + ZZ.CFG.DISC_FORM + '</p>';
  }

  /* 提交前把本次问卷结果交给报告页 / 套餐页（消费方读 height/weight/bmi 与 disp）。
     分支映射：
       安全题命中（未满18岁 / 髓样癌·MEN2 / 胰腺炎 / 严重胃肠疾病）
         → disp 强制 adapt，走报告页「不适应」分支；命中原因存 risk 字段
       BMI < 24 → adapt（无适应症）
       命中慢病合并症 → chronic（线下优先提示由报告承载）
       其余 → normal
       反复反弹不设门槛（医生意见），不再参与分流                                  */
  function resultDisp() {
    var b = parseFloat(bmi());
    var CHRONIC = ['高血压', '糖尿病', '高血脂', '脂肪肝', '痛风', '冠心病', '心脏病', '中风',
      '睡眠呼吸暂停', '关节炎', '胰腺炎', '胆结石', '视网膜病变', '肾脏疾病', '进食障碍',
      '胃食管反流', '抑郁症', '焦虑症', '多囊卵巢'];
    var metaList = ans[idx('meta')] || [];
    var i, j;
    if (b && b < 24) return 'adapt';
    for (i = 0; i < metaList.length; i++) {
      for (j = 0; j < CHRONIC.length; j++) {
        if (metaList[i].indexOf(CHRONIC[j]) > -1) return 'chronic';
      }
    }
    return 'normal';
  }

  function saveResult() {
    var risk = riskCheck();
    try {
      sessionStorage.setItem('zz:assessResult', JSON.stringify({
        at: Date.now(),
        height: h,
        weight: w,
        bmi: bmi(),
        waist: ans[idx('waist')] || '',
        sex: sex(),
        age: ans[idx('age')] || USER.age || '',
        trend: ans[idx('trend')] || '',
        challenge: ans[idx('challenge')] || [],
        exercise: ans[idx('exercise')] || '',
        diet: ans[idx('diet')] || [],
        meta: ans[idx('meta')] || [],
        goal: ans[idx('goal')] || '',
        open: ans[idx('open')] || '',
        /* 安全题命中：不在问卷截停，合入报告页「不适应」分支 */
        risk: risk.hit ? { reason: risk.reason, detail: risk.detail } : null,
        disp: risk.hit ? 'adapt' : resultDisp()
      }));
    } catch (e) { /* 隐私模式等场景静默失败，报告页走默认口径 */ }
  }

  function startSubmit() {
    collectOpen();
    saveResult();
    mode = 'submitting';
    subStep = 0;
    setTitle(TITLE_SUBMIT);
    if (prog) { prog.hidden = true; prog.innerHTML = ''; }
    view.innerHTML = submittingHtml(0);
    renderBar();
    view.scrollTop = 0;
    tickSubmit();
  }

  function tickSubmit() {
    clearTimeout(subTimer);
    if (subStep < SUB_STEPS.length) {
      subTimer = setTimeout(function () {
        if (mode !== 'submitting') return;
        subStep++;
        view.innerHTML = submittingHtml(subStep);
        tickSubmit();
      }, SUB_GAP);
      return;
    }
    subTimer = setTimeout(function () { location.href = PLAN_URL; }, SUB_TAIL);
  }

  /* ===================== 5.3 答题区渲染 ===================== */
  function questionnaireProfileHtml() {
    var gender = sex();
    var age = ans[idx('age')] || USER.age;
    var avatar = gender === '男' ? 'report-profile-avatar.png' : 'questionnaire-profile-female.png';
    return '<section class="quiz-person">' +
      '<img class="quiz-person__avatar" src="../../design-assets/' + avatar + '" width="23" height="23" alt="">' +
      '<div class="quiz-person__identity">' +
      '<span class="quiz-person__name">' + esc(USER.name) + '</span>' +
      '<span class="quiz-person__meta">' + esc(gender + ' ' + age + '岁') + '</span>' +
      '</div></section>';
  }

  function syncQuestionnaireProfile() {
    var meta = prog && prog.querySelector('.quiz-person__meta');
    if (meta) meta.textContent = sex() + ' ' + (ans[idx('age')] || USER.age) + '岁';
  }

  function renderProgress() {
    var total = Q.length - start;
    var step = cur - start + 1;
    return '' +
      '<section class="prog card">' +
      '<div class="prog__top">' +
      '<span class="prog__step">第 <b class="tnum">' + step + '</b> / ' + total + ' 题</span>' +
      '<span class="prog__hint">约 2–3 分钟</span>' +
      '</div>' +
      '<div class="prog__bar"><i style="width:' + (step / total * 100) + '%"></i></div>' +
      '</section>';
  }

  function renderMeasure() {
    return '' +
      '<div class="nums">' +
      '<label class="num"><span class="num__k">身高</span>' +
      '<input id="inH" type="number" inputmode="decimal" min="0" max="250" placeholder="请输入" value="' + (h || '') + '">' +
      '<span class="num__u">cm</span></label>' +
      '<label class="num"><span class="num__k">体重</span>' +
      '<input id="inW" type="number" inputmode="decimal" min="0" max="300" placeholder="请输入" value="' + (w || '') + '">' +
      '<span class="num__u">kg</span></label>' +
      '</div>' +
      '<div class="bmi' + (bmi() ? ' is-on' : '') + '" id="bmiBox">' +
      '<span>BMI</span><b class="tnum">' + (bmi() || '') + '</b><span>kg/m²</span>' +
      '</div>';
  }

  /* 单个数字输入题（年龄） */
  function renderNum1(q) {
    var v = typeof ans[cur] === 'string' ? ans[cur] : '';
    return '' +
      '<section class="qb card">' +
      '<h1 class="qb__t">' + esc(q.t) + '</h1>' +
      (q.s ? '<p class="qb__s">' + esc(q.s) + '</p>' : '') +
      '<div class="nums">' +
      '<label class="num"><span class="num__k">年龄</span>' +
      '<input id="inN1" type="number" inputmode="numeric" min="0" max="120" placeholder="请输入" value="' + esc(v) + '">' +
      '<span class="num__u">' + esc(q.unit || '岁') + '</span></label>' +
      '</div>' +
      '</section>';
  }

  /* 腰围题（type 'waist'）：点「不清楚 / 没有测量过」，或直接填具体数值 */
  function renderWaist(q) {
    var a = typeof ans[cur] === 'string' ? ans[cur] : '';
    var none = a === WAIST_NONE;
    var num = (!none && parseFloat(a) > 0) ? a : '';
    return '' +
      '<section class="qb card">' +
      '<h1 class="qb__t">' + esc(q.t) + '</h1>' +
      (q.s ? '<p class="qb__s">' + esc(q.s) + '</p>' : '') +
      '<div class="opts">' +
      '<button class="opt' + (none ? ' is-on' : '') + '" type="button" data-v="' + esc(WAIST_NONE) + '">' +
      '<span class="opt__bx"></span>' +
      '<span class="opt__tx">' + esc(WAIST_NONE) + '</span>' +
      '</button>' +
      '</div>' +
      '<div class="nums">' +
      '<label class="num"><span class="num__k">腰围</span>' +
      '<input id="inWaist" type="number" inputmode="decimal" min="0" max="200" placeholder="填写具体腰围" value="' + esc(num) + '">' +
      '<span class="num__u">cm</span></label>' +
      '</div>' +
      '</section>';
  }

  /* 开放题（type 'o'）：选填文本域 */
  function renderOpen() {
    var q = Q[cur];
    var v = typeof ans[cur] === 'string' ? ans[cur] : '';
    return '' +
      '<section class="qb card">' +
      '<h1 class="qb__t">' + esc(q.t) + '</h1>' +
      (q.s ? '<p class="qb__s">' + esc(q.s) + '</p>' : '') +
      '<div class="ta">' +
      '<textarea id="inOpen" maxlength="1000" placeholder="' + esc(q.ph || '选填') + '">' + esc(v) + '</textarea>' +
      '</div>' +
      '</section>';
  }

  /* 男性不渲染仅女性选项（第 10 题的多囊卵巢综合征 / 妊娠期糖尿病） */
  function optsFor(q) {
    if (!q.fopt || sex() === '女') return q.o;
    var out = [];
    for (var i = 0; i < q.o.length; i++) {
      if (q.fopt.indexOf(q.o[i]) < 0) out.push(q.o[i]);
    }
    return out;
  }

  function qForRender(q) {
    return { t: q.t, s: q.s, k: q.k, type: q.type, o: optsFor(q), oth: q.oth, excl: q.excl };
  }

  function renderQuestion() {
    var q = Q[cur];
    if (q.type === 'o') return renderOpen();
    if (q.type === 'num') return renderNum1(q);
    if (q.type === 'waist') return renderWaist(q);
    var html = Quiz.question(qForRender(q), cur, ans, esc, ICON_BOX, renderMeasure, 'n');
    if (q.k === 'sex') html = html.replace('class="qb card"', 'class="qb qb--sex card"');
    /* 「其他」补充说明输入框（单选 / 多选通用） */
    if (q.oth && hasOther(ans[cur])) {
      var val = esc(otherText(ans[cur]));
      html = html.replace('</section>',
        '<div class="oth"><input id="inOth" type="text" maxlength="200" placeholder="请补充说明" value="' + val + '"></div></section>');
    }
    return html;
  }

  function renderBar() {
    if (!bar) return;
    bar.hidden = false;

    if (mode === 'profile') {
      bar.innerHTML = '<button class="btn" id="okBtn" type="button">信息无误，继续</button>';
      bar.querySelector('#okBtn').addEventListener('click', startFromProfile);
      return;
    }

    if (mode === 'review') {
      bar.innerHTML = '<button class="btn btn--ghost" id="backQuizBtn" type="button">返回问卷</button>' +
        '<button class="btn" id="submitBtn" type="button">确认并提交</button>';
      bar.querySelector('#backQuizBtn').addEventListener('click', function () {
        mode = 'quiz';
        reviewFix = false;
        goTo(Q.length - 1);
      });
      bar.querySelector('#submitBtn').addEventListener('click', startSubmit);
      return;
    }

    if (mode === 'submitting') {
      bar.hidden = true;
      bar.innerHTML = '';
      return;
    }

    if (mode === 'quiz') {
      var locked = !answeredAt(cur);
      var mainTx = reviewFix ? '保存并返回'
        : (cur === Q.length - 1 ? '提交评估' : '下一题');
      bar.innerHTML = (!reviewFix && cur > start ? '<button class="btn btn--ghost" id="prevBtn" type="button">上一题</button>' : '') +
        '<button class="btn' + (locked ? ' is-locked' : '') + '" id="nextBtn" type="button" aria-disabled="' + (locked ? 'true' : 'false') + '">' +
        mainTx + '</button>';
      if (!reviewFix && cur > start) bar.querySelector('#prevBtn').addEventListener('click', goPrev);
      bar.querySelector('#nextBtn').addEventListener('click', goNext);
      return;
    }
  }

  function renderQuiz() {
    if (prog) {
      prog.hidden = !!reviewFix;
      prog.innerHTML = reviewFix ? '' : questionnaireProfileHtml() + renderProgress();
    }
    view.innerHTML = renderQuestion();
    bindQuiz();
    renderBar();
    view.scrollTop = 0;
  }

  function bindQuiz() {
    var q = Q[cur];

    if (q.type === 'o') {
      var ta = view.querySelector('#inOpen');
      if (ta) {
        ta.addEventListener('input', function () {
          ans[cur] = this.value.slice(0, 1000);
          syncBarLock();
        });
      }
      return;
    }

    if (q.type === 'n') {
      var inH = view.querySelector('#inH');
      var inW = view.querySelector('#inW');
      if (inH) inH.addEventListener('input', function () { h = parseFloat(this.value) || 0; sizeTouched = true; syncBmi(); syncBarLock(); });
      if (inW) inW.addEventListener('input', function () { w = parseFloat(this.value) || 0; sizeTouched = true; syncBmi(); syncBarLock(); });
      return;
    }

    if (q.type === 'num') {
      var inN = view.querySelector('#inN1');
      if (inN) inN.addEventListener('input', function () { ans[cur] = this.value; syncQuestionnaireProfile(); syncBarLock(); });
      return;
    }

    if (q.type === 'waist') {
      var inWaist = view.querySelector('#inWaist');
      if (inWaist) {
        inWaist.addEventListener('input', function () {
          ans[cur] = this.value;
          var noneOpt = view.querySelector('.opt');
          if (noneOpt) noneOpt.classList.remove('is-on');
          syncBarLock();
        });
      }
      /* 「不清楚 / 没有测量过」的点击交给下面的选项绑定 */
    }

    var opts = view.querySelectorAll('.opt');
    for (var j = 0; j < opts.length; j++) {
      (function (btn) {
        btn.addEventListener('click', function () { pick(btn.getAttribute('data-v')); });
      })(opts[j]);
    }

    /* 「其他」补充说明 */
    if (q.oth) {
      var oth = view.querySelector('#inOth');
      if (oth) {
        oth.addEventListener('input', function () {
          setOtherText(q.k, this.value);
        });
      }
    }
  }

  /* 输入型题目：随输入实时点亮/锁定「下一题」，不用先失焦或点一下 */
  function syncBarLock() {
    if (mode !== 'quiz' || !bar) return;
    var btn = bar.querySelector('#nextBtn');
    if (!btn) return;
    var locked = !answeredAt(cur);
    btn.classList.toggle('is-locked', locked);
    btn.setAttribute('aria-disabled', locked ? 'true' : 'false');
  }

  function syncCount() {}

  function syncBmi() {
    var box = view.querySelector('#bmiBox');
    if (!box) return;
    var v = bmi();
    box.classList.toggle('is-on', !!v);
    var b = box.querySelector('b');
    if (b) b.textContent = v;
  }

  /* ===================== 6. 答题交互 ===================== */
  var autoTimer = null;

  /* 男性不渲染仅女性选项，题目类型不变，无需跳题 */
  function goTo(n) {
    clearTimeout(autoTimer);
    cur = Math.max(0, Math.min(Q.length - 1, n));
    renderQuiz();
  }

  function afterPick(q, delay, allowFinish) {
    clearTimeout(autoTimer);
    autoTimer = setTimeout(function () {
      if (mode !== 'quiz') return;
      if (!answeredAt(cur)) return;
      if (reviewFix) { reviewFix = false; showReview(); return; }
      if (cur < Q.length - 1) goTo(cur + 1);
      else if (allowFinish) showReview();
    }, delay);
  }

  function pick(v) {
    var q = Q[cur];

    if (q.type === 'm') {
      if (!ans[cur]) ans[cur] = [];
      /* 「以上都没有」与其他选项互斥 */
      if (q.excl && v === NONE) {
        ans[cur] = [NONE];
      } else {
        var at = ans[cur].indexOf(v);
        if (at > -1) ans[cur].splice(at, 1); else ans[cur].push(v);
        var ni = ans[cur].indexOf(NONE);
        if (q.excl && ni > -1 && ans[cur].length > 1) ans[cur].splice(ni, 1);
      }
      renderQuiz();
      /* 多选不自动跳题：由用户点「下一题」手动推进（选「其他」还需补充说明） */
      return;
    }

    ans[cur] = v;
    renderQuiz();
    /* 单选里的「其他」需要先写补充说明，不自动跳题 */
    if (q.oth && v === '其他') return;
    afterPick(q, 180, true);
  }

  function goPrev() {
    if (mode !== 'quiz' || cur <= start) return;
    goTo(cur - 1);
  }

  function goNext() {
    if (mode !== 'quiz') return;
    if (Q[cur].type === 'o') { collectOpen(); }
    if (!answeredAt(cur)) { toast('先选一项，再继续'); return; }
    if (reviewFix) { reviewFix = false; showReview(); return; }
    if (cur < Q.length - 1) goTo(cur + 1);
    else showReview();
  }

  function collectOpen() {}

  /* ===================== 8. 顶部导航 ===================== */
  function initNav() {
    var back = document.getElementById('backBtn');
    if (back) {
      back.addEventListener('click', function () {
        if (history.length > 1) history.back();
        else location.href = HOME_URL;
      });
    }
    var more = document.getElementById('moreBtn');
    if (more) {
      more.addEventListener('click', function () {
        toast(ZZ.CFG.DISC_TOAST);
      });
    }
  }

  /* ===================== 9. 启动 =====================
     分流：?state=new 新客从第 1 题全部重填；
     老客（缺省 / state=old）先确认健康档案（身高体重带入），再从后续题继续 */
  function init() {
    view = document.getElementById('view');
    bar = document.getElementById('paybar');
    prog = document.getElementById('prog');
    if (!view || !bar) return;
    view.classList.add('view-in');
    initNav();
    bindView();

    if (isNew) {
      renderQuiz();
    } else {
      h = USER.height;
      w = USER.weight;
      renderProfile();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
