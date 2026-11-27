/**
 * Cloudflare Pages Function: POST /api/analyze
 * تستقبل صورة أو ملف PDF لتحليل معملي أو تقرير/صورة أشعة،
 * وتستدعي Gemini Vision API بشكل آمن عبر Environment Variables لإرجاع JSON منظم.
 *
 * المتغيرات المطلوبة في Cloudflare Pages > Settings > Environment Variables:
 * - GEMINI_API_KEY (مطلوب - سري)
 * - GEMINI_MODEL (اختياري، الافتراضي: gemini-2.5-flash)
 */

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
    },
  });
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestPost(context) {
  try {
    const apiKey = context.env?.GEMINI_API_KEY;
    if (!apiKey) {
      return jsonResponse(
        {
          error:
            'مفتاح الذكاء الاصطناعي GEMINI_API_KEY غير مُعد في إعدادات Cloudflare Pages Environment Variables.',
          code: 'MISSING_API_KEY',
        },
        500
      );
    }

    const contentType = context.request.headers.get('content-type') || '';
    let base64Data = '';
    let mimeType = '';
    let analysisType = 'lab';
    let userHint = '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await context.request.formData();
      const file = formData.get('file');
      analysisType = String(formData.get('analysisType') || 'lab');
      userHint = String(formData.get('testName') || '');

      if (!file || typeof file === 'string') {
        return jsonResponse({ error: 'يرجى إرفاق صورة أو ملف PDF للتحليل أو الأشعة.' }, 400);
      }

      mimeType = file.type;
      if (!ALLOWED_MIME_TYPES.includes(mimeType)) {
        return jsonResponse(
          { error: 'صيغة الملف غير مدعومة. الصيغ المسموحة: JPG, PNG, PDF.' },
          400
        );
      }

      if (file.size > MAX_FILE_BYTES) {
        return jsonResponse(
          { error: 'حجم الملف يتجاوز الحد الأقصى المسموح (5 ميجابايت).' },
          400
        );
      }

      const buffer = await file.arrayBuffer();
      base64Data = arrayBufferToBase64(buffer);
    } else if (contentType.includes('application/json')) {
      const body = await context.request.json();
      base64Data = String(body.fileBase64 || '').replace(/^data:[^;]+;base64,/, '');
      mimeType = String(body.mimeType || '');
      analysisType = String(body.analysisType || 'lab');
      userHint = String(body.testName || '');

      if (!base64Data || !ALLOWED_MIME_TYPES.includes(mimeType)) {
        return jsonResponse(
          { error: 'بيانات الملف غير صالحة. الصيغ المدعومة: JPG, PNG, PDF.' },
          400
        );
      }

      const approxBytes = Math.ceil((base64Data.length * 3) / 4);
      if (approxBytes > MAX_FILE_BYTES) {
        return jsonResponse(
          { error: 'حجم الملف يتجاوز الحد الأقصى المسموح (5 ميجابايت).' },
          400
        );
      }
    } else {
      return jsonResponse({ error: 'نوع الطلب غير مدعوم. استخدم multipart/form-data أو JSON.' }, 415);
    }

    const model = context.env?.GEMINI_MODEL || 'gemini-2.5-flash';
    const isRadiology = analysisType === 'radiology';

    const prompt = isRadiology
      ? `أنت مساعد طبي ذكي متخصص في قراءة وتبسيط تقارير وصور الأشعة باللغة العربية لمستخدمي منصة "مرشدك الطبي".
اقرأ ملف الأشعة المرفق بدقة (${userHint ? `نوع الأشعة المتوقع: ${userHint}` : 'حدد نوع الأشعة تلقائياً'}).
أرجع JSON صالح فقط (بدون markdown) وفق الهيكل التالي:
{
  "analysisType": "radiology",
  "testTitle": "اسم فحص الأشعة بالعربية والإنجليزية إن وجد",
  "category": "أشعات",
  "summaryAr": "ملخص واضح ومبسط باللغة العربية لتقرير الأشعة في 3 إلى 4 جمل مفهومة للمريض بدون تهويل",
  "radiologyFindings": ["ملاحظة 1 بالعربية", "ملاحظة 2 بالعربية"],
  "recommendedSpecialty": "التخصص الطبي الأنسب للمتابعة (مثل: طبيب عظام / طبيب صدر / طبيب باطنة / طبيب مخ وأعصاب)",
  "values": [],
  "disclaimer": "هذه القراءة استرشادية ومبسطة بالذكاء الاصطناعي ولا تُعد تشخيصاً طبياً نهائياً، ويُنصح بمراجعة الطبيب المختص."
}`
      : `أنت مساعد طبي ذكي متخصص في استخراج القيم الطبية (OCR) وتفسير التحاليل المعملية بدقة لمستخدمي منصة "مرشدك الطبي".
اقرأ ورقة أو ملف التحليل المرفق بدقة (${userHint ? `نوع التحليل المتوقع: ${userHint}` : 'حدد نوع التحليل تلقائياً مثل CBC أو سكر صائم أو وظائف كلى أو كبد'}).
استخرج كل القيم الرقمية الموجودة في التحليل مع الوحدة والمدى الطبيعي (low و high) وحالة كل قيمة ("normal" أو "high" أو "low")، واكتب تفسيراً عربياً مبسطاً وواضحاً لكل قيمة خاصة غير الطبيعية.
أرجع JSON صالح فقط (بدون أي نصوص إضافية أو markdown) وفق الهيكل التالي:
{
  "analysisType": "lab",
  "testTitle": "اسم التحليل (مثلاً: صورة دم كاملة CBC)",
  "category": "تحاليل عامة أو تحاليل متخصصة",
  "summaryAr": "ملخص عام مبسط باللغة العربية لحالة التحليل",
  "radiologyFindings": [],
  "recommendedSpecialty": "التخصص الطبي الأنسب للمتابعة بناءً على القيم غير الطبيعية (مثلاً: طبيب باطنة / أمراض دم، طبيب غدد صماء وسكر، طبيب كلى، أو طبيب عام إذا كانت كل القيم طبيعية)",
  "values": [
    {
      "key": "hb",
      "name": "الهيموجلوبين (Hb)",
      "value": 11.8,
      "unit": "g/dL",
      "low": 12,
      "high": 16,
      "status": "low",
      "explanationAr": "قراءة مبدئية مبسطة بالعربية لهذه القيمة"
    }
  ],
  "disclaimer": "هذه القراءة استرشادية ومبسطة بالذكاء الاصطناعي ولا تُعد تشخيصاً طبياً نهائياً، ولا تغني عن استشارة الطبيب المختص."
}
ملاحظات مهمة:
- اجعل الحقول الرقمية (value, low, high) أرقاماً (numbers) وليست نصوصاً.
- إذا تعذر قراءة بعض الأرقام بوضوح، اذكر ذلك في summaryAr ولا تخترع قيماً غير موجودة في الورقة.`;

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const geminiRes = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType,
                  data: base64Data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!geminiRes.ok) {
      const errBody = await geminiRes.text();
      return jsonResponse(
        {
          error: 'تعذر تحليل الملف عبر خدمة الذكاء الاصطناعي حالياً. يرجى المحاولة مرة أخرى.',
          details: errBody.slice(0, 300),
        },
        502
      );
    }

    const geminiJson = await geminiRes.json();
    const rawText = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!rawText) {
      return jsonResponse(
        { error: 'لم يتم استخراج نص واضح من الملف. تأكد من وضوح الصورة والإضاءة.' },
        422
      );
    }

    const cleanedText = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    let parsed;
    try {
      parsed = JSON.parse(cleanedText);
    } catch {
      return jsonResponse(
        { error: 'حدث خطأ أثناء تنسيق نتائج القراءة الآلية. يرجى إعادة المحاولة.' },
        502
      );
    }

    const normalizedValues = Array.isArray(parsed.values)
      ? parsed.values.map((item, idx) => {
          const val = Number(item.value);
          const low = Number(item.low);
          const high = Number(item.high);
          let status = item.status;
          if (!['normal', 'high', 'low'].includes(status) && !Number.isNaN(val)) {
            if (!Number.isNaN(low) && val < low) status = 'low';
            else if (!Number.isNaN(high) && val > high) status = 'high';
            else status = 'normal';
          }
          return {
            key: String(item.key || `item_${idx + 1}`),
            name: String(item.name || `مؤشر ${idx + 1}`),
            value: Number.isNaN(val) ? 0 : val,
            unit: String(item.unit || ''),
            low: Number.isNaN(low) ? 0 : low,
            high: Number.isNaN(high) ? 100 : high,
            status: status || 'normal',
            explanationAr: String(item.explanationAr || ''),
          };
        })
      : [];

    return jsonResponse({
      analysisType: parsed.analysisType || analysisType,
      testTitle: parsed.testTitle || (isRadiology ? 'تقرير أشعة طبية' : 'تحليل معملي'),
      category: parsed.category || (isRadiology ? 'أشعات' : 'تحاليل عامة'),
      summaryAr:
        parsed.summaryAr ||
        'تمت القراءة الأولية للملف. يرجى مراجعة القيم المستخرجة والتأكد من مطابقتها للورقة الأصلية.',
      radiologyFindings: Array.isArray(parsed.radiologyFindings) ? parsed.radiologyFindings : [],
      recommendedSpecialty: parsed.recommendedSpecialty || 'طبيب باطنة',
      values: normalizedValues,
      disclaimer:
        parsed.disclaimer ||
        'هذه القراءة استرشادية ومبسطة ولا تُعد تشخيصاً طبياً نهائياً ولا تغني عن استشارة الطبيب المختص.',
    });
  } catch (err) {
    return jsonResponse(
      {
        error: 'حدث خطأ غير متوقع أثناء معالجة الملف.',
        details: err?.message || 'Unknown error',
      },
      500
    );
  }
}
