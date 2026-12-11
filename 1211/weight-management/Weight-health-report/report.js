/* =============================================================================
   体重健康评估报告 · 渲染逻辑
   -----------------------------------------------------------------------------
   · 数据来自 report-data.js 的 CASES（12 份首诊评测样本）
   · BMI 一律用身高体重实时计算，不采用样本里的四舍五入值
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

  function mod(no, title, body) {
    return '<section class="mod">'
      + '<div class="mod__hd"><span class="mod__no">' + no + '</span>'
      + '<div class="mod__t">' + title + '</div></div>'
      + '<div class="card mod__body">' + body + '</div>'
      + '</section>';
  }

  function fact(label, value) {
    return '<div class="m1__fact"><dt>' + label + '</dt><dd>' + value + '</dd></div>';
  }

  function focusBlock(f, i) {
    return '<div class="focus">'
      + '<div class="focus__t"><span class="focus__no">' + (i + 1) + '</span>' + esc(f.t) + '</div>'
      + '<p class="focus__p"><b>为什么关注</b>' + esc(f.why) + '</p>'
      + '<p class="focus__p"><b>可以怎么做</b>' + esc(f.mean) + '</p>'
      + '</div>';
  }

  function lifeBlock(label, d) {
    var h = '<div class="life"><div class="life__t">' + label + '</div>'
      + '<p class="life__r"><b>看到的情况</b>' + esc(d.obs) + '</p>'
      + '<p class="life__r"><b>建议调整</b>' + esc(d.gap) + '</p>';
    if (d.good) {
      h += '<p class="life__r life__r--good"><b>可以保持</b>' + esc(d.good) + '</p>';
    }
    return h + '</div>';
  }

  function actBlock(a, i) {
    return '<div class="act">'
      + '<div class="act__hd"><span class="act__no">0' + (i + 1) + '</span>'
      + '<div class="act__t">' + esc(a.t) + '</div></div>'
      + '<p class="act__p"><b>为什么</b>' + esc(a.why) + '</p>'
      + '<p class="act__p"><b>怎么做</b>' + esc(a.how) + '</p>'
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

    var meta = [c.sex, c.age + ' 岁', c.h + ' cm', c.w + ' kg'];
    if (c.waist) meta.push('腰围 ' + c.waist + ' cm');
    var metaHtml = meta.map(function (t) {
      return '<span class="hero__meta-field">' + esc(t) + '</span>';
    }).join('');

    var waistLabel = '腰围' + (c.waist && c.waistFrom ? '（' + c.waistFrom + '）' : '');

    var html = '';

    html += '<section class="card hero">'
      + '<div class="hero__name">评测样本 ' + esc(c.id) + '</div>'
      + '<div class="hero__meta">' + metaHtml + '</div>'
      + '<div class="hero__row">'
      + '<div class="hero__bmi">' + bmiStr + '</div>'
      + '<span class="hero__unit">kg/m²</span>'
      + '<span class="hero__chip' + (cls.warn ? ' hero__chip--warn' : '') + '">' + cls.t + '</span>'
      + '</div>'
      + '<div class="hero__tag">BMI 由身高与体重实时计算，分类按中国成人标准</div>'
      + '</section>';

    html += mod('01', '身体状态',
      '<div class="m1__facts">'
      + fact('身高', esc(c.h + ' cm'))
      + fact('体重', esc(c.w + ' kg'))
      + fact(esc(waistLabel), c.waist ? esc(c.waist + ' cm') : '未提供')
      + fact('BMI', bmiStr + '（' + cls.t + '）')
      + '</div>'
      + '<p class="m1__summary">' + esc(c.summary.replace('{bmi}', bmiStr)) + '</p>'
      + '<p class="m1__rec">记录依据：' + esc(c.notes) + '</p>'
    );

    html += mod('02', '需要关注的点', c.focus.map(focusBlock).join(''));

    html += mod('03', '生活方式观察',
      lifeBlock('饮食', c.life.diet)
      + lifeBlock('运动', c.life.exercise)
      + lifeBlock('体重变化', c.life.trend)
    );

    html += mod('04', '行动建议', c.actions.map(actBlock).join(''));

    html += mod('05', '下一步建议',
      '<p class="next">' + esc(c.next) + '</p>'
      + '<div class="svc">'
      + '<div class="svc__t">卓正体重管理门诊</div>'
      + '<div class="svc__p">按预约时间到门诊，医生会核对问卷、既往记录与近期检查，给出评估与随访安排；是否需要用药、如何用药由医生面诊判断。</div>'
      + '</div>'
    );

    html += '<p class="discl">本报告基于你填写的问卷与已留存的门诊记录生成，为初步评估与健康教育用途，不构成诊断和处方；具体诊疗方案以医生面诊为准。</p>';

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

  ctaBtn.addEventListener('click', function () {
    location.href = '../../Appointment-booking/';
  });

  /* ---------- 启动 ---------- */

  if (typeof CASES !== 'undefined' && CASES.length) {
    render(caseFromUrl());
  } else {
    view.innerHTML = '<p class="m1__summary">样本数据未加载，请刷新页面重试。</p>';
  }
})();
