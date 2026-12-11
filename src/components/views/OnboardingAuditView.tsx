import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Loader2,
  Lock,
  Plus,
  Sparkles,
  Upload,
} from 'lucide-react';
import { ASSET_IMAGES } from '../../data/pingalData';
import { validateResumeInput, type EntitlementSummary } from '../../lib/careerEngine';
import type { ResumeAuditResult } from '../../types/pingal';
import { ProgressRing } from '../ui/MotionPrimitives';

interface OnboardingAuditViewProps {
  audit: ResumeAuditResult | null;
  entitlements: EntitlementSummary;
  isPro: boolean;
  existingPlanTargets: string[];
  onAuditComplete: (result: ResumeAuditResult) => void;
  onVerifySkill: (skillName: string) => void;
  onAddMissingSkillToPlan: (skillName: string) => void;
  onContinueToRoles: () => void;
  onOpenPricing: (context: string) => void;
  onNotify: (msg: string) => void;
}

export function OnboardingAuditView({
  audit,
  entitlements,
  isPro,
  existingPlanTargets,
  onAuditComplete,
  onVerifySkill,
  onAddMissingSkillToPlan,
  onContinueToRoles,
  onOpenPricing,
  onNotify,
}: OnboardingAuditViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [resumeText, setResumeText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFilePicked = (file: File | null) => {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.pdf') && !lower.endsWith('.docx') && !lower.endsWith('.txt')) {
      setErrorMsg('Supported formats are PDF, DOCX, and TXT resumes.');
      return;
    }
    setErrorMsg(null);
    setSelectedFile(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0] ?? null;
    handleFilePicked(dropped);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFilePicked(e.target.files?.[0] ?? null);
  };

  const runDiagnostic = async () => {
    if (!entitlements.canScanResume) {
      onOpenPricing('Unlimited AI Resume Scans & Bullet Rewrites');
      return;
    }

    if (!selectedFile) {
      const check = validateResumeInput(resumeText);
      if (!check.valid) {
        setErrorMsg(check.error ?? 'Please upload a resume file or paste your resume text.');
        return;
      }
    }

    setErrorMsg(null);
    setIsScanning(true);

    try {
      let response: Response;
      if (selectedFile) {
        const formData = new FormData();
        formData.append('resumeFile', selectedFile);
        response = await fetch('/api/resume/audit', {
          method: 'POST',
          body: formData,
        });
      } else {
        response = await fetch('/api/resume/audit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resumeText,
            fileName: 'Uploaded_Resume.txt',
          }),
        });
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Resume audit failed. Please verify server configuration.');
      }

      onAuditComplete(data as ResumeAuditResult);
      onNotify(
        `Resume diagnostic complete (ATS ${data.atsScore}/100) — Skills, Role Matches & Job Feed updated.`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach AI diagnostic engine.';
      setErrorMsg(msg);
    } finally {
      setIsScanning(false);
    }
  };

  const subMetrics = audit
    ? [
        { label: 'ATS Formatting', value: audit.formattingScore, bar: 'bg-indigo-500' },
        { label: 'Impact Metrics', value: audit.impactMetricsScore, bar: 'bg-cyan-400' },
        { label: 'Action Verbs', value: audit.actionVerbsScore, bar: 'bg-emerald-400' },
        { label: 'Section Completeness', value: audit.completenessScore, bar: 'bg-indigo-400' },
      ]
    : [];

  const isSkillInPlan = (skillName: string) => {
    const lower = skillName.toLowerCase();
    return existingPlanTargets.some(
      (target) => target.toLowerCase().includes(lower) || lower.includes(target.toLowerCase()),
    );
  };

  return (
    <div className="space-y-10">
      {/* Hero Split: Left Smart Upload Zone, Right HD Editorial Visual & Live Status */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 lg:p-8 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-medium text-cyan-300 tracking-wide">
              Step 1 · AI Resume Ingestion & Deep Diagnostic Onboarding
            </p>
            <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-slate-50 leading-tight">
              Benchmark your campus resume against Indian & global hiring standards.
            </h1>
            <p className="text-sm lg:text-base text-slate-400 max-w-2xl leading-relaxed">
              Upload your PDF or DOCX resume (or paste its contents) to run Pingal’s dual
              diagnostic engine—automatically calibrating your Skill Competency Matrix, Role Match
              scores, 30-Day Plan, and Smart Job Feed.
            </p>
          </div>

          {/* Drag & Drop Smart Portal */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-xl border border-dashed p-5 transition-colors ${
              isDragging
                ? 'border-cyan-400 bg-cyan-500/10'
                : 'border-white/15 bg-[#07090E]/70 hover:border-indigo-400/50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={handleFileChange}
              className="sr-only"
              id="resume-file-input"
            />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-lg bg-indigo-500/15 text-indigo-300 shrink-0">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-100">
                    {selectedFile ? selectedFile.name : 'Drop your PDF or DOCX resume here'}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Max 6 MB · Indian & global ATS parser ·{' '}
                    <span className="font-mono-num text-slate-300">
                      {entitlements.scansRemaining === 'unlimited'
                        ? 'Unlimited Pro scans'
                        : `${entitlements.scansRemaining} of 2 free scans remaining`}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 rounded-lg border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                Browse File
              </button>
            </div>
          </div>

          {/* Or Paste Resume Text Directly */}
          <div className="space-y-2">
            <label htmlFor="resume-paste-textarea" className="block text-xs font-medium text-slate-300">
              Or paste your resume text directly
            </label>
            <textarea
              id="resume-paste-textarea"
              value={resumeText}
              onChange={(e) => {
                setResumeText(e.target.value);
                setSelectedFile(null);
              }}
              rows={4}
              placeholder="Paste your education, internships, projects, and technical or business skills here to run your live AI diagnostic..."
              className="w-full rounded-lg border border-white/[0.1] bg-[#07090E] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={runDiagnostic}
              disabled={isScanning}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-500 hover:bg-indigo-400 disabled:opacity-60 text-sm font-semibold text-white transition-colors whitespace-nowrap"
            >
              {isScanning ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              {isScanning ? 'Running Dual AI Audit...' : 'Run Dual AI Resume Audit'}
            </button>

            <button
              type="button"
              onClick={onContinueToRoles}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/15 hover:border-cyan-400/50 text-sm font-medium text-slate-200 hover:text-cyan-200 transition-colors whitespace-nowrap"
            >
              Continue to Role Matcher
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right Editorial Resume Review Card (Replaces 3D Slop) */}
        <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#0D111A] overflow-hidden flex flex-col justify-between">
          <div className="relative h-64 lg:h-72 w-full bg-[#111622] overflow-hidden border-b border-white/[0.08]">
            <img
              src={ASSET_IMAGES.featureResume}
              alt="Clean executive desk with printed curriculum vitae and laptop"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D111A] via-[#0D111A]/25 to-transparent" />
            {isScanning && (
              <div className="absolute inset-0 bg-[#07090E]/75 backdrop-blur-xs flex flex-col items-center justify-center gap-3 p-6 text-center">
                <Loader2 className="w-8 h-8 text-cyan-300 animate-spin" />
                <p className="text-sm font-semibold text-slate-50">
                  Analyzing ATS structure & skill proof...
                </p>
                <p className="text-xs text-slate-400">
                  Evaluating impact metrics, action verbs, and Indian & global role fit.
                </p>
              </div>
            )}
          </div>

          <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-cyan-300">What Pingal Audits</p>
              <h2 className="text-base font-semibold text-slate-100">
                {audit
                  ? `Latest Verified ATS Score: ${audit.atsScore}/100`
                  : 'Ready for your first live resume scan'}
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                {audit
                  ? `Last audited ${audit.fileName} on ${audit.auditedAt}. Upload an updated version anytime to re-score.`
                  : 'No sample or placeholder scores are pre-loaded. Your report generates strictly from the resume you submit.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-white/[0.08] pt-4 text-xs">
              <div>
                <p className="text-slate-400">ATS Formatting</p>
                <p className="font-mono-num font-semibold text-slate-100 mt-0.5">
                  {audit ? `${audit.formattingScore}/100` : 'Pending scan'}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Impact Metrics</p>
                <p className="font-mono-num font-semibold text-slate-100 mt-0.5">
                  {audit ? `${audit.impactMetricsScore}/100` : 'Pending scan'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dual AI Audit Engine Results (or Honest Empty State) */}
      {!audit ? (
        <section className="rounded-xl border border-white/[0.08] bg-[#0D111A] p-8 text-center space-y-3">
          <div className="w-11 h-11 rounded-xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center mx-auto text-indigo-300">
            <FileText className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-semibold text-slate-100">No resume diagnostic report yet</h2>
          <p className="text-xs text-slate-400 max-w-lg mx-auto leading-relaxed">
            Upload your PDF/DOCX resume or paste your experience above and click{' '}
            <span className="text-slate-200 font-medium">Run Dual AI Resume Audit</span>. Your
            line-by-line bullet rewrites, ATS sub-scores, and extracted skill gaps will appear here.
          </p>
        </section>
      ) : (
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
            <div>
              <h2 className="text-xl font-semibold text-slate-100">Dual AI Audit Report</h2>
              <p className="text-xs text-slate-400 mt-1">
                <span className="text-slate-200">{audit.fileName}</span>
                <span className="mx-2 text-slate-600">·</span>
                <span>Audited {audit.auditedAt}</span>
                <span className="mx-2 text-slate-600">·</span>
                <span className="text-emerald-300">Live AI Diagnostic</span>
              </p>
            </div>
            <button
              type="button"
              onClick={onContinueToRoles}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan-300 hover:text-cyan-200 transition-colors whitespace-nowrap"
            >
              Match Career Tracks
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Engine 1: Resume Feedback & Line-by-Line Rewrites */}
            <div className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-6">
                <ProgressRing
                  value={audit.atsScore}
                  size={104}
                  strokeWidth={8}
                  color={audit.atsScore >= 80 ? '#10B981' : '#6366F1'}
                  label="ATS Index"
                />
                <div className="flex-1 space-y-3">
                  <p className="text-sm text-slate-300 leading-relaxed">{audit.summary}</p>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-2.5">
                    {subMetrics.map((m) => (
                      <div key={m.label} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-400">{m.label}</span>
                          <span className="font-mono-num text-slate-200">{m.value}/100</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                          <div
                            className={`h-full rounded-full ${m.bar}`}
                            style={{ width: `${m.value}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="border-t border-white/[0.08] pt-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-100">
                    Line-by-Line Improvement Suggestions
                  </h3>
                  {!isPro && (
                    <button
                      type="button"
                      onClick={() => onOpenPricing('AI Bullet Rewrites & Unlimited Scans')}
                      className="inline-flex items-center gap-1.5 text-xs text-indigo-300 hover:text-indigo-200"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      Unlock Unlimited AI Rewrites
                    </button>
                  )}
                </div>

                <div className="divide-y divide-white/[0.07]">
                  {audit.suggestions.map((sug, idx) => {
                    const lockedRewrite = !isPro && idx >= 2;
                    return (
                      <div key={sug.id} className="py-4 first:pt-0 last:pb-0 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-slate-200">{sug.section}</span>
                          <span className="text-slate-400">
                            <span
                              className={
                                sug.severity === 'high'
                                  ? 'text-amber-300 font-medium'
                                  : 'text-cyan-300'
                              }
                            >
                              {sug.severity === 'high' ? 'High Priority' : 'Recommended'}
                            </span>
                            <span className="mx-1.5 text-slate-600">·</span>
                            <span className="font-mono-num text-emerald-300">{sug.impactNote}</span>
                          </span>
                        </div>
                        <p className="text-xs text-slate-400">{sug.issue}</p>
                        {lockedRewrite ? (
                          <div className="flex items-center justify-between rounded-lg bg-[#07090E] border border-white/[0.07] px-3.5 py-2.5 text-xs">
                            <span className="text-slate-400">
                              Pro AI bullet rewrite ready for this section.
                            </span>
                            <button
                              type="button"
                              onClick={() => onOpenPricing('AI Resume Bullet Rewrites')}
                              className="text-indigo-300 hover:text-indigo-200 font-medium whitespace-nowrap"
                            >
                              Unlock Pro
                            </button>
                          </div>
                        ) : (
                          <div className="rounded-lg bg-[#07090E] border border-white/[0.07] px-3.5 py-2.5 text-xs text-slate-200 leading-relaxed">
                            <span className="text-emerald-300 font-medium mr-1.5">
                              Suggested Rewrite:
                            </span>
                            {sug.rewrite}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Engine 2: Skill Extraction & Actionable Gap Matrix */}
            <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#0D111A] p-6 flex flex-col justify-between space-y-6">
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">
                    Skill Extraction & Actionable Gap Matrix
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Synced directly to your Skill Matrix—launch verification tests or queue missing
                    skills straight into your 30-Day Plan.
                  </p>
                </div>

                <div className="space-y-5">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-emerald-300">
                        Strong (Evidence in Resume)
                      </span>
                      <span className="font-mono-num text-slate-400">
                        {audit.strongSkills.length}
                      </span>
                    </div>
                    <ul className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                      {audit.strongSkills.map((sk) => (
                        <li
                          key={sk}
                          className="py-2 flex items-center justify-between gap-2 text-sm text-slate-200"
                        >
                          <span>{sk}</span>
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-cyan-300">Needs Verification Test</span>
                      <span className="font-mono-num text-slate-400">
                        {audit.verifySkills.length}
                      </span>
                    </div>
                    <ul className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                      {audit.verifySkills.map((sk) => (
                        <li
                          key={sk}
                          className="py-2 flex items-center justify-between gap-2 text-sm text-slate-200"
                        >
                          <span>{sk}</span>
                          <button
                            type="button"
                            onClick={() => onVerifySkill(sk)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-cyan-300 hover:text-cyan-200 transition-colors whitespace-nowrap shrink-0"
                          >
                            Verify in Arena
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-amber-300">
                        Missing for Industry Standards
                      </span>
                      <span className="font-mono-num text-slate-400">
                        {audit.missingSkills.length}
                      </span>
                    </div>
                    <ul className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                      {audit.missingSkills.map((sk) => {
                        const alreadyQueued = isSkillInPlan(sk);
                        return (
                          <li
                            key={sk}
                            className="py-2 flex items-center justify-between gap-2 text-sm text-slate-300"
                          >
                            <span>{sk}</span>
                            {alreadyQueued ? (
                              <span className="inline-flex items-center gap-1 text-xs text-emerald-300 whitespace-nowrap shrink-0">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                In 30-Day Plan
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onAddMissingSkillToPlan(sk)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                Add to 30-Day Plan
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="border-t border-white/[0.08] pt-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <FileText className="w-4 h-4 text-indigo-400" />
                  <span>Synced with Step 2 role alignment</span>
                </div>
                <button
                  type="button"
                  onClick={onContinueToRoles}
                  className="px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-xs font-semibold text-white transition-colors whitespace-nowrap"
                >
                  Explore Role Matches
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
