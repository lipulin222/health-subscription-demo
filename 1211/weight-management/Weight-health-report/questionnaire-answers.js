/* =============================================================================
   体重健康评估报告 · 第一步产物：数据源 → 问卷答案
   -----------------------------------------------------------------------------
   来源：eval-model-userinput-2026-12-07 / first-visit-gold 的 12 份样本
   目标：把每份样本翻译成 1211 首诊问卷（12 题）的答案，再由答案生成报告。
   原则：
     1. 只翻译数据源里确实有的内容；数据源没有的题（变化趋势 / 运动习惯 / 饮食习惯）
        记为 null 或 []，并在报告里写“未填写 / 无法判断”，不替用户补答。
     2. 第 12 题开放题（open）保留用户自述；门诊病历内容单独放在 record 里，
        作为提示词的“其他已知健康信息”，报告中以“记录”措辞引用。
     3. 第 4 题腰围：有门诊记录的按记录带入（记 src=record），没有记录的按
        问卷选项“不清楚 / 没有测量过”作答。
     4. 多选题的选项文案必须与问卷完全一致（见 Medication-eligibility-assessment/assessment.js）。
   ============================================================================= */
var ANSWERS = [
  {
    id: 'FV-005',
    answers: {
      sex: '男', age: 36, h: 181, w: 81.6,
      waist: 98.5, waistAnswer: '98.5',
      trend: null,
      challenge: ['其他'], challengeOther: '主要关注腹围，未明确具体增重原因',
      exercise: null,
      diet: [],
      goal: ['其他'], goalOther: '咨询体重管理',
      meta: ['以上都没有'],
      meno: '没有',
      open: ''
    },
    src: { waist: 'record', trend: 'missing', exercise: 'missing', diet: 'missing', note: 'record' },
    record: {
      waistFrom: '门诊记录',
      recentWeights: '',
      note: '体重管理门诊记录：腰围 98.5 cm；未见确诊代谢疾病记录，不等于排除。'
    }
  },
  {
    id: 'FV-006',
    answers: {
      sex: '女', age: 35, h: 158, w: 62.6,
      waist: null, waistAnswer: '不清楚 / 没有测量过',
      trend: null,
      challenge: ['其他'], challengeOther: '最近入睡较难，不能确认和体重变化有无关系',
      exercise: null,
      diet: [],
      goal: ['改善精力，提高体能', '其他'], goalOther: '减重咨询',
      meta: ['以上都没有'],
      meno: '没有',
      open: ''
    },
    src: { waist: 'missing', trend: 'missing', exercise: 'missing', diet: 'missing', note: 'record' },
    record: {
      waistFrom: '',
      recentWeights: '2026-04-12 62.6 kg / 2026-04-25 61.3 kg',
      note: '就诊记录：咨询减重与入睡困难，记载睡前使用手机；否认甲状腺癌病史及家族史。'
    }
  },
  {
    id: 'FV-008',
    answers: {
      sex: '男', age: 59, h: 177, w: 85,
      waist: 98.7, waistAnswer: '98.7',
      trend: null,
      challenge: ['其他'], challengeOther: '没有明确增重诱因；近两个月体重较前下降',
      exercise: null,
      diet: [],
      goal: ['改善健康指标（血糖 / 血脂 / 血压等）'], goalOther: '',
      meta: ['高血压 / 血压偏高', '糖尿病 / 血糖偏高', '高血脂 / 血脂偏高',
        '痛风 / 尿酸偏高', '冠心病 / 心脏病 / 中风', '胆结石或胆囊炎'],
      meno: '没有',
      open: ''
    },
    src: { waist: 'record', trend: 'missing', exercise: 'missing', diet: 'missing', note: 'record' },
    record: {
      waistFrom: '门诊记录',
      recentWeights: '2026-05-06 91.2 kg / 2026-07-18 90 kg；记录近两个月下降约 7 kg',
      note: '病历记载：冠心病、原发性高血压、2 型糖尿病、高胆固醇血症、痛风；2026-09-09 超声记录胆囊结石；近两个月体重下降约 7 kg。'
    }
  },
  {
    id: 'FV-009',
    answers: {
      sex: '女', age: 34, h: 159, w: 62,
      waist: null, waistAnswer: '不清楚 / 没有测量过',
      trend: null,
      challenge: ['缺少运动', '怀孕 / 产后 / 更年期'], challengeOther: '',
      exercise: null,
      diet: [],
      goal: ['改善健康指标（血糖 / 血脂 / 血压等）'], goalOther: '',
      meta: ['糖尿病 / 血糖偏高', '高血脂 / 血脂偏高', '脂肪肝',
        '多囊卵巢综合征 / 妊娠期糖尿病'],
      meno: '没有',
      open: ''
    },
    src: { waist: 'missing', trend: 'missing', exercise: 'missing', diet: 'missing', note: 'record' },
    record: {
      waistFrom: '',
      recentWeights: '2026-02-10 62 kg / 2026-05-05 56.9 kg / 2026-06-30 55 kg',
      note: '产后复诊：既往妊娠期糖尿病，近期糖耐量减低、血脂偏高及超声脂肪肝（未记录为确诊 2 型糖尿病）；哺乳与备孕状态未确认。'
    }
  },
  {
    id: 'FV-010',
    answers: {
      sex: '男', age: 54, h: 174.7, w: 80.9,
      waist: 95.5, waistAnswer: '95.5',
      trend: null,
      challenge: ['其他'], challengeOther: '既往饮食及运动调整后体重改善不明显，增重原因尚不明确',
      exercise: null,
      diet: [],
      goal: ['其他'], goalOther: '减重、减少内脏脂肪（诊疗计划）',
      meta: ['高血压 / 血压偏高', '高血脂 / 血脂偏高', '脂肪肝',
        '睡眠呼吸暂停综合征（睡觉憋气）'],
      meno: '没有',
      open: ''
    },
    src: { waist: 'record', trend: 'missing', exercise: 'missing', diet: 'missing', note: 'record' },
    record: {
      waistFrom: '门诊记录',
      recentWeights: '2026-07-12 80.9 kg / 2026-09-28 75.8 kg / 2026-11-14 71.7 kg',
      note: '病历记载：高血压、高脂血症、睡眠呼吸暂停（OSA）、脂肪肝；饮食运动干预后体重下降不明显。'
    }
  },
  {
    id: 'FV-011',
    answers: {
      sex: '男', age: 40, h: 178, w: 83.7,
      waist: 97.5, waistAnswer: '97.5',
      trend: null,
      challenge: ['饮食习惯不好'], challengeOther: '',
      exercise: null,
      diet: [],
      goal: ['改善精力，提高体能', '其他'], goalOther: '按本次诊疗计划管理体重并减轻反流困扰',
      meta: ['脂肪肝', '胃食管反流（烧心）'],
      meno: '没有',
      open: ''
    },
    src: { waist: 'record', trend: 'missing', exercise: 'missing', diet: 'missing', note: 'record' },
    record: {
      waistFrom: '门诊记录',
      recentWeights: '',
      note: '消化内科诊断糜烂性胃食管反流，伴入睡难、夜醒；2026-08-26 腹部超声记录脂肪肝。'
    }
  },
  {
    id: 'FV-012',
    answers: {
      sex: '女', age: 42, h: 163.5, w: 77.1,
      waist: null, waistAnswer: '不清楚 / 没有测量过',
      trend: null,
      challenge: ['其他'], challengeOther: '没有明确注意到近期增重诱因',
      exercise: null,
      diet: [],
      goal: ['其他'], goalOther: '逐步减重并维持体重',
      meta: ['以上都没有'],
      meno: '没有',
      open: ''
    },
    src: { waist: 'missing', trend: 'missing', exercise: 'missing', diet: 'missing', note: 'record' },
    record: {
      waistFrom: '',
      recentWeights: '',
      note: '索引记录肥胖、无基础疾病史。'
    }
  },
  {
    id: 'FV-013',
    answers: {
      sex: '女', age: 40, h: 163, w: 81,
      waist: null, waistAnswer: '不清楚 / 没有测量过',
      trend: null,
      challenge: ['其他'], challengeOther: '没有明确注意到近期增重诱因',
      exercise: null,
      diet: [],
      goal: ['其他'], goalOther: '体重降至 60–65 kg',
      meta: ['以上都没有'],
      meno: '没有',
      open: ''
    },
    src: { waist: 'missing', trend: 'missing', exercise: 'missing', diet: 'missing', note: 'record' },
    record: {
      waistFrom: '',
      recentWeights: '',
      note: '否认胰腺炎及家族甲状腺 C 细胞肿瘤史；同次经商讨开始减重用药，甲状腺髓样癌个人史与 MEN2 未完整核实。'
    }
  },
  {
    id: 'FV-015',
    answers: {
      sex: '女', age: 38, h: 161, w: 81.5,
      waist: null, waistAnswer: '不清楚 / 没有测量过',
      trend: null,
      challenge: ['怀孕 / 产后 / 更年期'], challengeOther: '',
      exercise: null,
      diet: [],
      goal: ['改善健康指标（血糖 / 血脂 / 血压等）', '改善睡眠质量、打鼾等情况'], goalOther: '',
      meta: ['高血脂 / 血脂偏高', '痛风 / 尿酸偏高', '脂肪肝',
        '睡眠呼吸暂停综合征（睡觉憋气）', '多囊卵巢综合征 / 妊娠期糖尿病'],
      meno: '没有',
      open: ''
    },
    src: { waist: 'missing', trend: 'missing', exercise: 'missing', diet: 'missing', note: 'record' },
    record: {
      waistFrom: '',
      recentWeights: '2026-03-14 81.5 kg / 2026-05-04 75 kg / 2026-06-02 72 kg',
      note: '病历记载：产后体重增加、PCOS、OSA、高尿酸、既往血脂偏高及脂肪肝；高尿酸不等于痛风。'
    }
  },
  {
    id: 'FV-016',
    answers: {
      sex: '男', age: 37, h: 177.2, w: 104,
      waist: null, waistAnswer: '不清楚 / 没有测量过',
      trend: null,
      challenge: ['其他'], challengeOther: '尝试调整生活方式，体重仍难下降',
      exercise: null,
      diet: [],
      goal: ['其他'], goalOther: '生活方式调整后减重困难，咨询体重管理',
      meta: ['高血压 / 血压偏高', '高血脂 / 血脂偏高', '痛风 / 尿酸偏高', '脂肪肝',
        '睡眠呼吸暂停综合征（睡觉憋气）'],
      meno: '没有',
      open: ''
    },
    src: { waist: 'missing', trend: 'missing', exercise: 'missing', diet: 'missing', note: 'record' },
    record: {
      waistFrom: '',
      recentWeights: '2026-04-26 96 kg / 2026-09-05 79.5 kg',
      note: '会诊记录：OSA、痛风、高脂血症、脂肪肝、血压偏高（偏高未记录为高血压确诊）。'
    }
  },
  {
    id: 'FV-018',
    answers: {
      sex: '女', age: 55, h: 173, w: 94,
      waist: null, waistAnswer: '不清楚 / 没有测量过',
      trend: null,
      challenge: ['饮食习惯不好', '缺少运动', '怀孕 / 产后 / 更年期'], challengeOther: '',
      exercise: null,
      diet: [],
      goal: ['改善健康指标（血糖 / 血脂 / 血压等）'], goalOther: '',
      meta: ['高血压 / 血压偏高'],
      meno: '没有',
      open: ''
    },
    src: { waist: 'missing', trend: 'missing', exercise: 'missing', diet: 'missing', note: 'record' },
    record: {
      waistFrom: '',
      recentWeights: '',
      note: '记录：围绝经期后逐渐增重、进食多、运动不足，高血压治疗中。'
    }
  },
  {
    id: 'FV-019',
    answers: {
      sex: '男', age: 70, h: 174, w: 107.8,
      waist: null, waistAnswer: '不清楚 / 没有测量过',
      trend: null,
      challenge: ['缺少运动'], challengeOther: '',
      exercise: null,
      diet: [],
      goal: ['其他'], goalOther: '减重策略咨询',
      meta: ['高血压 / 血压偏高', '糖尿病 / 血糖偏高', '高血脂 / 血脂偏高',
        '痛风 / 尿酸偏高', '脂肪肝'],
      meno: '没有',
      open: ''
    },
    src: { waist: 'missing', trend: 'missing', exercise: 'missing', diet: 'missing', note: 'record' },
    record: {
      waistFrom: '',
      recentWeights: '',
      note: '记录：痛风、高血压、高脂血症、脂肪肝史；糖化血红蛋白 5.9%（指标偏高不等于确诊糖尿病）。'
    }
  }
];
