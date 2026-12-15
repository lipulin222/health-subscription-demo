/* =============================================================================
   体重健康评估报告 · 渲染逻辑
   -----------------------------------------------------------------------------
   · 数据来自 report-data.js 的 CASES；报告文案只由 12 题问卷答案生成，
     不含病历、化验、历史体重等非问卷内容
   · BMI 一律用身高体重实时计算，不采用样本里的四舍五入值
   · 顶部一张概览卡：样本信息、BMI 数值与分类、状态评价；其后是 01–03 三个模块
   · 支持 ?case=FV-xxx 深链；右上角浮层切换样本，切换后 replaceState 更新地址
   · 所有文案经 ZZ.esc 转义，页面内不拼接未转义字符串
   ============================================================================= */
(function () {
  'use strict';

  var esc = ZZ.esc;
  var ID_RE = /^FV-\d{3}$/;

  var view = document.getElementById('view');
  var sheet = document.getElementById('sheet');
  var sheetList = document.getElementById('sheetList');
  var moreBtn = document.getElementById('moreBtn');
  var sheetClose = document.getElementById('sheetClose');
  var backBtn = document.getElementById('backBtn');
  var svcBtn = document.getElementById('svcBtn');
  var ctaBtn = document.getElementById('ctaBtn');

  var currentId = '';

  /* ---------- 计算与判读 ---------- */

  function bmiOf(c) {
    return c.w / Math.pow(c.h / 100, 2);
  }

  function bmiText(c) {
    return bmiOf(c).toFixed(1);
  }

  /* 中国成人 BMI 分类：<18.5 偏瘦 / 18.5–23.9 正常 / 24–27.9 超重 / ≥28 肥胖 */
  function bmiClass(bmi) {
    if (bmi < 18.5) return { t: '偏瘦', warn: false };
    if (bmi < 24) return { t: '正常', warn: false };
    if (bmi < 28) return { t: '超重', warn: true };
    return { t: '肥胖', warn: true };
  }

  function findCase(id) {
    for (var i = 0; i < CASES.length; i++) {
      if (CASES[i].id === id) return CASES[i];
    }
    return null;
  }

  function caseFromUrl() {
    var m = /[?&](?:case|id)=([^&#]+)/.exec(location.search);
    if (m) {
      var id = decodeURIComponent(m[1]).toUpperCase();
      if (ID_RE.test(id) && findCase(id)) return id;
    }
    return CASES.length ? CASES[0].id : '';
  }

  /* ---------- 片段 ---------- */

  function mod(title, body, after) {
    return '<section class="mod">'
      + '<div class="mod__hd"><img class="mod__logo" src="logo-modno.png" alt="">'
      + '<div class="mod__t">' + title + '</div></div>'
      + '<div class="card mod__body">' + body + '</div>'
      + (after || '')
      + '</section>';
  }

  function focusBlock(f, i) {
    return '<div class="focus">'
      + '<div class="focus__t"><span class="focus__no">' + (i + 1) + '</span>' + esc(f.t) + '</div>'
      + '<p class="focus__p">' + esc(f.text) + '</p>'
      + '</div>';
  }

  function lifeBlock(label, text) {
    return '<div class="life"><div class="life__t">' + label + '</div>'
      + '<p class="life__r">' + esc(text) + '</p></div>';
  }

  /* ---------- 模块 03 顶部固定内容：健康影响链（沿用 1120 版式，图标在 icons/） ---------- */

  var M5_LEAD = '不良的生活方式（暴饮暴食、缺乏运动、作息不佳）导致体重增加，进而引起血压、血糖、血脂等指标异常。异常指标持续发展，最终演变为高血压、糖尿病等不可逆的慢性疾病。';

  function chainBlock() {
    var cols = [
      ['icons/ico-life.png', '生活方式'],
      ['icons/ico-weight.png', '体重增加'],
      ['icons/ico-index.png', '指标异常'],
      ['icons/ico-chronic.png', '慢性疾病']
    ];
    var links = ['影响', '导致', '发展'];
    var h = '<div class="chain">';
    cols.forEach(function (col, i) {
      h += '<div class="chain__col"><span class="chain__ico">'
        + '<img src="' + col[0] + '" alt="" aria-hidden="true" loading="lazy" decoding="async"></span>'
        + '<b class="chain__t">' + col[1] + '</b></div>';
      if (i < links.length) {
        h += '<div class="chain__lk"><span>' + links[i] + '</span>'
          + '<svg class="chain__arrow" viewBox="0 0 32 12" fill="none" aria-hidden="true">'
          + '<path d="M1 6h29M25 1l5 5-5 5" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/></svg></div>';
      }
    });
    return h + '</div>';
  }

  /* ---------- 模块 03 底部：套餐服务介绍（与 Treatment-package 首卡内容一致） ---------- */

  function pkgBlock() {
    var items = [
      ['package-doctor.png', '专业医生的科学诊断'],
      ['package-medication.png', '循证充分的正规药物'],
      ['package-nutrition.png', '健康生活方式指导'],
      ['package-guidance.png', '护士1v1线上服务']
    ];
    return '<div class="pkgwrap">'
      + '<p class="pkgwrap__tail">卓正于2026年2月推出体重健康管理服务，已经帮助近万名患者解决体重困扰，培养更健康的生活方式。<a class="pkgwrap__more" href="../Treatment-package/index.html">查看详情&gt;</a></p>'
      + '<div class="svc-grid">'
      + items.map(function (it) {
        return '<div class="svc"><img src="../../assets/pkg/' + it[0] + '" alt="' + it[1] + '" loading="lazy" decoding="async"><b>' + it[1] + '</b></div>';
      }).join('')
      + '</div>'
      + '<div class="pkg">'
      + '<div class="pkg__t">卓正医疗-体重管理首诊套餐</div>'
      + '<ul class="pkg__list">'
      + '<li class="pkg__i"><div class="pkg__r"><span class="svc__n">专业内科医生面诊</span></div></li>'
      + '<li class="pkg__i"><div class="pkg__r"><span class="svc__n">药物支持：替尔泊肽注射液</span></div><p class="svc__d">GIP / GLP-1 双受体激动剂 · 10ml</p></li>'
      + '<li class="pkg__i"><div class="pkg__r"><span class="svc__n">用药期间真人护士1v1线上服务</span></div></li>'
      + '</ul>'
      + '<div class="pkg__p"><div class="pkg__price"><span class="pkg__lab">套餐价</span><b>¥580</b></div></div>'
      + '</div>'
      + '</div>';
  }

  /* ---------- 渲染 ---------- */

  function render(id) {
    var c = findCase(id);
    if (!c) {
      view.innerHTML = '<p class="m1__summary">没有找到这份样本。</p>';
      return;
    }

    var bmi = bmiOf(c);
    var bmiStr = bmiText(c);
    var cls = bmiClass(bmi);

    var meta = [c.sex, c.age + ' 岁', '身高 ' + c.h + ' cm', '体重 ' + c.w + ' kg'];
    if (c.waist) meta.push('腰围 ' + c.waist + ' cm');
    var metaHtml = meta.map(function (t) {
      return '<span class="hero__meta-field">' + esc(t) + '</span>';
    }).join('');

    var html = '';

    /* 顶部一张卡：样本信息 + BMI + 状态评价，替代原先独立的 01 模块 */
    html += '<section class="card hero">'
      + '<div class="hero__name">评测样本 ' + esc(c.id) + '</div>'
      + '<div class="hero__meta">' + metaHtml + '</div>'
      + '<div class="hero__row">'
      + '<div class="hero__bmi">' + bmiStr + '</div>'
      + '<span class="hero__chip' + (cls.warn ? ' hero__chip--warn' : '') + '">' + cls.t + '</span>'
      + '</div>'
      + '<p class="hero__eval">' + esc(c.m1.replace('{bmi}', bmiStr)) + '</p>'
      + '</section>';

    html += mod('你的健康关注点', c.focus.map(focusBlock).join(''));

    html += mod('生活方式建议',
      lifeBlock('饮食', c.life.diet)
      + lifeBlock('运动', c.life.exercise)
      + lifeBlock('其他', c.life.other)
    );

    html += mod('让健康管理更进一步',
      '<p class="next">' + M5_LEAD + '</p>' + chainBlock()
      + c.next.split('\n').filter(Boolean).map(function (p) {
        return '<p class="next">' + esc(p) + '</p>';
      }).join('')
      + pkgBlock()
    );

    html += '<p class="discl">本报告基于问卷信息生成，为初步评估与健康教育用途，不构成诊断和处方；具体诊疗方案以医生面诊为准。</p>';

    view.innerHTML = html;
    view.scrollTop = 0;
    currentId = c.id;

    renderSheet(c.id);
    syncUrl(c.id);
  }

  /* ---------- 样本切换浮层 ---------- */

  function renderSheet(activeId) {
    sheetList.innerHTML = CASES.map(function (c) {
      return '<button class="sheet__i' + (c.id === activeId ? ' is-on' : '') + '" type="button" data-id="' + esc(c.id) + '">'
        + '<span class="sheet__code">' + esc(c.id) + '</span>'
        + '<span class="sheet__meta">' + esc(c.sex + ' · ' + c.age + ' 岁 · BMI ' + bmiText(c)) + '</span>'
        + '<span class="sheet__tag">' + bmiClass(bmiOf(c)).t + '</span>'
        + '</button>';
    }).join('');
  }

  function syncUrl(id) {
    try {
      history.replaceState(null, '', location.pathname + '?case=' + encodeURIComponent(id));
    } catch (e) { /* 本地 file:// 预览时忽略 */ }
  }

  function openSheet() {
    renderSheet(currentId);
    sheet.hidden = false;
    sheetClose.focus();
  }

  function closeSheet() {
    sheet.hidden = true;
    moreBtn.focus();
  }

  /* ---------- 事件 ---------- */

  moreBtn.addEventListener('click', openSheet);
  sheetClose.addEventListener('click', closeSheet);
  sheet.addEventListener('click', function (e) {
    if (e.target === sheet) closeSheet();
  });
  sheetList.addEventListener('click', function (e) {
    var btn = e.target.closest('.sheet__i');
    if (!btn) return;
    var id = btn.getAttribute('data-id');
    if (!findCase(id)) return;
    closeSheet();
    render(id);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !sheet.hidden) closeSheet();
  });

  backBtn.addEventListener('click', function () {
    if (history.length > 1) history.back();
    else location.href = '../Medication-eligibility-assessment/';
  });

  /* 真人护士答疑：沿用询问护士对话页，按底部入口（场景 8）呼起，带入当前样本的年龄与性别 */
  function nurseHref(c) {
    var q = '?entry=8';
    if (c && c.age) q += '&age=' + encodeURIComponent(c.age);
    if (c && c.sex) q += '&gender=' + encodeURIComponent(c.sex);
    return '../Weight-loss-assistant/index.html' + q;
  }

  /* 邀请亲友评估：优先系统分享，不支持时复制「标题 + 文案 + 评估入口链接」（与 Assessment-report 分享链路一致） */
  var SHARE_TITLE = '邀请你完成健康体重管理评估';
  var SHARE_TEXT = '10个小问题，快速了解自己是否需要进行体重管理';
  var IS_GUEST = /(^|[?&])guest=1(&|$)/.test(location.search);
  var SHARE_URL = new URL('../Medication-eligibility-assessment/index.html?state=new' + (IS_GUEST ? '&guest=1' : ''), location.href).toString();
  var toastEl = document.getElementById('toast');
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.hidden = false;
    toastEl.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 1800);
  }

  svcBtn.addEventListener('click', function () {
    if (navigator.share) {
      navigator.share({ title: SHARE_TITLE, text: SHARE_TEXT, url: SHARE_URL }).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(SHARE_TITLE + '\n' + SHARE_TEXT + '\n' + SHARE_URL).then(
        function () { toast('评估链接已复制，发给亲友即可开始评估'); },
        function () { toast('复制失败，请长按地址栏复制'); });
      return;
    }
    toast('当前浏览器不支持分享');
  });

  ctaBtn.addEventListener('click', function () {
    location.href = nurseHref(findCase(currentId));
  });
  /* ---------- 启动 ---------- */

  if (typeof CASES !== 'undefined' && CASES.length) {
    render(caseFromUrl());
  } else {
    view.innerHTML = '<p class="m1__summary">样本数据未加载，请刷新页面重试。</p>';
  }
})();
