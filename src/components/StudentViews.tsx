import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import type { ChartConfiguration } from 'chart.js/auto';
import {
  BarChart3,
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Filter,
  History,
  Mic,
  MicOff,
  QrCode,
  RotateCcw,
  Save,
  Search,
  Send,
  Shield,
  SlidersHorizontal,
  Star,
  Wand2,
  X,
} from 'lucide-react';
import { apiRequest, downloadAuthenticatedBlob } from '../api.ts';
import { LANGUAGE_LABELS, TRANSLATIONS } from '../i18n.ts';
import { ChartCard } from './ChartCard.tsx';
import type {
  CatalogData,
  FeedbackFormItem,
  HistorySummary,
  LanguageCode,
  PageId,
  SemesterTrackingItem,
  SubmissionTimelineEvent,
} from '../types.ts';

interface StudentDashboardData {
  student: {
    id: number;
    department_id: number;
    course_id: number;
    proctor_faculty_id?: number | null;
    proctor_name?: string | null;
    proctor_employee_code?: string | null;
    department_name: string;
    course_code?: string;
    course_name: string;
    semester_name?: string;
    academic_year_label?: string;
    roll_number: string;
  } | null;
  activeForms: FeedbackFormItem[];
  mySubmissions: Array<{
    id: number;
    form_id: number;
    subject_id: number;
    status: string;
    is_anonymous: number;
    submitted_at: string;
    subject_name: string;
    subject_code: string;
  }>;
  pendingRequests?: Array<{
    id: number;
    form_id: number;
    subject_id: number;
    faculty_id: number | null;
    status: 'pending' | 'in_progress' | 'completed';
    request_note: string;
    requested_at: string;
    completed_at: string | null;
    form_title: string;
    close_date: string;
    subject_code: string;
    short_code?: string | null;
    subject_name: string;
    semester_name: string;
    faculty_name: string | null;
    proctor_name: string | null;
  }>;
  progress: {
    submittedCount: number;
    draftCount: number;
    totalAvailable: number;
    completionPercent: number;
  };
  eightSemesterTracking: SemesterTrackingItem[];
  leaderboard: Array<{
    code: string;
    department_name: string;
    enrolled_students: number;
    completed_evaluations: number;
    participation_rate: number;
  }>;
  notifications: Array<{
    id: number;
    title: string;
    message: string;
    category: string;
    created_at: string;
  }>;
}

interface StudentDashboardProps {
  onNavigate: (page: PageId) => void;
  onSelectFormForSubmission: (formId: number, subjectId?: number, editEntry?: HistoryRow | null) => void;
}

export interface HistoryRow {
  id: number;
  form_id: number;
  subject_id: number;
  status: 'draft' | 'submitted';
  is_anonymous: number;
  comment_text: string;
  submitted_at: string;
  updated_at: string;
  form_title: string;
  close_date: string;
  is_active: number;
  can_edit: boolean;
  subject_code: string;
  short_code?: string | null;
  elective_group?: string | null;
  subject_name: string;
  course_code?: string;
  course_name?: string;
  semester_name?: string;
  roll_number?: string;
  department_name: string;
  faculty_name: string | null;
  receipt_number?: string;
  sentiment?: string | null;
  primary_category?: string | null;
  urgency_level?: string | null;
  timeline?: SubmissionTimelineEvent[];
  custom_responses?: Array<{ question_id: number; response_value: string; numeric_score: number | null }>;
  teaching_quality: number;
  communication: number;
  punctuality: number;
  subject_knowledge: number;
  methodology: number;
  classroom_environment: number;
  infrastructure: number;
  overall_satisfaction: number;
}

