import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileUp,
  Camera,
  Image as ImageIcon,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  Plus,
  Trash2,
  ScanLine,
  FlaskConical,
} from 'lucide-react';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, storage } from '../firebase.js';
import { useAuth } from '../context/AuthContext.jsx';
import {
  evaluateValueStatus,
  generateSimpleArabicExplanation,
  inferRecommendedSpecialty,
  MEDICAL_DISCLAIMER_TEXT,
} from '../utils/medicalEngine.js';
import { INITIAL_REFERENCE_RANGES } from '../data/initialData.js';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'application/pdf'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export default function UploadPage() {
  const { user, profile, demoMode } = useAuth();
  const navigate = useNavigate();

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const [analysisType, setAnalysisType] = useState('lab'); // lab | radiology
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const [step, setStep] = useState('upload'); // upload | analyzing | review
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // بيانات نموذج المراجعة والتعديل قبل الاعتماد
  const [testTitle, setTestTitle] = useState('');
  const [category, setCategory] = useState('تحاليل عامة');
  const [summaryAr, setSummaryAr] = useState('');
  const [radiologyFindings, setRadiologyFindings] = useState([]);
  const [recommendedSpecialty, setRecommendedSpecialty] = useState('طبيب باطنة');
  const [values, setValues] = useState([]);
  const [uploadedFileUrl, setUploadedFileUrl] = useState('');

  const validateAndSetFile = (file) => {
    setError('');
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('صيغة الملف غير مدعومة. الصيغ المسموحة فقط: JPG, PNG, PDF.');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError('حجم الملف يتجاوز 5 ميجابايت. يرجى اختيار ملف أصغر.');
      return;
    }
    setSelectedFile(file);
    if (file.type.startsWith('image/')) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl('');
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    validateAndSetFile(file);
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setError('يرجى اختيار ملف التحليل أو الأشعة أولاً.');
      return;
    }
    setError('');
    setStep('analyzing');

    try {
      // 1) رفع الملف إلى Firebase Storage (users/{uid}/uploads/...)
      let storageUrl = '';
      if (!demoMode && storage && user) {
        const safeName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const storagePath = `users/${user.uid}/uploads/${Date.now()}_${safeName}`;
        const storageRef = ref(storage, storagePath);
        await uploadBytes(storageRef, selectedFile, { contentType: selectedFile.type });
        storageUrl = await getDownloadURL(storageRef);
        setUploadedFileUrl(storageUrl);
      }

      // 2) استدعاء Cloudflare Pages Function /api/analyze
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('analysisType', analysisType);

      let resultData = null;
      try {
        const res = await fetch('/api/analyze', { method: 'POST', body: formData });
        if (res.ok) {
          resultData = await res.json();
        } else {
          const errJson = await res.json().catch(() => ({}));
          if (!demoMode) {
            throw new Error(errJson.error || 'تعذر الاتصال بخدمة التحليل الذكي /api/analyze');
          }
        }
      } catch (apiErr) {
        if (!demoMode) {
          // نسمح للمستخدم بالمتابعة عبر نموذج المراجعة اليدوية حتى في حالة عدم إعداد مفتاح Gemini بعد
          setError(
            `${apiErr.message} — يمكنك مراجعة وإدخال القيم يدوياً في النموذج أدناه لحفظ التحليل.`
          );
        }
      }

      if (resultData) {
        setTestTitle(resultData.testTitle || (analysisType === 'radiology' ? 'تقرير أشعة' : 'تحليل معملي'));
        setCategory(resultData.category || (analysisType === 'radiology' ? 'أشعات' : 'تحاليل عامة'));
        setSummaryAr(resultData.summaryAr || '');
        setRadiologyFindings(resultData.radiologyFindings || []);
        setRecommendedSpecialty(resultData.recommendedSpecialty || 'طبيب باطنة');
        setValues(resultData.values || []);
      } else {
        // قيم افتراضية قابلة للتعديل في وضع المعاينة أو عند عدم توفر مفتاح API
        if (analysisType === 'radiology') {
          setTestTitle('تقرير أشعة مقطعية / سينية (مراجعة)');
          setCategory('أشعات');
          setSummaryAr(
            'تم استلام ملف الأشعة بنجاح. يمكنك مراجعة الملاحظات التالية أو تعديلها قبل حفظ التقرير في سجلك الطبي.'
          );
          setRadiologyFindings([
            'لا توجد كسور واضحة في المنطقة المصورة (نموذج للمراجعة).',
            'يُنصح بمراجعة الطبيب المختص لمطابقة التقرير مع الفحص الإكلينيكي.',
          ]);
          setRecommendedSpecialty('طبيب باطنة / عظام');
          setValues([]);
        } else {
          setTestTitle('صورة دم كاملة (CBC)');
          setCategory('تحاليل عامة');
          setSummaryAr('تم تجهيز القيم الأولية للمراجعة. يرجى مطابقة الأرقام مع ورقة التحليل قبل الاعتماد.');
          setValues([
            {
              key: 'hb',
              name: 'الهيموجلوبين (Hb)',
              value: 11.4,
              unit: 'g/dL',
              low: 12,
              high: 16,
              status: 'low',
              explanationAr: 'مستوى الهيموجلوبين أقل قليلاً من المعدل الطبيعي، قد يشير إلى أنيميا بسيطة.',
            },
            {
              key: 'wbc',
              name: 'كرات الدم البيضاء (WBCs)',
              value: 7.6,
              unit: 'x10³/µL',
              low: 4,
              high: 11,
              status: 'normal',
              explanationAr: 'القيمة ضمن المعدل الطبيعي.',
            },
            {
              key: 'plt',
              name: 'الصفائح الدموية (Platelets)',
              value: 265,
              unit: 'x10³/µL',
              low: 150,
              high: 450,
              status: 'normal',
              explanationAr: 'القيمة ضمن المعدل الطبيعي.',
            },
          ]);
          setRecommendedSpecialty('طبيب باطنة / أمراض دم');
        }
      }

      setStep('review');
    } catch (err) {
      setError(err?.message || 'حدث خطأ أثناء رفع الملف.');
      setStep('upload');
    }
  };

  const updateRow = (index, field, val) => {
    setValues((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        const updated = { ...row, [field]: field === 'name' || field === 'unit' || field === 'explanationAr' ? val : Number(val) };
        updated.status = evaluateValueStatus(updated.value, updated.low, updated.high);
        return updated;
      })
    );
  };

  const addValueRow = () => {
    setValues((prev) => [
      ...prev,
      {
        key: `custom_${Date.now()}`,
        name: 'تحليل جديد',
        value: 0,
        unit: 'mg/dL',
        low: 0,
        high: 100,
        status: 'normal',
        explanationAr: '',
      },
    ]);
  };

  const removeValueRow = (index) => {
    setValues((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleConfirmAndSave = async () => {
    setSaving(true);
    setError('');
    try {
      const evaluatedValues = values.map((v) => {
        const status = evaluateValueStatus(v.value, v.low, v.high);
        return {
          ...v,
          status,
          explanationAr: generateSimpleArabicExplanation({ ...v, status }),
        };
      });

      const finalSpecialty =
        analysisType === 'lab'
          ? inferRecommendedSpecialty(evaluatedValues, INITIAL_REFERENCE_RANGES)
          : recommendedSpecialty;

      const payload = {
        uid: user?.uid || 'demo-user',
        patientName: profile?.name || 'مستخدم مرشدك',
        fileNumber: profile?.fileNumber || 'MR-2026',
        analysisType,
        testTitle: testTitle || 'تحليل طبي',
        category,
        fileUrl: uploadedFileUrl,
        fileName: selectedFile?.name || '',
        values: evaluatedValues,
        summaryAr,
        radiologyFindings,
        recommendedSpecialty: finalSpecialty,
        reviewStatus: 'تم المراجعة',
        disclaimer: MEDICAL_DISCLAIMER_TEXT,
        createdAtISO: new Date().toISOString(),
      };

      if (demoMode || !db) {
        const localId = `local_${Date.now()}`;
        const existing = JSON.parse(localStorage.getItem('morshedak_analyses') || '[]');
        localStorage.setItem('morshedak_analyses', JSON.stringify([{ id: localId, ...payload }, ...existing]));
        navigate(`/analysis/${localId}`, { state: { analysis: { id: localId, ...payload } } });
        return;
      }

      const docRef = await addDoc(collection(db, 'analyses'), {
        ...payload,
        createdAt: serverTimestamp(),
      });
      navigate(`/analysis/${docRef.id}`);
    } catch (err) {
      setError(err?.message || 'تعذر حفظ نتيجة التحليل.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F172A]">رفع التحليل أو الأشعة</h1>
        <p className="text-sm text-[#475569] mt-1">
          ارفع ملف التحليل أو تقرير الأشعة لاستخراج القيم تلقائياً ومراجعتها قبل اعتماد التقرير.
        </p>
      </div>

      {step === 'upload' && (
        <div className="space-y-5">
          {/* اختيار نوع الملف */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setAnalysisType('lab');
                setCategory('تحاليل عامة');
              }}
              className={`medical-card p-4 flex items-center gap-3 text-right transition ${
                analysisType === 'lab'
                  ? 'border-[#0F6CBD] ring-2 ring-[#0F6CBD]/15 bg-[#0F6CBD]/5'
                  : 'hover:border-slate-300'
              }`}
            >
              <div className="w-11 h-11 rounded-xl bg-[#0F6CBD]/10 text-[#0F6CBD] flex items-center justify-center shrink-0">
                <FlaskConical className="w-6 h-6" />
              </div>
              <div>
                <div className="font-extrabold text-sm">تحليل معملي</div>
                <div className="text-xs text-[#475569]">CBC، سكر، كلى، كبد...</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setAnalysisType('radiology');
                setCategory('أشعات');
              }}
              className={`medical-card p-4 flex items-center gap-3 text-right transition ${
                analysisType === 'radiology'
                  ? 'border-[#0D9488] ring-2 ring-[#0D9488]/15 bg-[#0D9488]/5'
                  : 'hover:border-slate-300'
              }`}
            >
              <div className="w-11 h-11 rounded-xl bg-[#0D9488]/10 text-[#0D9488] flex items-center justify-center shrink-0">
                <ScanLine className="w-6 h-6" />
              </div>
              <div>
                <div className="font-extrabold text-sm">تقرير / صورة أشعة</div>
                <div className="text-xs text-[#475569]">X-Ray، سونار، CT، MRI</div>
              </div>
            </button>
          </div>

          {/* منطقة السحب والإفلات */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={`medical-card border-2 border-dashed text-center py-10 transition ${
              dragActive ? 'border-[#0F6CBD] bg-[#0F6CBD]/5' : 'border-slate-300'
            }`}
          >
            <div className="w-16 h-16 rounded-2xl bg-[#0F6CBD]/10 text-[#0F6CBD] flex items-center justify-center mx-auto mb-3">
              <FileUp className="w-8 h-8" />
            </div>
            <h3 className="font-extrabold text-base text-[#0F172A]">
              اسحب وأفلت الملف هنا، أو اختر من جهازك
            </h3>
            <p className="text-xs text-[#475569] mt-1">
              الصيغ المدعومة: <span className="ltr-value font-bold">JPG, PNG, PDF</span> — الحد الأقصى:{' '}
              <span className="font-bold">5 ميجابايت</span>
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-outline py-2.5 px-4 text-xs inline-flex items-center gap-2"
              >
                <ImageIcon className="w-4 h-4" />
                <span>اختيار من المعرض / الملفات</span>
              </button>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="btn-outline py-2.5 px-4 text-xs inline-flex items-center gap-2"
              >
                <Camera className="w-4 h-4" />
                <span>التقاط صورة بالكاميرا</span>
              </button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
              className="hidden"
              onChange={(e) => validateAndSetFile(e.target.files?.[0])}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => validateAndSetFile(e.target.files?.[0])}
            />

            {selectedFile && (
              <div className="mt-6 max-w-md mx-auto p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-right">
                <div className="flex items-center gap-3 min-w-0">
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="معاينة"
                      className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-red-50 text-[#DC2626] flex items-center justify-center font-extrabold text-xs">
                      PDF
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0F172A] truncate">{selectedFile.name}</div>
                    <div className="text-[11px] text-[#475569] ltr-value">
                      {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                    </div>
                  </div>
                </div>
                <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0" />
              </div>
            )}
          </div>

          {/* ملاحظات مهمة لوضوح الصورة */}
          <div className="rounded-[16px] bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 space-y-1 leading-relaxed">
              <div className="font-extrabold">ملاحظات مهمة لدقة القراءة:</div>
              <ul className="list-disc list-inside space-y-0.5">
                <li>احرص على التصوير في إضاءة واضحة ومباشرة بدون ظلال على الأرقام.</li>
                <li>تأكد من ظهور اسم التحليل، القيمة، والمدى الطبيعي بالكامل داخل الإطار.</li>
                <li>ستتمكن في الخطوة التالية من مراجعة وتعديل أي رقم قبل اعتماد النتيجة.</li>
              </ul>
            </div>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-[#DC2626]">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={!selectedFile}
            onClick={handleAnalyze}
            className="btn-gradient w-full flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            <span>بدء القراءة الذكية واستخراج البيانات</span>
          </button>
        </div>
      )}

      {step === 'analyzing' && (
        <div className="medical-card py-16 text-center space-y-4">
          <div className="w-16 h-16 rounded-full border-4 border-[#0F6CBD]/20 border-t-[#0F6CBD] animate-spin mx-auto" />
          <h3 className="text-lg font-extrabold text-[#0F172A]">جاري قراءة الملف بالذكاء الاصطناعي...</h3>
          <p className="text-xs text-[#475569]">
            نقوم برفع الملف بأمان واستخراج القيم الطبية ومطابقتها مع النطاقات المرجعية.
          </p>
        </div>
      )}

      {step === 'review' && (
        <div className="space-y-5">
          {error && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900">
              {error}
            </div>
          )}

          <div className="medical-card space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-lg font-extrabold text-[#0F172A]">مراجعة وتعديل القيم المستخرجة</h2>
              <span className="text-xs font-bold text-[#0D9488] bg-[#0D9488]/10 px-3 py-1 rounded-full">
                تأكد من مطابقة الأرقام للورقة الأصلية
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">اسم التحليل / الأشعة</label>
                <input
                  value={testTitle}
                  onChange={(e) => setTestTitle(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">التصنيف</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="input-field"
                >
                  <option value="تحاليل عامة">تحاليل عامة</option>
                  <option value="تحاليل متخصصة">تحاليل متخصصة</option>
                  <option value="أشعات">أشعات</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">الملخص المبدئي</label>
              <textarea
                rows={3}
                value={summaryAr}
                onChange={(e) => setSummaryAr(e.target.value)}
                className="input-field"
              />
            </div>

            {analysisType === 'lab' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold">القيم المستخرجة</h3>
                  <button
                    type="button"
                    onClick={addValueRow}
                    className="text-xs font-bold text-[#0F6CBD] inline-flex items-center gap-1 hover:underline"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة مؤشر</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[#475569]">
                        <th className="py-2 text-right">اسم المؤشر</th>
                        <th className="py-2">القيمة</th>
                        <th className="py-2">الوحدة</th>
                        <th className="py-2">الحد الأدنى</th>
                        <th className="py-2">الحد الأعلى</th>
                        <th className="py-2">حذف</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {values.map((row, idx) => (
                        <tr key={row.key || idx}>
                          <td className="py-2 pl-2 min-w-[150px]">
                            <input
                              value={row.name}
                              onChange={(e) => updateRow(idx, 'name', e.target.value)}
                              className="input-field py-1.5 text-xs"
                            />
                          </td>
                          <td className="py-2 px-1 w-24">
                            <input
                              type="number"
                              step="any"
                              value={row.value}
                              onChange={(e) => updateRow(idx, 'value', e.target.value)}
                              className="input-field py-1.5 text-xs ltr-value text-center"
                            />
                          </td>
                          <td className="py-2 px-1 w-24">
                            <input
                              value={row.unit}
                              onChange={(e) => updateRow(idx, 'unit', e.target.value)}
                              className="input-field py-1.5 text-xs ltr-value text-center"
                            />
                          </td>
                          <td className="py-2 px-1 w-24">
                            <input
                              type="number"
                              step="any"
                              value={row.low}
                              onChange={(e) => updateRow(idx, 'low', e.target.value)}
                              className="input-field py-1.5 text-xs ltr-value text-center"
                            />
                          </td>
                          <td className="py-2 px-1 w-24">
                            <input
                              type="number"
                              step="any"
                              value={row.high}
                              onChange={(e) => updateRow(idx, 'high', e.target.value)}
                              className="input-field py-1.5 text-xs ltr-value text-center"
                            />
                          </td>
                          <td className="py-2 text-center">
                            <button
                              type="button"
                              onClick={() => removeValueRow(idx)}
                              className="p-1.5 text-[#DC2626] hover:bg-red-50 rounded-lg"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmAndSave}
                className="btn-gradient flex-1"
              >
                {saving ? 'جاري حفظ التقرير...' : 'اعتماد النتيجة وعرض التقرير الكامل'}
              </button>
              <button
                type="button"
                onClick={() => setStep('upload')}
                className="btn-outline sm:w-40"
              >
                إعادة الرفع
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
