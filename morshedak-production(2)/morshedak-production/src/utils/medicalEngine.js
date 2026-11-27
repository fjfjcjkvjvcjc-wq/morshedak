/**
 * محرك التقييم الطبي والتوصية بالتخصصات لمنصة "مرشدك الطبي"
 */

export function evaluateValueStatus(value, low, high) {
  const num = Number(value);
  const lo = Number(low);
  const hi = Number(high);
  if (Number.isNaN(num)) return 'normal';
  if (!Number.isNaN(lo) && num < lo) return 'low';
  if (!Number.isNaN(hi) && num > hi) return 'high';
  return 'normal';
}

export function getRangeMarkerPercent(value, low, high) {
  const num = Number(value);
  const lo = Number(low);
  const hi = Number(high);
  if (Number.isNaN(num) || Number.isNaN(lo) || Number.isNaN(hi) || hi <= lo) {
    return 50;
  }
  const span = hi - lo;
  // نعرض النطاق الطبيعي بين 20% و 80% على الشريط المرئي
  if (num < lo) {
    const ratio = Math.max(0, (num - (lo - span * 0.5)) / (span * 0.5));
    return Math.max(4, Math.min(18, ratio * 20));
  }
  if (num > hi) {
    const ratio = Math.min(1, (num - hi) / (span * 0.5));
    return Math.max(82, Math.min(96, 80 + ratio * 20));
  }
  const normalRatio = (num - lo) / span;
  return 20 + normalRatio * 60;
}

export function generateSimpleArabicExplanation(item) {
  const status = evaluateValueStatus(item.value, item.low, item.high);
  if (item.explanationAr && item.explanationAr.trim().length > 10) {
    return item.explanationAr;
  }
  if (status === 'normal') {
    return `قيمة ${item.name} تقع ضمن المعدل الطبيعي المعتاد (${item.low} - ${item.high} ${item.unit}).`;
  }
  if (status === 'low') {
    return `قيمة ${item.name} أقل من المعدل الطبيعي (${item.low} - ${item.high} ${item.unit}). يُنصح بعرض النتيجة على الطبيب المختص لتحديد السبب وخطة المتابعة.`;
  }
  return `قيمة ${item.name} أعلى من المعدل الطبيعي (${item.low} - ${item.high} ${item.unit}). يُنصح بمراجعة الطبيب المختص لتقييم الحالة بدقة.`;
}

export function inferRecommendedSpecialty(values = [], referenceRanges = []) {
  const abnormal = values.filter(
    (v) => evaluateValueStatus(v.value, v.low, v.high) !== 'normal'
  );
  if (abnormal.length === 0) return 'طبيب عام / باطنة';

  const scores = {};
  for (const item of abnormal) {
    const status = evaluateValueStatus(item.value, item.low, item.high);
    const keyLower = String(item.key || item.name || '').toLowerCase();

    // مطابقة مع النطاقات المرجعية أولاً
    const ref = referenceRanges.find(
      (r) =>
        String(r.key).toLowerCase() === keyLower ||
        String(item.name || '').includes(r.name)
    );

    let spec = '';
    if (ref) {
      spec = status === 'low' ? ref.lowDoctor : ref.highDoctor;
    } else if (/hb|hgb|هيموجلوبين|rbc|plt|صفائح/.test(keyLower)) {
      spec = 'طبيب باطنة / أمراض دم';
    } else if (/glu|سكر|hba1c|تراكمي/.test(keyLower)) {
      spec = 'طبيب غدد صماء وسكر';
    } else if (/cr|كلى|كرياتينين|urea/.test(keyLower)) {
      spec = 'طبيب كلى';
    } else if (/alt|ast|كبد|bilirubin/.test(keyLower)) {
      spec = 'طبيب كبد وجهاز هضمي';
    } else {
      spec = 'طبيب باطنة';
    }
    scores[spec] = (scores[spec] || 0) + 1;
  }

  return Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0];
}

export function matchDoctorsBySpecialty(doctors = [], specialty = '') {
  if (!specialty) return doctors.slice(0, 3);
  const tokens = specialty
    .replace(/طبيب|طبيبة|\//g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);

  const matched = doctors.filter((doc) =>
    tokens.some((token) => String(doc.spec || '').includes(token))
  );
  return matched.length > 0 ? matched : doctors.slice(0, 3);
}

export const HOME_VISIT_STAGES = [
  { key: 'received', label: 'تم استلام الطلب بنجاح', desc: 'تم تسجيل طلب السحب المنزلي ومراجعة التفاصيل' },
  { key: 'preparing', label: 'جاري تجهيز الفريق الطبي', desc: 'يتم تجهيز أدوات السحب المعقمة وتحديد الأخصائي' },
  { key: 'on_the_way', label: 'في طريقه إلى منزلك', desc: 'أخصائي السحب الطبي متجه الآن إلى العنوان المحدد' },
  { key: 'completed', label: 'تم إتمام الزيارة', desc: 'تم سحب العينة بنجاح وجاري نقلها للمعمل' },
];

export const MEDICAL_DISCLAIMER_TEXT =
  'تنبيه طبي مهم: القراءة المعروضة استرشادية ومبسطة بالذكاء الاصطناعي لمساعدتك على فهم نتائجك، ولا تُعد تشخيصاً طبياً نهائياً ولا تغني بأي حال عن استشارة الطبيب المختص.';