export function StudentDashboardView({
  onNavigate,
  onSelectFormForSubmission,
}: StudentDashboardProps) {
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [qrModal, setQrModal] = useState<{
    formId: number;
    qrToken: string;
    title: string;
    qrDataUrl: string;
    targetUrl: string;
  } | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiRequest<StudentDashboardData>('/students/dashboard')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  async function openQrCode(formId: number, qrToken: string, title: string) {
    setQrError(null);
    setCopiedUrl(false);
    try {
      const lookupKey = qrToken || String(formId);
      const res = await apiRequest<{ qrDataUrl: string; targetUrl: string; form?: { qr_token?: string } }>(
        `/feedback/forms/qr/${encodeURIComponent(lookupKey)}`
      );
      setQrModal({
        formId,
        qrToken: res.form?.qr_token || qrToken,
        title,
        qrDataUrl: res.qrDataUrl,
        targetUrl: res.targetUrl,
      });
    } catch (err) {
      setQrError(err instanceof Error ? err.message : 'Unable to load campaign QR code.');
    }
  }

  function copyLink(url: string) {
    navigator.clipboard?.writeText(url).catch(() => null);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="h-64 animate-pulse rounded-xl bg-slate-200 lg:col-span-2 dark:bg-slate-800" />
          <div className="h-64 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      {/* Progress & Enrollment Summary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 md:col-span-2 dark:border-slate-800 dark:bg-[#111C2E]">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Semester Feedback Completion
            </p>
            <span className="font-mono text-sm font-semibold text-[#1E40AF] tabular-nums dark:text-blue-400">
              {data.progress.completionPercent}%
            </span>
          </div>
          <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-[#1E40AF] transition-all duration-300 dark:bg-blue-500"
              style={{ width: `${data.progress.completionPercent}%` }}
            />
          </div>
          <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">
            {data.progress.submittedCount} submitted · {data.progress.draftCount} saved drafts ·{' '}
            {data.progress.totalAvailable} active campaigns
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111C2E]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Enrolled Program</p>
          <p className="mt-1.5 font-mono text-base font-bold tracking-tight text-[#1E40AF] dark:text-blue-400">
            {data.student?.roll_number || '24SUUBECS0001'}
          </p>
          <p className="mt-1 text-xs font-semibold text-slate-900 dark:text-white">
            {data.student?.course_code ? `${data.student.course_code} · ` : ''}
            {data.student?.course_name || 'B.E. Computer Science & Engineering'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {data.student?.department_name || 'Computer Science & Engineering'} ·{' '}
            {data.student?.semester_name || 'Semester 5'}
          </p>
          {data.student?.proctor_name && (
            <p className="mt-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
              Proctor: {data.student.proctor_name}
              {data.student.proctor_employee_code ? ` (${data.student.proctor_employee_code})` : ''}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111C2E]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Quick Actions</p>
          <div className="mt-3 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => onNavigate('feedback-submit')}
              className="w-full rounded-lg bg-[#1E40AF] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A] transition-colors dark:bg-blue-600"
            >
              Start Evaluation
            </button>
            <button
              type="button"
              onClick={() => onNavigate('feedback-history')}
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              View Submission History
            </button>
          </div>
        </div>
      </div>

      {/* 8-Semester Progression & Feedback Tracking */}
      {data.eightSemesterTracking?.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111C2E]">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                8-Semester Academic &amp; Feedback Tracking
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Semester 1 to Semester 8 milestone overview for {data.student?.department_name || 'your department'}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="text-xs font-medium text-[#1E40AF] hover:underline dark:text-blue-400"
            >
              Update Enrollment &amp; Semester
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {data.eightSemesterTracking.map((sem) => (
              <div
                key={sem.semester_id}
                className={`rounded-lg border p-3 ${
                  sem.is_enrolled_semester
                    ? 'border-[#1E40AF] bg-blue-50/60 dark:border-blue-500 dark:bg-blue-950/40'
                    : sem.status === 'Completed'
                    ? 'border-emerald-200 bg-emerald-50/40 dark:border-emerald-900/60 dark:bg-emerald-950/20'
                    : 'border-slate-200 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-900/40'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                    S{sem.term_order}
                  </span>
                  <span
                    className={`text-[10px] font-semibold ${
                      sem.is_enrolled_semester
                        ? 'text-[#1E40AF] dark:text-blue-400'
                        : sem.status === 'Completed'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {sem.status}
                  </span>
                </div>
                <p className="mt-1 truncate text-[11px] font-medium text-slate-700 dark:text-slate-300">
                  {sem.academic_year_label}
                </p>
                <div className="mt-2 space-y-0.5 border-t border-slate-200/70 pt-2 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-400">
                  <div className="flex justify-between">
                    <span>Subjects</span>
                    <span className="font-mono font-semibold tabular-nums">{sem.department_subjects}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Feedbacks</span>
                    <span className="font-mono font-semibold tabular-nums text-[#1E40AF] dark:text-blue-400">
                      {sem.submitted_count}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Online Feedback Requests Sent by Faculty & Proctors */}
      {(data.pendingRequests?.length ?? 0) > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111C2E]">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Online Feedback Requests Assigned to You
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Direct evaluation requests from your subject instructors and assigned proctor.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#1E40AF] dark:text-blue-400">
              {data.pendingRequests!.filter((r) => r.status !== 'completed').length} pending ·{' '}
              {data.pendingRequests!.filter((r) => r.status === 'completed').length} completed
            </span>
          </div>
          <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
            {data.pendingRequests!.map((req) => (
              <div key={req.id} className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#1E40AF] dark:text-blue-400">
                      {req.subject_code}
                      {req.short_code ? ` (${req.short_code})` : ''}
                    </span>
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {req.subject_name}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                        req.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                          : req.status === 'in_progress'
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                      }`}
                    >
                      {req.status === 'completed' ? 'Completed' : req.status === 'in_progress' ? 'Draft Saved' : 'Pending'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {req.semester_name} · Faculty: {req.faculty_name || 'Department Faculty'}
                    {req.proctor_name ? ` · Proctor: ${req.proctor_name}` : ''} · Closes{' '}
                    <span className="font-mono">{req.close_date}</span>
                  </p>
                  {req.request_note && (
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{req.request_note}</p>
                  )}
                </div>
                <div className="shrink-0">
                  {req.status !== 'completed' ? (
                    <button
                      type="button"
                      onClick={() => onSelectFormForSubmission(req.form_id, req.subject_id)}
                      className="rounded-lg bg-[#1E40AF] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E3A8A] dark:bg-blue-600"
                    >
                      Complete Evaluation
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigate('feedback-history')}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      View Receipt
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Split: Active Campaigns + Notifications/Leaderboard */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111C2E]">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Active Feedback Campaigns
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Select a campaign to evaluate your courses or scan a campaign QR code for mobile submission.
            </p>
            {qrError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                {qrError}
              </div>
            )}

            <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
              {data.activeForms.length === 0 ? (
                <p className="py-6 text-sm text-slate-500">No active feedback campaigns at this time.</p>
              ) : (
                data.activeForms.map((form) => {
                  const submittedForForm = data.mySubmissions.filter(
                    (s) => s.form_id === form.id && s.status === 'submitted'
                  ).length;
                  return (
                    <div key={form.id} className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{form.title}</p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {form.semester_name} · Code:{' '}
                          <span className="font-mono font-semibold text-[#1E40AF] dark:text-blue-400">{form.qr_token}</span> · Closes{' '}
                          <span className="font-mono text-slate-700 dark:text-slate-300">{form.close_date}</span> ·{' '}
                          {submittedForForm > 0 ? `${submittedForForm} submitted` : 'Pending'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openQrCode(form.id, form.qr_token, form.title)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          QR Code
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectFormForSubmission(form.id)}
                          className="rounded-lg bg-[#0B192C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors dark:bg-blue-600 dark:hover:bg-blue-500"
                        >
                          Open Form
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Department Aggregate Participation Leaderboard */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111C2E]">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Department Participation Leaderboard
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Aggregate response rates only — individual student ratings remain confidential.
                </p>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    <th className="py-2 font-medium">Department</th>
                    <th className="py-2 text-right font-medium">Evaluations</th>
                    <th className="py-2 text-right font-medium">Participation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {data.leaderboard.map((row) => (
                    <tr key={row.code}>
                      <td className="py-2.5 font-medium text-slate-800 dark:text-slate-200">
                        {row.department_name}{' '}
                        <span className="font-mono text-slate-400">({row.code})</span>
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {row.completed_evaluations}
                      </td>
                      <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-[#1E40AF] dark:text-blue-400">
                        {row.participation_rate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Notifications & Deadline Reminders */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111C2E]">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#1E40AF] dark:text-blue-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Campaign &amp; Deadline Reminders
              </h2>
            </div>
            <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
              {data.notifications.map((n) => (
                <div key={n.id} className="py-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{n.title}</p>
                    <span className="font-mono text-[11px] text-slate-400">{n.category}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">{n.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* QR Code Modal */}
      {qrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111C2E]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">Direct QR Feedback Access</h3>
                <p className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-300">{qrModal.title}</p>
                <p className="mt-0.5 font-mono text-[11px] text-[#1E40AF] dark:text-blue-400">
                  Campaign Token: {qrModal.qrToken}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQrModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 flex justify-center rounded-xl border border-slate-200 bg-white p-4">
              <img src={qrModal.qrDataUrl} alt="Feedback form QR code" className="h-48 w-48" />
            </div>
            <a
              href={qrModal.targetUrl}
              className="mt-3 block break-all text-center font-mono text-[11px] text-[#1E40AF] underline hover:text-[#1E3A8A] dark:text-blue-400"
            >
              {qrModal.targetUrl}
            </a>
            <div className="mt-4 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => copyLink(qrModal.targetUrl)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {copiedUrl ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedUrl ? 'Copied Link' : 'Copy Link'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = qrModal.formId;
                  setQrModal(null);
                  onSelectFormForSubmission(id);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#1E40AF] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A] dark:bg-blue-600"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Form
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// PAGE 6: FEEDBACK SUBMISSION PAGE (MULTI-LANGUAGE, STAR, SLIDER, RADIO, TEXT)
// ---------------------------------------------------------------------------
interface FeedbackSubmitViewProps {
  catalog: CatalogData | null;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  preselectedFormId?: number | null;
  preselectedSubjectId?: number | null;
  editingEntry?: HistoryRow | null;
  onDoneNavigate: (page: PageId) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const DEFAULT_RATINGS = {
  teaching_quality: 4,
  communication: 4,
  punctuality: 5,
  subject_knowledge: 5,
  methodology: 4,
  classroom_environment: 4,
  infrastructure: 4,
  overall_satisfaction: 4,
};

const RATING_PRESETS: Array<{
  id: string;
  label: string;
  scoreSummary: string;
  values: typeof DEFAULT_RATINGS;
}> = [
  {
    id: 'exemplary',
    label: 'Exemplary',
    scoreSummary: '5.0',
    values: {
      teaching_quality: 5,
      communication: 5,
      punctuality: 5,
      subject_knowledge: 5,
      methodology: 5,
      classroom_environment: 5,
      infrastructure: 5,
      overall_satisfaction: 5,
    },
  },
  {
    id: 'strong',
    label: 'Strong',
    scoreSummary: '4.5',
    values: {
      teaching_quality: 4.5,
      communication: 4.5,
      punctuality: 5,
      subject_knowledge: 5,
      methodology: 4.5,
      classroom_environment: 4.5,
      infrastructure: 4,
      overall_satisfaction: 4.5,
    },
  },
  {
    id: 'satisfactory',
    label: 'Satisfactory',
    scoreSummary: '3.5',
    values: {
      teaching_quality: 3.5,
      communication: 3.5,
      punctuality: 4,
      subject_knowledge: 4,
      methodology: 3.5,
      classroom_environment: 3.5,
      infrastructure: 3.5,
      overall_satisfaction: 3.5,
    },
  },
  {
    id: 'needs_attention',
    label: 'Needs Attention',
    scoreSummary: '2.0',
    values: {
      teaching_quality: 2,
      communication: 2.5,
      punctuality: 2.5,
      subject_knowledge: 3,
      methodology: 2,
      classroom_environment: 2,
      infrastructure: 2,
      overall_satisfaction: 2,
    },
  },
  {
    id: 'reset',
    label: 'Reset Default',
    scoreSummary: '4.0',
    values: DEFAULT_RATINGS,
  },
];

export function FeedbackSubmitView({
  catalog,
  language,
  onChangeLanguage,
  preselectedFormId,
  preselectedSubjectId,
  editingEntry,
  onDoneNavigate,
}: FeedbackSubmitViewProps) {
  const t = TRANSLATIONS[language];
  const [forms, setForms] = useState<FeedbackFormItem[]>([]);
  const [historyEntries, setHistoryEntries] = useState<HistoryRow[]>([]);
  const [studentMeta, setStudentMeta] = useState<{
    department_id: number;
    semester_id?: number;
    roll_number?: string;
    pendingSubjectIds: number[];
  } | null>(null);
  const [selectedFormId, setSelectedFormId] = useState<number>(preselectedFormId || 0);
  const [departmentId, setDepartmentId] = useState<number>(0);
  const [courseId, setCourseId] = useState<number>(0);
  const [semesterId, setSemesterId] = useState<number>(0);
  const [subjectId, setSubjectId] = useState<number>(preselectedSubjectId || 0);
  const [isAnonymous, setIsAnonymous] = useState<boolean>(true);
  const [commentText, setCommentText] = useState<string>('');
  const [ratings, setRatings] = useState(DEFAULT_RATINGS);
  const [activePreset, setActivePreset] = useState<string>('custom');
  const [customResponses, setCustomResponses] = useState<Record<number, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Voice dictation & AI comment polish states
  const [isListening, setIsListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [aiRefining, setAiRefining] = useState(false);
  const [aiTips, setAiTips] = useState<string[]>([]);

  const loadFormsAndHistory = useCallback(async () => {
    const [formsRes, histRes, dashRes] = await Promise.all([
      apiRequest<{ forms: FeedbackFormItem[] }>('/feedback/forms'),
      apiRequest<{ history: HistoryRow[] }>('/feedback/history').catch(() => ({ history: [] as HistoryRow[] })),
      apiRequest<{
        student: { department_id: number; roll_number: string; semester_name?: string } | null;
        pendingRequests?: Array<{ subject_id: number }>;
      }>('/students/dashboard').catch(() => ({ student: null, pendingRequests: [] })),
    ]);

    const active = formsRes.forms.filter((f) => f.is_active === 1);
    setForms(active);
    setHistoryEntries(histRes.history || []);

    if (dashRes.student) {
      const matchedSem = (catalog?.semesters ?? []).find((s) => s.name === dashRes.student?.semester_name);
      setStudentMeta({
        department_id: dashRes.student.department_id,
        semester_id: matchedSem?.id,
        roll_number: dashRes.student.roll_number,
        pendingSubjectIds: (dashRes.pendingRequests || []).map((p) => p.subject_id),
      });
      if (!editingEntry && !preselectedSubjectId && departmentId === 0) {
        setDepartmentId(dashRes.student.department_id);
        if (matchedSem) setSemesterId(matchedSem.id);
      }
    }

    if (editingEntry) {
      setSelectedFormId(editingEntry.form_id);
      setSubjectId(editingEntry.subject_id);
      setIsAnonymous(Boolean(editingEntry.is_anonymous));
      setCommentText(editingEntry.comment_text || '');
      setRatings({
        teaching_quality: editingEntry.teaching_quality || 4,
        communication: editingEntry.communication || 4,
        punctuality: editingEntry.punctuality || 4,
        subject_knowledge: editingEntry.subject_knowledge || 4,
        methodology: editingEntry.methodology || 4,
        classroom_environment: editingEntry.classroom_environment || 4,
        infrastructure: editingEntry.infrastructure || 4,
        overall_satisfaction: editingEntry.overall_satisfaction || 4,
      });
      if (editingEntry.custom_responses?.length) {
        const mapped: Record<number, string> = {};
        editingEntry.custom_responses.forEach((cr) => {
          mapped[cr.question_id] = cr.response_value;
        });
        setCustomResponses(mapped);
      }
    } else if (preselectedFormId) {
      setSelectedFormId(preselectedFormId);
    } else if (active.length > 0 && !selectedFormId) {
      setSelectedFormId(active[0].id);
    }
  }, [catalog?.semesters, editingEntry, preselectedFormId, preselectedSubjectId]);

  useEffect(() => {
    loadFormsAndHistory();
  }, [loadFormsAndHistory]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const activeForm = useMemo(
    () => forms.find((f) => f.id === selectedFormId) || forms[0] || null,
    [forms, selectedFormId]
  );

  const filteredSubjects = useMemo(() => {
    let list = catalog?.subjects ?? [];
    if (departmentId) list = list.filter((s) => s.department_id === departmentId);
    if (courseId) list = list.filter((s) => s.course_id === courseId);
    if (semesterId) list = list.filter((s) => s.semester_id === semesterId);
    return list;
  }, [catalog, departmentId, courseId, semesterId]);

  useEffect(() => {
    if (!editingEntry && preselectedSubjectId) {
      setSubjectId(preselectedSubjectId);
    }
  }, [preselectedSubjectId, editingEntry]);

  useEffect(() => {
    if (!editingEntry && filteredSubjects.length > 0 && !filteredSubjects.some((s) => s.id === subjectId)) {
      if (preselectedSubjectId && (catalog?.subjects ?? []).some((s) => s.id === preselectedSubjectId)) {
        setSubjectId(preselectedSubjectId);
      } else {
        setSubjectId(filteredSubjects[0].id);
      }
    }
  }, [filteredSubjects, subjectId, editingEntry, preselectedSubjectId, catalog]);

  const selectedSubject = useMemo(
    () => (catalog?.subjects ?? []).find((s) => s.id === subjectId) || null,
    [catalog, subjectId]
  );

  // Build Multi-Subject Evaluation Queue for current form
  const evaluationQueue = useMemo(() => {
    const allSubs = catalog?.subjects ?? [];
    let baseList = filteredSubjects;
    if (baseList.length === 0 && studentMeta) {
      baseList = allSubs.filter(
        (s) =>
          s.department_id === studentMeta.department_id &&
          (!studentMeta.semester_id || s.semester_id === studentMeta.semester_id)
      );
    }
    if (baseList.length === 0) baseList = allSubs;

    const statusBySubject = new Map<number, string>();
    (activeForm?.existingSubmissions ?? []).forEach((s) => {
      statusBySubject.set(s.subject_id, s.status);
    });

    const pendingSet = new Set(studentMeta?.pendingSubjectIds ?? []);
    return baseList.slice(0, 10).map((sub) => {
      const subStatus = statusBySubject.get(sub.id);
      const state: 'submitted' | 'draft' | 'pending' =
        subStatus === 'submitted' ? 'submitted' : subStatus === 'draft' ? 'draft' : 'pending';
      return {
        subject: sub,
        state,
        isAssignedRequest: pendingSet.has(sub.id),
      };
    });
  }, [catalog?.subjects, filteredSubjects, studentMeta, activeForm]);

  const queueSubmittedCount = useMemo(
    () => evaluationQueue.filter((q) => q.state === 'submitted').length,
    [evaluationQueue]
  );

  function selectQueueSubject(targetSubId: number) {
    setSubjectId(targetSubId);
    setBanner(null);
    setAiTips([]);
    if (!activeForm) return;
    const matchedDraftOrEntry = historyEntries.find(
      (h) => h.form_id === activeForm.id && h.subject_id === targetSubId
    );
    if (matchedDraftOrEntry) {
      setIsAnonymous(Boolean(matchedDraftOrEntry.is_anonymous));
      setCommentText(matchedDraftOrEntry.comment_text || '');
      setRatings({
        teaching_quality: matchedDraftOrEntry.teaching_quality || 4,
        communication: matchedDraftOrEntry.communication || 4,
        punctuality: matchedDraftOrEntry.punctuality || 4,
        subject_knowledge: matchedDraftOrEntry.subject_knowledge || 4,
        methodology: matchedDraftOrEntry.methodology || 4,
        classroom_environment: matchedDraftOrEntry.classroom_environment || 4,
        infrastructure: matchedDraftOrEntry.infrastructure || 4,
        overall_satisfaction: matchedDraftOrEntry.overall_satisfaction || 4,
      });
      const respMap: Record<number, string> = {};
      (matchedDraftOrEntry.custom_responses ?? []).forEach((cr) => {
        respMap[cr.question_id] = cr.response_value;
      });
      setCustomResponses(respMap);
      setActivePreset('custom');
    } else if (!editingEntry) {
      setCommentText('');
      setRatings(DEFAULT_RATINGS);
      setCustomResponses({});
      setActivePreset('reset');
    }
  }

  const alreadySubmittedForSubject = useMemo(() => {
    if (!activeForm || !subjectId || editingEntry) return false;
    return Boolean(
      activeForm.existingSubmissions?.some((s) => s.subject_id === subjectId && s.status === 'submitted')
    );
  }, [activeForm, subjectId, editingEntry]);

  const completionPercent = useMemo(() => {
    let filled = 0;
    const total = 3 + (activeForm?.questions?.length ?? 0);
    if (selectedFormId) filled++;
    if (subjectId) filled++;
    if (commentText.trim().length >= 5) filled++;
    for (const q of activeForm?.questions ?? []) {
      if ((customResponses[q.id] || '').trim().length > 0) filled++;
    }
    return Math.min(100, Math.round((filled / Math.max(1, total)) * 100));
  }, [selectedFormId, subjectId, commentText, activeForm, customResponses]);

  function applyPreset(presetId: string, values: typeof DEFAULT_RATINGS) {
    setRatings(values);
    setActivePreset(presetId);
  }

  function updateDimensionRating(key: keyof typeof DEFAULT_RATINGS, val: number) {
    setRatings((prev) => ({ ...prev, [key]: val }));
    setActivePreset('custom');
  }

  function toggleVoiceDictation() {
    setVoiceNote(null);
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      setInterimTranscript('');
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRecCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRecCtor) {
      setVoiceNote(
        'Voice dictation is not supported in this browser. Please use Chrome/Edge or select a Guided Feedback Prompt below.'
      );
      return;
    }

    const langTagMap: Record<LanguageCode, string> = {
      en: 'en-IN',
      hi: 'hi-IN',
      kn: 'kn-IN',
      te: 'te-IN',
    };

    const rec = new SpeechRecCtor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = langTagMap[language] || 'en-IN';
    rec.onresult = (ev) => {
      let finalChunk = '';
      let interimChunk = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const resItem = ev.results[i];
        const transcript = resItem[0]?.transcript || '';
        if (resItem.isFinal) {
          finalChunk += transcript + ' ';
        } else {
          interimChunk += transcript;
        }
      }
      if (finalChunk.trim()) {
        setCommentText((prev) => (prev.trim() ? `${prev.trim()} ${finalChunk.trim()}` : finalChunk.trim()));
      }
      setInterimTranscript(interimChunk);
    };
    rec.onerror = (ev) => {
      setIsListening(false);
      setInterimTranscript('');
      setVoiceNote(`Microphone note: ${ev.error || 'Dictation paused'}.`);
    };
    rec.onend = () => {
      setIsListening(false);
      setInterimTranscript('');
    };

    recognitionRef.current = rec;
    try {
      rec.start();
      setIsListening(true);
    } catch {
      setVoiceNote('Unable to access microphone. Check browser site permissions.');
      setIsListening(false);
    }
  }

  const guidedPrompts = useMemo(() => {
    const subjLabel = selectedSubject?.name || 'this course';
    return [
      {
        label: 'Teaching Clarity',
        snippet: `Concepts in ${subjLabel} are explained systematically with clear real-world engineering examples.`,
      },
      {
        label: 'Hands-On Labs',
        snippet: `Laboratory demonstrations and coding sessions effectively reinforce the syllabus modules.`,
      },
      {
        label: 'Pacing & Problem Solving',
        snippet: `Lecture pacing is balanced; allocating extra time for numerical derivations and past paper problems would help.`,
      },
      {
        label: 'Lab Infrastructure',
        snippet: `Classroom projection and laboratory systems worked well, though upgraded lab software packages are welcome.`,
      },
      {
        label: 'Study Materials',
        snippet: `Sharing concise unit notes and curated practice exercises ahead of internals would further improve preparation.`,
      },
    ];
  }, [selectedSubject?.name]);

  function appendPromptSnippet(snippet: string) {
    setCommentText((prev) => {
      const clean = prev.trim();
      if (!clean) return snippet;
      if (clean.includes(snippet)) return prev;
      return `${clean} ${snippet}`;
    });
  }

  async function polishCommentWithAi() {
    if (commentText.trim().length < 6) {
      setVoiceNote('Enter or dictate a short draft comment first so AI can refine it.');
      return;
    }
    setVoiceNote(null);
    setAiRefining(true);
    try {
      const res = await apiRequest<{
        refined_comment: string;
        constructive_tips: string[];
      }>('/ai/refine-comment', {
        method: 'POST',
        body: JSON.stringify({
          comment_text: commentText,
          subject_name: selectedSubject?.name || 'Course Evaluation',
          overall_satisfaction: ratings.overall_satisfaction,
          language,
        }),
      });
      if (res.refined_comment) {
        setCommentText(res.refined_comment);
      }
      setAiTips(res.constructive_tips || []);
    } catch (err) {
      setVoiceNote(err instanceof Error ? err.message : 'Unable to refine comment right now.');
    } finally {
      setAiRefining(false);
    }
  }

  async function submitEvaluation(
    targetStatus: 'draft' | 'submitted',
    e?: FormEvent,
    advanceToNext = false
  ) {
    if (e) e.preventDefault();
    if (!activeForm || !subjectId) {
      setBanner({ type: 'error', text: 'Please select a feedback campaign and subject.' });
      return;
    }
    setBanner(null);
    setSubmitting(true);
    try {
      const responseArray = (activeForm.questions ?? []).map((q) => ({
        question_id: q.id,
        response_value: customResponses[q.id] || '',
        numeric_score: q.question_type === 'star' || q.question_type === 'slider' ? Number(customResponses[q.id]) || null : null,
      }));

      const res = await apiRequest<{ message: string; receipt_number?: string; ai_sentiment?: string }>(
        '/feedback/submit',
        {
          method: 'POST',
          body: JSON.stringify({
            form_id: activeForm.id,
            subject_id: subjectId,
            status: targetStatus,
            is_anonymous: isAnonymous,
            comment_text: commentText,
            ratings,
            responses: responseArray,
            allow_edit_before_deadline: Boolean(editingEntry),
          }),
        }
      );

      await loadFormsAndHistory();

      if (advanceToNext) {
        const nextPending = evaluationQueue.find(
          (q) => q.subject.id !== subjectId && q.state !== 'submitted'
        );
        if (nextPending) {
          selectQueueSubject(nextPending.subject.id);
          setBanner({
            type: 'success',
            text: `${res.message}${res.receipt_number ? ` · Receipt ${res.receipt_number}` : ''} · Advanced to ${nextPending.subject.code}.`,
          });
          return;
        }
      }

      setBanner({
        type: 'success',
        text: `${res.message}${res.receipt_number && targetStatus === 'submitted' ? ` · Receipt ${res.receipt_number}` : ''}${res.ai_sentiment && res.ai_sentiment !== 'pending' ? ` · AI Sentiment: ${res.ai_sentiment}` : ''}`,
      });
    } catch (err) {
      setBanner({ type: 'error', text: err instanceof Error ? err.message : 'Submission failed.' });
    } finally {
      setSubmitting(false);
    }
  }

  const dimensionEntries: Array<{ key: keyof typeof ratings; label: string; control: 'star' | 'slider' }> = [
    { key: 'teaching_quality', label: t.dimensions.teaching_quality, control: 'star' },
    { key: 'communication', label: t.dimensions.communication, control: 'star' },
    { key: 'punctuality', label: t.dimensions.punctuality, control: 'star' },
    { key: 'subject_knowledge', label: t.dimensions.subject_knowledge, control: 'star' },
    { key: 'methodology', label: t.dimensions.methodology, control: 'slider' },
    { key: 'classroom_environment', label: t.dimensions.classroom_environment, control: 'slider' },
    { key: 'infrastructure', label: t.dimensions.infrastructure, control: 'slider' },
    { key: 'overall_satisfaction', label: t.dimensions.overall_satisfaction, control: 'star' },
  ];

  const hasNextPending = evaluationQueue.some((q) => q.subject.id !== subjectId && q.state !== 'submitted');

  return (
    <form onSubmit={(e) => submitEvaluation('submitted', e)} className="space-y-6">
      {/* Header + Language Switcher + Progress */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111C2E]">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">{t.submitFeedbackTitle}</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {t.submitFeedbackSubtitle}
              {studentMeta?.roll_number ? ` · Active SRN: ${studentMeta.roll_number}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={language}
              onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
              aria-label="Feedback interface language"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-[#1E40AF] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                <option key={code} value={code}>
                  {LANGUAGE_LABELS[code]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-600 dark:text-slate-300">{t.completionProgress}</span>
            <span className="font-mono font-semibold text-[#1E40AF] tabular-nums dark:text-blue-400">
              {completionPercent}%
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-[#1E40AF] transition-all duration-200 dark:bg-blue-500"
              style={{ width: `${completionPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Multi-Subject Evaluation Queue */}
      {!editingEntry && evaluationQueue.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111C2E]">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Multi-Subject Evaluation Queue
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Switch between queued courses seamlessly or use Save &amp; Next Subject below to work through all evaluations.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#1E40AF] tabular-nums dark:text-blue-400">
              {queueSubmittedCount} / {evaluationQueue.length} Submitted
            </span>
          </div>

          <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {evaluationQueue.map(({ subject, state, isAssignedRequest }) => {
              const active = subject.id === subjectId;
              return (
                <button
                  key={subject.id}
                  type="button"
                  onClick={() => selectQueueSubject(subject.id)}
                  className={`flex flex-col justify-between rounded-lg border p-3 text-left transition-colors ${
                    active
                      ? 'border-[#1E40AF] bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40'
                      : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/40 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-[#1E40AF] dark:text-blue-400">
                      {subject.code}
                    </span>
                    <span
                      className={`text-[10px] font-semibold ${
                        state === 'submitted'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : state === 'draft'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {state === 'submitted' ? 'Submitted' : state === 'draft' ? 'Draft' : isAssignedRequest ? 'Requested' : 'Pending'}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                    {subject.name}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {subject.faculty_name || 'Department Faculty'}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {banner && (
        <div
          className={`flex items-center justify-between gap-4 rounded-xl border px-5 py-3.5 text-sm ${
            banner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300'
              : 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300'
          }`}
        >
          <span className="flex items-center gap-2">
            {banner.type === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
            {banner.text}
          </span>
          {banner.type === 'success' && (
            <button
              type="button"
              onClick={() => onDoneNavigate('feedback-history')}
              className="shrink-0 font-semibold underline"
            >
              View History
            </button>
          )}
        </div>
      )}

      {alreadySubmittedForSubject && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          Duplicate protection: You already submitted feedback for {selectedSubject?.name}. Visit Feedback History to edit before the campaign deadline.
        </div>
      )}

      {/* Academic Selectors */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111C2E]">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">{t.selectCampaign}</label>
            <select
              value={selectedFormId}
              disabled={Boolean(editingEntry)}
              onChange={(e) => setSelectedFormId(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {forms.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.title} (Closes {f.close_date})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">{t.selectDepartment}</label>
            <select
              value={departmentId}
              disabled={Boolean(editingEntry)}
              onChange={(e) => {
                setDepartmentId(Number(e.target.value));
                setCourseId(0);
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value={0}>All Departments</option>
              {(catalog?.departments ?? []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">{t.selectCourse}</label>
            <select
              value={courseId}
              disabled={Boolean(editingEntry)}
              onChange={(e) => setCourseId(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value={0}>All Courses</option>
              {(catalog?.courses ?? [])
                .filter((c) => !departmentId || c.department_id === departmentId)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">{t.selectSemester}</label>
            <select
              value={semesterId}
              disabled={Boolean(editingEntry)}
              onChange={(e) => setSemesterId(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value={0}>All Semesters</option>
              {(catalog?.semesters ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.academic_year_label})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">{t.selectSubject}</label>
            <select
              value={subjectId}
              disabled={Boolean(editingEntry)}
              onChange={(e) => selectQueueSubject(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              {filteredSubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code}{s.short_code ? ` (${s.short_code})` : ''} · {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">{t.assignedInstructor}</label>
            <div className="mt-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200">
              <span>{selectedSubject?.faculty_name || 'Department Faculty'}</span>
              {selectedSubject?.elective_group && selectedSubject.elective_group !== 'Core' && (
                <span className="ml-2 text-xs font-normal text-[#1E40AF] dark:text-blue-400">
                  · {selectedSubject.elective_group}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 8 Rating Dimensions + Quick Rating Presets */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111C2E]">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 lg:flex-row lg:items-center dark:border-slate-800">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Core Academic &amp; Infrastructure Ratings
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Use a quick rating preset to set a baseline, then fine-tune individual dimensions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
            {RATING_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id, preset.values)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  activePreset === preset.id
                    ? 'bg-white text-[#1E40AF] shadow-sm dark:bg-[#111C2E] dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {preset.id === 'reset' && <RotateCcw className="h-3 w-3" />}
                <span>{preset.label}</span>
                <span className="font-mono text-[10px] opacity-75">{preset.scoreSummary}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
          {dimensionEntries.map((dim) => (
            <div key={dim.key} className="space-y-2 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <label className="text-sm font-medium text-slate-800 dark:text-slate-200">{dim.label}</label>
                <span className="font-mono text-sm font-semibold text-[#1E40AF] tabular-nums dark:text-blue-400">
                  {ratings[dim.key].toFixed(1)} / 5.0
                </span>
              </div>
              {dim.control === 'star' ? (
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => updateDimensionRating(dim.key, star)}
                      className="rounded-md p-1 transition-transform hover:scale-110"
                      aria-label={`${dim.label} ${star} stars`}
                    >
                      <Star
                        className={`h-6 w-6 ${
                          star <= ratings[dim.key]
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              ) : (
                <input
                  type="range"
                  min={1}
                  max={5}
                  step={0.5}
                  value={ratings[dim.key]}
                  onChange={(e) => updateDimensionRating(dim.key, Number(e.target.value))}
                  className="w-full accent-[#1E40AF]"
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Custom Questionnaire Items (Radio, Star, Slider, Text) */}
      {(activeForm?.questions?.length ?? 0) > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111C2E]">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Campaign-Specific Questions
          </h3>
          <div className="mt-5 space-y-5">
            {activeForm!.questions.map((q) => {
              let options: string[] = [];
              if (q.options_json) {
                try {
                  options = JSON.parse(q.options_json) as string[];
                } catch {
                  options = [];
                }
              }
              return (
                <div key={q.id} className="space-y-2">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {q.question_text}{' '}
                    <span className="text-xs font-normal text-slate-400">· {q.category}</span>
                  </p>
                  {q.question_type === 'radio' && options.length > 0 && (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {options.map((opt) => (
                        <label
                          key={opt}
                          className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors ${
                            customResponses[q.id] === opt
                              ? 'border-[#1E40AF] bg-blue-50/70 text-[#0B192C] dark:border-blue-500 dark:bg-blue-950/40 dark:text-white'
                              : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q-${q.id}`}
                            value={opt}
                            checked={customResponses[q.id] === opt}
                            onChange={() => setCustomResponses((prev) => ({ ...prev, [q.id]: opt }))}
                            className="accent-[#1E40AF]"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  )}
                  {(q.question_type === 'star' || q.question_type === 'slider') && (
                    <div className="flex items-center gap-4">
                      <input
                        type="range"
                        min={1}
                        max={5}
                        step={0.5}
                        value={Number(customResponses[q.id]) || 4}
                        onChange={(e) => setCustomResponses((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        className="w-64 accent-[#1E40AF]"
                      />
                      <span className="font-mono text-sm font-semibold text-[#1E40AF] tabular-nums dark:text-blue-400">
                        {(Number(customResponses[q.id]) || 4).toFixed(1)} / 5.0
                      </span>
                    </div>
                  )}
                  {q.question_type === 'text' && (
                    <input
                      type="text"
                      value={customResponses[q.id] || ''}
                      onChange={(e) => setCustomResponses((prev) => ({ ...prev, [q.id]: e.target.value }))}
                      placeholder="Enter your response..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Written Comments, Voice Dictation, Guided Prompts & Anonymity Toggle */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111C2E]">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <label className="block text-sm font-semibold text-slate-900 dark:text-white">
              {t.writtenCommentsLabel}
            </label>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Speak naturally using voice dictation, insert a guided prompt starter, or polish clarity before submitting.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleVoiceDictation}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                isListening
                  ? 'border-red-300 bg-red-50 text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              {isListening ? 'Stop Dictation' : 'Voice Dictate'}
            </button>
            <button
              type="button"
              disabled={aiRefining}
              onClick={polishCommentWithAi}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-medium text-[#1E40AF] hover:bg-blue-100 disabled:opacity-60 whitespace-nowrap dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
            >
              <Wand2 className="h-3.5 w-3.5" />
              {aiRefining ? 'Refining...' : 'Refine Tone (AI)'}
            </button>
          </div>
        </div>

        {/* Guided Prompt Starters */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Guided Prompts:</span>
          {guidedPrompts.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => appendPromptSnippet(p.snippet)}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#1E40AF] hover:text-[#1E40AF] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-blue-500 dark:hover:text-blue-400"
            >
              + {p.label}
            </button>
          ))}
        </div>

        {isListening && (
          <div className="mt-2.5 rounded-lg border border-blue-200 bg-blue-50/60 px-3 py-2 text-xs text-[#1E40AF] dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-300">
            Listening via microphone ({language.toUpperCase()})...
            {interimTranscript ? ` "${interimTranscript}"` : ' Speak clearly to append to your comment.'}
          </div>
        )}

        {voiceNote && (
          <div className="mt-2.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
            {voiceNote}
          </div>
        )}

        <textarea
          rows={4}
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder={t.writtenCommentsPlaceholder}
          className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#1E40AF] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
        />

        {aiTips.length > 0 && (
          <div className="mt-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
            <p className="font-semibold">Constructive Feedback Highlights Applied:</p>
            <ul className="mt-1 list-disc pl-4 space-y-0.5">
              {aiTips.map((tip, i) => (
                <li key={i}>{tip}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-5 flex flex-col justify-between gap-4 border-t border-slate-200 pt-5 sm:flex-row sm:items-center dark:border-slate-800">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="mt-1 h-4 w-4 rounded accent-[#1E40AF]"
            />
            <div>
              <span className="flex items-center gap-1.5 text-sm font-medium text-slate-900 dark:text-white">
                <Shield className="h-4 w-4 text-[#1E40AF] dark:text-blue-400" />
                {t.anonymousLabel}
              </span>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.anonymousHint}</p>
            </div>
          </label>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitEvaluation('draft')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Save className="h-4 w-4" />
              {t.saveDraft}
            </button>
            {!editingEntry && hasNextPending && (
              <button
                type="button"
                disabled={submitting || alreadySubmittedForSubject}
                onClick={() => submitEvaluation('submitted', undefined, true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B192C] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60 transition-colors dark:bg-slate-800 dark:hover:bg-blue-600"
              >
                Save &amp; Next Subject
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
            <button
              type="submit"
              disabled={submitting || alreadySubmittedForSubject}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1E40AF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E3A8A] disabled:opacity-60 transition-colors dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Saving...' : editingEntry ? t.updateEvaluation : t.submitEvaluation}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
// PAGE 7: ADVANCED FEEDBACK HISTORY (FILTERS, CHARTS, TIMELINE & TRANSCRIPT PDF)
// ---------------------------------------------------------------------------
interface FeedbackHistoryProps {
  isDark?: boolean;
  onEditSubmission: (row: HistoryRow) => void;
  onStartNew: () => void;
  onOpenVerifiedReceipt?: (receiptNumber: string, token: string) => void;
}

export function FeedbackHistoryView({
  isDark = false,
  onEditSubmission,
  onStartNew,
  onOpenVerifiedReceipt,
}: FeedbackHistoryProps) {
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [summary, setSummary] = useState<HistorySummary | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'submitted' | 'draft'>('all');
  const [semesterFilter, setSemesterFilter] = useState<string>('all');
  const [minRatingFilter, setMinRatingFilter] = useState<number>(0);
  const [chartMode, setChartMode] = useState<'bar' | 'radar'>('bar');

  // Detail & Timeline Modal
  const [detailRow, setDetailRow] = useState<HistoryRow | null>(null);
  const [detailTab, setDetailTab] = useState<'receipt' | 'timeline'>('receipt');
  const [detailQr, setDetailQr] = useState<{
    receiptNumber: string;
    receiptToken: string;
    qrDataUrl: string;
    verifyUrl: string;
  } | null>(null);
  const [qrOnlyModal, setQrOnlyModal] = useState<{
    row: HistoryRow;
    receiptNumber: string;
    receiptToken: string;
    qrDataUrl: string;
    verifyUrl: string;
  } | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);
  const [copiedVerify, setCopiedVerify] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ history: HistoryRow[]; summary?: HistorySummary }>('/feedback/history')
      .then((res) => {
        setHistory(res.history || []);
        setSummary(res.summary || null);
      })
      .finally(() => setLoading(false));
  }, []);

  const semesterOptions = useMemo(() => {
    const set = new Set<string>();
    history.forEach((h) => {
      if (h.semester_name) set.add(h.semester_name);
    });
    return Array.from(set);
  }, [history]);

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return history.filter((row) => {
      if (statusFilter !== 'all' && row.status !== statusFilter) return false;
      if (semesterFilter !== 'all' && row.semester_name !== semesterFilter) return false;
      if (minRatingFilter > 0 && Number(row.overall_satisfaction || 0) < minRatingFilter) return false;
      if (q) {
        const hay = `${row.receipt_number || ''} ${row.subject_code} ${row.short_code || ''} ${row.subject_name} ${row.faculty_name || ''} ${row.comment_text || ''} ${row.form_title}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [history, searchQuery, statusFilter, semesterFilter, minRatingFilter]);

  const comparisonChartConfig = useMemo<ChartConfiguration | null>(() => {
    if (filteredHistory.length === 0) return null;
    const sample = filteredHistory.slice(0, 6);

    if (chartMode === 'radar') {
      const topSubjects = sample.slice(0, 3);
      const colors = [
        { border: '#1E40AF', bg: 'rgba(30, 64, 175, 0.16)' },
        { border: '#059669', bg: 'rgba(5, 150, 105, 0.14)' },
        { border: '#D97706', bg: 'rgba(217, 119, 6, 0.14)' },
      ];
      return {
        type: 'radar',
        data: {
          labels: [
            'Teaching',
            'Communication',
            'Punctuality',
            'Knowledge',
            'Methodology',
            'Environment',
            'Infrastructure',
            'Overall',
          ],
          datasets: topSubjects.map((row, idx) => ({
            label: row.short_code || row.subject_code,
            data: [
              row.teaching_quality,
              row.communication,
              row.punctuality,
              row.subject_knowledge,
              row.methodology,
              row.classroom_environment,
              row.infrastructure,
              row.overall_satisfaction,
            ],
            borderColor: colors[idx % colors.length].border,
            backgroundColor: colors[idx % colors.length].bg,
            borderWidth: 2,
          })),
        },
        options: {
          scales: {
            r: {
              min: 0,
              max: 5,
              ticks: { stepSize: 1 },
            },
          },
        },
      };
    }

    return {
      type: 'bar',
      data: {
        labels: sample.map((r) => r.short_code || r.subject_code),
        datasets: [
          {
            label: 'Teaching Quality',
            data: sample.map((r) => r.teaching_quality),
            backgroundColor: '#1E40AF',
            borderRadius: 4,
          },
          {
            label: 'Subject Knowledge',
            data: sample.map((r) => r.subject_knowledge),
            backgroundColor: '#0EA5E9',
            borderRadius: 4,
          },
          {
            label: 'Infrastructure',
            data: sample.map((r) => r.infrastructure),
            backgroundColor: '#D97706',
            borderRadius: 4,
          },
          {
            label: 'Overall Score',
            data: sample.map((r) => r.overall_satisfaction),
            backgroundColor: '#059669',
            borderRadius: 4,
          },
        ],
      },
      options: {
        scales: {
          y: {
            min: 0,
            max: 5,
            ticks: { stepSize: 1 },
          },
        },
      },
    };
  }, [filteredHistory, chartMode]);

  async function openReceiptModal(row: HistoryRow, initialTab: 'receipt' | 'timeline' = 'receipt') {
    setDetailRow(row);
    setDetailTab(initialTab);
    setDetailQr(null);
    setQrError(null);
    try {
      const qrRes = await apiRequest<{
        receiptNumber: string;
        receiptToken: string;
        qrDataUrl: string;
        verifyUrl: string;
      }>(`/feedback/submissions/${row.id}/qr`);
      setDetailQr(qrRes);
    } catch (err) {
      setQrError(err instanceof Error ? err.message : 'Unable to generate receipt QR.');
    }
  }

  async function openQrModal(row: HistoryRow) {
    setQrError(null);
    setCopiedVerify(false);
    try {
      const qrRes = await apiRequest<{
        receiptNumber: string;
        receiptToken: string;
        qrDataUrl: string;
        verifyUrl: string;
      }>(`/feedback/submissions/${row.id}/qr`);
      setQrOnlyModal({ row, ...qrRes });
    } catch (err) {
      setQrError(err instanceof Error ? err.message : 'Unable to generate receipt QR.');
    }
  }

  function copyVerifyUrl(url: string) {
    navigator.clipboard?.writeText(url).catch(() => null);
    setCopiedVerify(true);
    setTimeout(() => setCopiedVerify(false), 2000);
  }

  function previewScannedDetails(receiptNumber: string, receiptToken: string, verifyUrl: string) {
    if (onOpenVerifiedReceipt) {
      onOpenVerifiedReceipt(receiptNumber, receiptToken);
    } else {
      window.location.href = verifyUrl;
    }
  }

  function downloadConsolidatedTranscript() {
    const qs = new URLSearchParams();
    if (statusFilter !== 'all') qs.set('status', statusFilter);
    if (semesterFilter !== 'all') qs.set('semester', semesterFilter);
    if (searchQuery.trim()) qs.set('q', searchQuery.trim());
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const roll = history[0]?.roll_number || 'Student';
    downloadAuthenticatedBlob(
      `/feedback/history/consolidated.pdf${suffix}`,
      `SNPSU_Feedback_Transcript_${roll}.pdf`
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((k) => (
            <div key={k} className="h-24 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  const totalEntries = summary?.total_entries ?? history.length;
  const submittedCount = summary?.submitted_count ?? history.filter((h) => h.status === 'submitted').length;
  const draftCount = summary?.draft_count ?? history.filter((h) => h.status === 'draft').length;
  const avgScore =
    summary?.avg_overall ??
    (history.length > 0
      ? Math.round((history.reduce((s, r) => s + Number(r.overall_satisfaction || 0), 0) / history.length) * 100) / 100
      : null);

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111C2E]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Evaluations</p>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums dark:text-white">
            {totalEntries}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Showing {filteredHistory.length} matching filters
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111C2E]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Verified Submissions</p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
            {submittedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">QR receipts &amp; PDFs active</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111C2E]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Saved Drafts</p>
          <p className="mt-2 font-mono text-2xl font-bold text-amber-700 tabular-nums dark:text-amber-400">
            {draftCount}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Editable before campaign deadline</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111C2E]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Average Rating Given</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#1E40AF] tabular-nums dark:text-blue-400">
            {avgScore !== null ? `${avgScore.toFixed(2)} / 5` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Across 8 evaluation dimensions</p>
        </div>
      </div>

      {/* Dimension Comparison Analytics Chart */}
      {comparisonChartConfig && (
        <div className="space-y-3">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-[#1E40AF] dark:text-blue-400" />
              <span className="text-sm font-semibold text-slate-900 dark:text-white">
                Evaluation Dimension Comparison Across Courses
              </span>
            </div>
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setChartMode('bar')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  chartMode === 'bar'
                    ? 'bg-white text-[#1E40AF] shadow-sm dark:bg-[#111C2E] dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                Course Bars
              </button>
              <button
                type="button"
                onClick={() => setChartMode('radar')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  chartMode === 'radar'
                    ? 'bg-white text-[#1E40AF] shadow-sm dark:bg-[#111C2E] dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                8-Axis Radar
              </button>
            </div>
          </div>
          <ChartCard
            title={chartMode === 'bar' ? 'Ratings by Subject & Dimension' : '8-Dimension Course Radar Profile'}
            subtitle="Dynamically updates based on your active search and semester filters below"
            config={comparisonChartConfig}
            isDark={isDark}
            heightClass="h-64"
            badgeText={`${Math.min(6, filteredHistory.length)} course(s)`}
          />
        </div>
      )}

      {/* Search, Filters & Submission Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111C2E]">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Feedback Submission History</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Search past evaluations, inspect chronological audit timelines, download verified receipts, or export a consolidated PDF transcript.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {history.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={downloadConsolidatedTranscript}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E40AF]/30 bg-blue-50/70 px-3.5 py-2 text-xs font-semibold text-[#1E40AF] hover:bg-blue-100 whitespace-nowrap dark:border-blue-500/40 dark:bg-blue-950/40 dark:text-blue-300"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Consolidated PDF
                </button>
                <button
                  type="button"
                  onClick={() => downloadAuthenticatedBlob('/feedback/history/export/csv', 'feedback_submission_history.csv')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onStartNew}
              className="rounded-lg bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A] whitespace-nowrap dark:bg-blue-600"
            >
              New Evaluation
            </button>
          </div>
        </div>

        {/* Multi-Filter Controls */}
        {history.length > 0 && (
          <div className="mt-4 grid grid-cols-1 gap-3 border-y border-slate-200 py-4 md:grid-cols-12 dark:border-slate-800">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search subject, faculty, receipt ID, or comment..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-[#1E40AF] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 md:col-span-3 dark:bg-slate-900">
              {(['all', 'submitted', 'draft'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`flex-1 rounded-md px-2 py-1 text-xs font-medium capitalize transition-colors ${
                    statusFilter === st
                      ? 'bg-white text-[#1E40AF] shadow-sm dark:bg-[#111C2E] dark:text-blue-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 md:col-span-2">
              <Filter className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <select
                value={semesterFilter}
                onChange={(e) => setSemesterFilter(e.target.value)}
                aria-label="Filter by semester"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value="all">All Semesters</option>
                {semesterOptions.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 md:col-span-2">
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <select
                value={minRatingFilter}
                onChange={(e) => setMinRatingFilter(Number(e.target.value))}
                aria-label="Filter by minimum rating"
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              >
                <option value={0}>All Ratings</option>
                <option value={4.5}>4.5+ Stars</option>
                <option value={4}>4.0+ Stars</option>
                <option value={3}>3.0+ Stars</option>
              </select>
            </div>
          </div>
        )}

        {qrError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {qrError}
          </div>
        )}

        {history.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              You have not saved or submitted any course evaluations yet.
            </p>
            <button
              type="button"
              onClick={onStartNew}
              className="mt-3 rounded-lg bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A]"
            >
              Submit First Evaluation
            </button>
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No feedback records matched your active search and filter criteria.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setSemesterFilter('all');
                setMinRatingFilter(0);
              }}
              className="mt-2 text-xs font-semibold text-[#1E40AF] underline dark:text-blue-400"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2.5 font-medium">Subject &amp; Receipt</th>
                  <th className="py-2.5 font-medium">Instructor</th>
                  <th className="py-2.5 font-medium">Status &amp; Sentiment</th>
                  <th className="py-2.5 text-right font-medium">Overall</th>
                  <th className="py-2.5 text-right font-medium">Updated</th>
                  <th className="py-2.5 text-right font-medium">Receipt, Timeline &amp; QR</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredHistory.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 pr-4">
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        <span className="font-mono text-xs text-[#1E40AF] dark:text-blue-400">
                          {row.subject_code}
                          {row.short_code ? ` (${row.short_code})` : ''}
                        </span>{' '}
                        · {row.subject_name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono">{row.receipt_number || `SNPSU-REC-${String(row.id).padStart(5, '0')}`}</span>
                        {' · '}
                        {row.semester_name ? `${row.semester_name} · ` : ''}
                        {row.is_anonymous ? 'Anonymous' : 'Named'}
                      </p>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-700 dark:text-slate-300">
                      {row.faculty_name || 'Department Faculty'}
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          row.status === 'submitted'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {row.status === 'submitted' ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Clock className="h-3.5 w-3.5" />
                        )}
                        {row.status === 'submitted' ? 'Submitted' : 'Draft'}
                      </span>
                      {row.sentiment && (
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          AI: {row.sentiment}
                        </p>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono font-semibold tabular-nums text-[#1E40AF] dark:text-blue-400">
                      {row.overall_satisfaction ? `${row.overall_satisfaction.toFixed(1)} / 5` : '—'}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono text-xs text-slate-500 tabular-nums">
                      {String(row.updated_at || row.submitted_at).slice(0, 10)}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openReceiptModal(row, 'receipt')}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Eye className="h-3 w-3" />
                          Receipt
                        </button>
                        <button
                          type="button"
                          onClick={() => openReceiptModal(row, 'timeline')}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <History className="h-3 w-3" />
                          Timeline
                        </button>
                        <button
                          type="button"
                          onClick={() => openQrModal(row)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <QrCode className="h-3 w-3" />
                          QR
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadAuthenticatedBlob(
                              `/feedback/submissions/${row.id}/receipt/pdf`,
                              `SNPSU_Receipt_${row.subject_code}_${row.id}.pdf`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded border border-[#1E40AF]/30 bg-blue-50/70 px-2.5 py-1 text-xs font-medium text-[#1E40AF] hover:bg-blue-100 dark:border-blue-500/40 dark:bg-blue-950/40 dark:text-blue-300 dark:hover:bg-blue-900/50"
                        >
                          <Download className="h-3 w-3" />
                          PDF
                        </button>
                        {row.can_edit && (
                          <button
                            type="button"
                            onClick={() => onEditSubmission(row)}
                            className="inline-flex items-center gap-1 rounded bg-[#0B192C] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#1E40AF] dark:bg-blue-600"
                          >
                            <Edit3 className="h-3 w-3" />
                            Edit
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Receipt & Chronological Submission Audit Timeline Modal */}
      {detailRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111C2E]">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {detailRow.receipt_number || `SNPSU-REC-${String(detailRow.id).padStart(5, '0')}`} · {detailRow.subject_name}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {detailRow.roll_number || '24SCUBEECS1388'} · {detailRow.subject_code}
                  {detailRow.short_code ? ` (${detailRow.short_code})` : ''} · {detailRow.faculty_name || 'Department Faculty'}
                </p>
              </div>
              <button type="button" onClick={() => setDetailRow(null)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setDetailTab('receipt')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  detailTab === 'receipt'
                    ? 'bg-white text-[#1E40AF] shadow-sm dark:bg-[#111C2E] dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                Receipt &amp; QR Breakdown
              </button>
              <button
                type="button"
                onClick={() => setDetailTab('timeline')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  detailTab === 'timeline'
                    ? 'bg-white text-[#1E40AF] shadow-sm dark:bg-[#111C2E] dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                Audit Timeline ({detailRow.timeline?.length || 1})
              </button>
            </div>

            {detailTab === 'receipt' ? (
              <>
                <div className="mt-4 grid grid-cols-1 gap-4 border-t border-b border-slate-200 py-4 sm:grid-cols-12 dark:border-slate-800">
                  <div className="grid grid-cols-2 gap-2.5 text-xs sm:col-span-8">
                    <div>Teaching Quality: <strong className="font-mono">{detailRow.teaching_quality}/5</strong></div>
                    <div>Communication: <strong className="font-mono">{detailRow.communication}/5</strong></div>
                    <div>Punctuality: <strong className="font-mono">{detailRow.punctuality}/5</strong></div>
                    <div>Knowledge: <strong className="font-mono">{detailRow.subject_knowledge}/5</strong></div>
                    <div>Methodology: <strong className="font-mono">{detailRow.methodology}/5</strong></div>
                    <div>Environment: <strong className="font-mono">{detailRow.classroom_environment}/5</strong></div>
                    <div>Infrastructure: <strong className="font-mono">{detailRow.infrastructure}/5</strong></div>
                    <div>Overall: <strong className="font-mono text-[#1E40AF] dark:text-blue-400">{detailRow.overall_satisfaction}/5</strong></div>
                  </div>
                  <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-2.5 sm:col-span-4">
                    {detailQr?.qrDataUrl ? (
                      <img src={detailQr.qrDataUrl} alt="Submission receipt QR code" className="h-24 w-24" />
                    ) : (
                      <div className="flex h-24 w-24 items-center justify-center text-[11px] text-slate-400">Loading QR...</div>
                    )}
                    <span className="mt-1 font-mono text-[10px] text-slate-500">
                      {detailQr?.receiptNumber || detailRow.receipt_number || `SNPSU-REC-${String(detailRow.id).padStart(5, '0')}`}
                    </span>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  {detailRow.comment_text || 'No narrative comment recorded.'}
                </p>

                {detailQr?.verifyUrl && (
                  <p className="mt-3 break-all font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    Scan QR with Google Scan or open:{' '}
                    <a href={detailQr.verifyUrl} className="text-[#1E40AF] underline dark:text-blue-400">
                      {detailQr.verifyUrl}
                    </a>
                  </p>
                )}
              </>
            ) : (
              <div className="mt-4 border-t border-b border-slate-200 py-4 dark:border-slate-800">
                <ol className="space-y-4">
                  {(detailRow.timeline && detailRow.timeline.length > 0
                    ? detailRow.timeline
                    : [
                        {
                          id: 1,
                          submission_id: detailRow.id,
                          event_type: detailRow.status === 'submitted' ? ('submitted' as const) : ('draft_saved' as const),
                          event_title: detailRow.status === 'submitted' ? 'Evaluation Submitted' : 'Draft Saved',
                          event_detail: `${detailRow.subject_code} · ${detailRow.subject_name}`,
                          actor_role: 'student',
                          created_at: detailRow.updated_at || detailRow.submitted_at,
                        },
                      ]
                  ).map((ev, idx) => (
                    <li key={ev.id || idx} className="flex items-start gap-3">
                      <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-slate-50 font-mono text-[11px] font-semibold text-[#1E40AF] dark:border-slate-700 dark:bg-slate-900 dark:text-blue-400">
                        {idx + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">{ev.event_title}</p>
                          <span className="font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                            {ev.created_at}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{ev.event_detail}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              {detailQr && (
                <button
                  type="button"
                  onClick={() => {
                    const qr = detailQr;
                    setDetailRow(null);
                    previewScannedDetails(qr.receiptNumber, qr.receiptToken, qr.verifyUrl);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Scanned Receipt View
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  downloadAuthenticatedBlob(
                    `/feedback/submissions/${detailRow.id}/receipt/pdf`,
                    `SNPSU_Receipt_${detailRow.subject_code}_${detailRow.id}.pdf`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E40AF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A] dark:bg-blue-600"
              >
                <Download className="h-3.5 w-3.5" />
                Download PDF Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {qrOnlyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#111C2E]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Receipt Verification QR
                </h3>
                <p className="mt-1 font-mono text-xs text-[#1E40AF] dark:text-blue-400">
                  {qrOnlyModal.receiptNumber} · {qrOnlyModal.row.roll_number || '24SCUBEECS1388'}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {qrOnlyModal.row.subject_code}
                  {qrOnlyModal.row.short_code ? ` (${qrOnlyModal.row.short_code})` : ''} · {qrOnlyModal.row.subject_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQrOnlyModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 flex justify-center rounded-xl border border-slate-200 bg-white p-4">
              <img src={qrOnlyModal.qrDataUrl} alt="Feedback receipt verification QR" className="h-48 w-48" />
            </div>
            <p className="mt-2.5 text-center text-[11px] text-slate-600 dark:text-slate-300">
              Scan with Google Scan or smartphone camera to view full feedback details.
            </p>
            <a
              href={qrOnlyModal.verifyUrl}
              className="mt-1.5 block break-all text-center font-mono text-[10px] text-[#1E40AF] underline dark:text-blue-400"
            >
              {qrOnlyModal.verifyUrl}
            </a>
            <div className="mt-4 flex flex-col gap-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => copyVerifyUrl(qrOnlyModal.verifyUrl)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {copiedVerify ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedVerify ? 'Copied' : 'Copy Link'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const modal = qrOnlyModal;
                    setQrOnlyModal(null);
                    previewScannedDetails(modal.receiptNumber, modal.receiptToken, modal.verifyUrl);
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#1E40AF] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1E3A8A] dark:bg-blue-600"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View Details
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadAuthenticatedBlob(
                    `/feedback/submissions/${qrOnlyModal.row.id}/receipt/pdf`,
                    `SNPSU_Receipt_${qrOnlyModal.row.subject_code}_${qrOnlyModal.row.id}.pdf`
                  )
                }
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0B192C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] dark:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5" />
                Download PDF Receipt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
