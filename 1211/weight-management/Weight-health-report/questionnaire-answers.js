/* =============================================================================
   体重健康评估报告 · 第一步产物：数据源 → 完整问卷答案
   -----------------------------------------------------------------------------
   来源：eval-model-userinput-2026-12-07 / first-visit-gold 的 12 份样本。
   要求：12 题全部作答。医院档案能直接对应的（性别/年龄/身高体重/腰围/身体情况/
   目标/挑战）按档案填写；档案基本不涉及的意愿与生活方式题（体重变化 / 运动习惯 /
   饮食习惯 / 补充说明）按该人的 BMI、腰围、疾病、目标与主诉合理推演，
   并在 assumed 里标出，basis 记录推演依据。
     1. 第 4 题腰围：有门诊记录按记录填写；没有记录的按选项“不清楚 / 没有测量过”作答。
     2. 多选题选项文案与 1211 首诊问卷（Medication-eligibility-assessment）完全一致。
     3. 第 12 题开放题补一句符合该人目标的补充，避免空答。
     4. record 仅保留来源信息，供核查；报告渲染不读取 record。
   ============================================================================= */
var ANSWERS = [
  {
    id: 'FV-005',
    answers: {
      sex: '男', age: 36, h: 181, w: 81.6,
      waist: 98.5, waistAnswer: '98.5',
      trend: '略有增长',
      challenge: ['饮食习惯不好', '缺少运动', '其他'], challengeOther: '主要关注腹围，未明确具体增重原因',
      exercise: '偶尔运动，想起来才会动一动',
      diet: ['经常外卖、外食', '容易吃多，经常吃到很饱'],
      goal: ['其他'], goalOther: '咨询体重管理',
      meta: ['以上都没有'],
      meno: '没有',
      open: '希望先弄清腹围偏大的原因，再决定要不要减重。'
    },
    assumed: ['trend', 'challenge', 'exercise', 'diet', 'open'],
    basis: 'BMI 24.9、腰围 98.5 cm、目标“咨询体重管理”、主诉关注腹围；推演为外食偏多、活动偏少、体重缓慢上升。',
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
      trend: '略有增长',
      challenge: ['睡眠不足', '其他'], challengeOther: '最近入睡较难，不能确认和体重变化有无关系',
      exercise: '偶尔运动，想起来才会动一动',
      diet: ['饮食不规律', '偏爱高油、高糖食物'],
      goal: ['改善精力，提高体能', '其他'], goalOther: '减重咨询',
      meta: ['以上都没有'],
      meno: '没有',
      open: '希望改善睡眠，同时把体重慢慢降下来。'
    },
    assumed: ['trend', 'challenge', 'exercise', 'diet', 'open'],
    basis: 'BMI 25.1、主诉入睡困难、目标“改善精力/减重”；推演为作息不规律、饮食时间与内容偏乱、体重小幅上升。',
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
      trend: '有所下降',
      challenge: ['其他'], challengeOther: '近两个月体重较前下降，没有明确增重诱因',
      exercise: '几乎不运动',
      diet: ['饮食不规律', '经常外卖、外食'],
      goal: ['改善健康指标（血糖 / 血脂 / 血压等）'], goalOther: '',
      meta: ['高血压 / 血压偏高', '糖尿病 / 血糖偏高', '高血脂 / 血脂偏高',
        '痛风 / 尿酸偏高', '冠心病 / 心脏病 / 中风', '胆结石或胆囊炎'],
      meno: '没有',
      open: '近期体重下降，想先弄清原因，再考虑体重管理。'
    },
    assumed: ['trend', 'exercise', 'diet', 'open'],
    basis: 'BMI 27.1、腰围 98.7 cm、多种慢病、近两月体重下降；体重变化按“有所下降”，活动与饮食按慢病管理场景推演为活动少、外食多。',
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
      trend: '反复波动，减了又长',
      challenge: ['缺少运动', '怀孕 / 产后 / 更年期', '饮食习惯不好'], challengeOther: '',
      exercise: '几乎不运动',
      diet: ['偏爱高油、高糖食物', '饮食不规律'],
      goal: ['改善健康指标（血糖 / 血脂 / 血压等）'], goalOther: '',
      meta: ['糖尿病 / 血糖偏高', '高血脂 / 血脂偏高', '脂肪肝',
        '多囊卵巢综合征 / 妊娠期糖尿病'],
      meno: '没有',
      open: '产后体重比孕前高，想慢慢恢复，不想再反复减了又反弹。'
    },
    assumed: ['trend', 'challenge', 'exercise', 'diet', 'open'],
    basis: 'BMI 24.5、产后、妊娠期糖尿病史、脂肪肝与血脂偏高；推演为活动少、饮食偏油且不规律、体重反复波动。',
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
      trend: '基本稳定',
      challenge: ['饮食习惯不好', '缺少运动', '其他'], challengeOther: '既往饮食及运动调整后体重改善不明显',
      exercise: '每周运动 1～2 次',
      diet: ['偏爱高油、高糖食物', '饮食不规律'],
      goal: ['其他'], goalOther: '减重、减少内脏脂肪（诊疗计划）',
      meta: ['高血压 / 血压偏高', '高血脂 / 血脂偏高', '脂肪肝',
        '睡眠呼吸暂停综合征（睡觉憋气）'],
      meno: '没有',
      open: '已经调整过饮食和运动，但体重变化不明显，想知道问题出在哪。'
    },
    assumed: ['trend', 'challenge', 'exercise', 'diet', 'open'],
    basis: 'BMI 26.5、腰围 95.5 cm、OSA 与脂肪肝、既往干预效果有限；推演为体重基本稳定、有运动但不规律、饮食偏油。',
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
      trend: '略有增长',
      challenge: ['饮食习惯不好', '睡眠不足'], challengeOther: '',
      exercise: '几乎不运动',
      diet: ['偏爱高油、高糖食物', '饮食不规律', '容易吃多，经常吃到很饱'],
      goal: ['改善精力，提高体能', '其他'], goalOther: '按本次诊疗计划管理体重并减轻反流困扰',
      meta: ['脂肪肝', '胃食管反流（烧心）'],
      meno: '没有',
      open: '希望减重的同时，反流和夜间睡眠能好一些。'
    },
    assumed: ['trend', 'challenge', 'exercise', 'diet', 'open'],
    basis: 'BMI 26.4、腰围 97.5 cm、反流与脂肪肝、主诉与饮食相关；推演为晚餐偏晚、进食偏多、活动少、体重略增。',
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
      trend: '略有增长',
      challenge: ['饮食习惯不好', '缺少运动', '工作压力大'], challengeOther: '',
      exercise: '几乎不运动',
      diet: ['经常外卖、外食', '偏爱高油、高糖食物'],
      goal: ['其他'], goalOther: '逐步减重并维持体重',
      meta: ['以上都没有'],
      meno: '没有',
      open: '想先减一部分体重，再长期维持。'
    },
    assumed: ['trend', 'challenge', 'exercise', 'diet', 'open'],
    basis: 'BMI 28.8、无基础疾病、目标“逐步减重并维持”；推演为外食与高油高糖偏多、久坐少动、体重缓慢上升。',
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
      trend: '明显增加',
      challenge: ['饮食习惯不好', '缺少运动'], challengeOther: '',
      exercise: '几乎不运动',
      diet: ['偏爱高油、高糖食物', '容易吃多，经常吃到很饱'],
      goal: ['其他'], goalOther: '体重降至 60–65 kg',
      meta: ['以上都没有'],
      meno: '没有',
      open: '希望降到 60～65 kg，并尽量不反弹。'
    },
    assumed: ['trend', 'challenge', 'exercise', 'diet', 'open'],
    basis: 'BMI 30.5、无基础疾病、目标明确减到 60～65 kg；推演为进食量偏大、高油高糖、几乎不运动、体重明显增加。',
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
      trend: '略有增长',
      challenge: ['怀孕 / 产后 / 更年期', '缺少运动', '睡眠不足'], challengeOther: '',
      exercise: '几乎不运动',
      diet: ['偏爱高油、高糖食物', '饮食不规律'],
      goal: ['改善健康指标（血糖 / 血脂 / 血压等）', '改善睡眠质量、打鼾等情况'], goalOther: '',
      meta: ['高血脂 / 血脂偏高', '痛风 / 尿酸偏高', '脂肪肝',
        '睡眠呼吸暂停综合征（睡觉憋气）', '多囊卵巢综合征 / 妊娠期糖尿病'],
      meno: '没有',
      open: '产后体重一直没降下来，想先改善睡眠和体重。'
    },
    assumed: ['trend', 'challenge', 'exercise', 'diet', 'open'],
    basis: 'BMI 31.4、PCOS 与 OSA、目标含改善打鼾；推演为产后体重缓增、活动少、饮食偏油且不规律。',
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
      trend: '反复波动，减了又长',
      challenge: ['饮食习惯不好', '缺少运动', '睡眠不足', '其他'], challengeOther: '尝试调整生活方式，体重仍难下降',
      exercise: '偶尔运动，想起来才会动一动',
      diet: ['经常外卖、外食', '偏爱高油、高糖食物', '饮食不规律'],
      goal: ['其他'], goalOther: '生活方式调整后减重困难，咨询体重管理',
      meta: ['高血压 / 血压偏高', '高血脂 / 血脂偏高', '痛风 / 尿酸偏高', '脂肪肝',
        '睡眠呼吸暂停综合征（睡觉憋气）'],
      meno: '没有',
      open: '之前减过又反弹，希望这次能找到能坚持的方法。'
    },
    assumed: ['trend', 'challenge', 'exercise', 'diet', 'open'],
    basis: 'BMI 33.1、OSA 与多种代谢问题、既往调整失败；推演为外食多、饮食不规律、活动不连续、体重反复波动。',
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
      trend: '明显增加',
      challenge: ['饮食习惯不好', '缺少运动', '怀孕 / 产后 / 更年期'], challengeOther: '',
      exercise: '几乎不运动',
      diet: ['容易吃多，经常吃到很饱', '偏爱高油、高糖食物'],
      goal: ['改善健康指标（血糖 / 血脂 / 血压等）'], goalOther: '',
      meta: ['高血压 / 血压偏高'],
      meno: '没有',
      open: '更年期后体重涨得快，想在控制血压的同时减重。'
    },
    assumed: ['trend', 'challenge', 'exercise', 'diet', 'open'],
    basis: 'BMI 31.4、围绝经期增重、高血压；推演为进食量偏大、高油高糖、几乎不运动、体重明显增加。',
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
      trend: '基本稳定',
      challenge: ['缺少运动', '饮食习惯不好'], challengeOther: '',
      exercise: '几乎不运动',
      diet: ['容易吃多，经常吃到很饱', '偏爱高油、高糖食物'],
      goal: ['其他'], goalOther: '减重策略咨询',
      meta: ['高血压 / 血压偏高', '糖尿病 / 血糖偏高', '高血脂 / 血脂偏高',
        '痛风 / 尿酸偏高', '脂肪肝'],
      meno: '没有',
      open: '年纪大了，想找安全、不太费力的减重方式。'
    },
    assumed: ['trend', 'challenge', 'exercise', 'diet', 'open'],
    basis: 'BMI 35.6、70 岁、多病共存、目标咨询减重策略；推演为体重基本稳定、几乎不运动、进食量偏大。',
    record: {
      waistFrom: '',
      recentWeights: '',
      note: '记录：痛风、高血压、高脂血症、脂肪肝史；糖化血红蛋白 5.9%（指标偏高不等于确诊糖尿病）。'
    }
  }
];
