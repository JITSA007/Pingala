import 'dotenv/config';
import express, { type NextFunction, type Request, type Response, type Router } from 'express';
import multer from 'multer';
import mammoth from 'mammoth';
import { GoogleGenAI, ThinkingLevel, Type, type GenerateContentParameters } from '@google/genai';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024 },
});

const PRIMARY_MODEL = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function safeJsonParse(rawText: string | undefined): Record<string, unknown> {
  const trimmed = (rawText ?? '{}').trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(unfenced || '{}') as Record<string, unknown>;
}

export function formatCleanError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    const nestedMsg = parsed?.error?.message || parsed?.message;
    if (typeof nestedMsg === 'string' && nestedMsg.trim()) {
      return nestedMsg.trim();
    }
  } catch {
    // not JSON
  }
  if (/503|UNAVAILABLE|high demand/i.test(raw)) {
    return 'AI service is temporarily busy. Please try again in a few seconds.';
  }
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(raw)) {
    return 'AI request rate limit reached. Please wait a moment and retry.';
  }
  return raw.length > 220 ? `${raw.slice(0, 220)}...` : raw;
}

function isRetryableModelError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return /503|500|429|404|NOT_FOUND|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded|ETIMEDOUT|ECONNRESET/i.test(
    msg,
  );
}

async function generateWithFallback(
  ai: GoogleGenAI,
  params: Omit<GenerateContentParameters, 'model'>,
) {
  const attempts: { model: string; stripThinking: boolean; delayMs: number }[] = [
    { model: PRIMARY_MODEL, stripThinking: false, delayMs: 0 },
    { model: PRIMARY_MODEL, stripThinking: false, delayMs: 500 },
    { model: FALLBACK_MODEL, stripThinking: true, delayMs: 250 },
    { model: FALLBACK_MODEL, stripThinking: true, delayMs: 800 },
  ];

  let lastError: unknown;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await new Promise((r) => setTimeout(r, attempt.delayMs));
    }
    try {
      const config =
        attempt.stripThinking && params.config
          ? (() => {
              const { thinkingConfig: _omit, ...rest } = params.config;
              return rest;
            })()
          : params.config;

      return await ai.models.generateContent({
        ...params,
        model: attempt.model,
        config,
      });
    } catch (err) {
      lastError = err;
      if (!isRetryableModelError(err)) {
        throw err;
      }
    }
  }
  throw lastError;
}

export function createApiRouter(): Router {
  const router = express.Router();

  router.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'pingal-api' });
  });

  // Step 1 & 2: Dual AI Resume Diagnostic Audit Engine (supports PDF, DOCX, TXT, or pasted text)
  router.post(
    '/resume/audit',
    upload.single('resumeFile'),
    async (req: Request, res: Response) => {
      try {
        const file = req.file;
        let resumeText = typeof req.body?.resumeText === 'string' ? req.body.resumeText.trim() : '';
        const fileName =
          file?.originalname ||
          (typeof req.body?.fileName === 'string' && req.body.fileName.trim()) ||
          'Uploaded_Resume.txt';

        let pdfInlinePart: { inlineData: { mimeType: string; data: string } } | null = null;

        if (file) {
          const lower = file.originalname.toLowerCase();
          if (lower.endsWith('.pdf') || file.mimetype === 'application/pdf') {
            pdfInlinePart = {
              inlineData: {
                mimeType: 'application/pdf',
                data: file.buffer.toString('base64'),
              },
            };
          } else if (
            lower.endsWith('.docx') ||
            file.mimetype ===
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          ) {
            const extracted = await mammoth.extractRawText({ buffer: file.buffer });
            resumeText = extracted.value.trim();
          } else {
            resumeText = file.buffer.toString('utf-8').trim();
          }
        }

        if (!pdfInlinePart && resumeText.length < 40) {
          res.status(400).json({
            error:
              'Please upload a valid PDF/DOCX resume or paste at least 40 characters of resume text.',
          });
          return;
        }

        const ai = getGeminiClient();

        const promptText = `You are Pingal's Principal Placement & ATS Diagnostic Auditor for Indian undergraduate and postgraduate students applying to Indian product companies, MNC GCCs, consulting firms, and global roles.
Analyze the student resume thoroughly and return a strict JSON diagnostic report:
1. Evaluate ATS compatibility, formatting clarity, quantified impact metrics, strong action verbs, and section completeness (each integer 0-100).
2. Categorize claimed and inferred skills into strongSkills (well-proven with metrics/projects), verifySkills (claimed but needs industry verification testing), and missingSkills (critical gaps for Indian/global hiring standards).
3. Provide 3 to 5 concrete line-by-line suggestions with exact upgraded resume bullet rewrites.
4. Recommend the top 3-4 matching role IDs exclusively from this exact allowlist:
   ['swe-fullstack', 'ai-ml-engineer', 'data-scientist', 'cloud-cyber', 'apm-product', 'biz-analyst', 'mgmt-consulting', 'fin-ib', 'growth-marketing', 'ops-hr'].
Keep text crisp, specific, and grounded strictly in the provided resume.`;

        const contents = pdfInlinePart
          ? { parts: [pdfInlinePart, { text: promptText }] }
          : `${promptText}\n\nRESUME CONTENT (${fileName}):\n${resumeText.slice(0, 24000)}`;

        const response = await generateWithFallback(ai, {
          contents,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                atsScore: { type: Type.INTEGER },
                formattingScore: { type: Type.INTEGER },
                impactMetricsScore: { type: Type.INTEGER },
                actionVerbsScore: { type: Type.INTEGER },
                completenessScore: { type: Type.INTEGER },
                summary: { type: Type.STRING },
                strongSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                verifySkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                topRoleIds: { type: Type.ARRAY, items: { type: Type.STRING } },
                suggestions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      section: { type: Type.STRING },
                      severity: { type: Type.STRING },
                      issue: { type: Type.STRING },
                      rewrite: { type: Type.STRING },
                      impactNote: { type: Type.STRING },
                    },
                    required: ['section', 'severity', 'issue', 'rewrite', 'impactNote'],
                  },
                },
              },
              required: [
                'atsScore',
                'formattingScore',
                'impactMetricsScore',
                'actionVerbsScore',
                'completenessScore',
                'summary',
                'strongSkills',
                'verifySkills',
                'missingSkills',
                'topRoleIds',
                'suggestions',
              ],
            },
          },
        });

        const parsed = safeJsonParse(response.text);
        const allowedRoles = new Set([
          'swe-fullstack',
          'ai-ml-engineer',
          'data-scientist',
          'cloud-cyber',
          'apm-product',
          'biz-analyst',
          'mgmt-consulting',
          'fin-ib',
          'growth-marketing',
          'ops-hr',
        ]);

        const filteredRoles = Array.isArray(parsed.topRoleIds)
          ? parsed.topRoleIds.filter((r: string) => allowedRoles.has(r))
          : [];

        res.json({
          id: `audit_${Date.now()}`,
          fileName,
          auditedAt: new Date().toISOString().slice(0, 10),
          atsScore: Math.max(0, Math.min(100, Number(parsed.atsScore) || 74)),
          formattingScore: Math.max(0, Math.min(100, Number(parsed.formattingScore) || 78)),
          impactMetricsScore: Math.max(0, Math.min(100, Number(parsed.impactMetricsScore) || 70)),
          actionVerbsScore: Math.max(0, Math.min(100, Number(parsed.actionVerbsScore) || 76)),
          completenessScore: Math.max(0, Math.min(100, Number(parsed.completenessScore) || 80)),
          summary: String(parsed.summary || 'Diagnostic completed.'),
          strongSkills: Array.isArray(parsed.strongSkills) ? parsed.strongSkills.slice(0, 8) : [],
          verifySkills: Array.isArray(parsed.verifySkills) ? parsed.verifySkills.slice(0, 8) : [],
          missingSkills: Array.isArray(parsed.missingSkills) ? parsed.missingSkills.slice(0, 8) : [],
          topRoleIds: filteredRoles.length > 0 ? filteredRoles : ['swe-fullstack', 'apm-product'],
          suggestions: (Array.isArray(parsed.suggestions) ? parsed.suggestions : [])
            .slice(0, 5)
            .map((s: Record<string, string>, idx: number) => ({
              id: `sug_${Date.now()}_${idx}`,
              section: s.section || 'Resume Section',
              severity: s.severity === 'high' || s.severity === 'low' ? s.severity : 'medium',
              issue: s.issue || '',
              rewrite: s.rewrite || '',
              impactNote: s.impactNote || '+4 ATS clarity',
            })),
          source: 'gemini',
        });
      } catch (err) {
        const message = formatCleanError(err, 'Failed to audit resume.');
        console.error('Resume audit error:', message);
        res.status(502).json({ error: message });
      }
    },
  );

  // Step 4: Adaptive AI Day-by-Day Improvement Plan Generator
  router.post('/plan/adaptive', async (req: Request, res: Response) => {
    try {
      const { primaryRoleTitle, weakSkills, missingSkills } = req.body ?? {};
      if (!primaryRoleTitle) {
        res.status(400).json({ error: 'primaryRoleTitle is required.' });
        return;
      }

      const ai = getGeminiClient();

      const response = await generateWithFallback(ai, {
        contents: `Generate a targeted 6-milestone Day 1 to Day 30 placement improvement roadmap for an Indian university student targeting "${String(primaryRoleTitle).slice(0, 80)}".
Weak skills to close: ${(Array.isArray(weakSkills) ? weakSkills : []).join(', ') || 'System Design, Case Structuring'}.
Missing industry skills: ${(Array.isArray(missingSkills) ? missingSkills : []).join(', ') || 'Cloud CI/CD, SQL Cohorts'}.
Return concise, high-impact actionable drills with day numbers (1, 3, 7, 14, 21, 30).`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    day: { type: Type.INTEGER },
                    phase: { type: Type.STRING },
                    title: { type: Type.STRING },
                    skillTarget: { type: Type.STRING },
                    domain: { type: Type.STRING },
                    durationMinutes: { type: Type.INTEGER },
                    drillPrompt: { type: Type.STRING },
                    resourceLabel: { type: Type.STRING },
                  },
                  required: [
                    'day',
                    'phase',
                    'title',
                    'skillTarget',
                    'domain',
                    'durationMinutes',
                    'drillPrompt',
                    'resourceLabel',
                  ],
                },
              },
            },
            required: ['items'],
          },
        },
      });

      const parsed = safeJsonParse(response.text);
      const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
      const items = rawItems.slice(0, 8).map(
        (item: Record<string, unknown>, idx: number) => ({
          id: `ai-day-${item.day ?? idx + 1}`,
          day: Number(item.day) || idx + 1,
          phase: String(item.phase || 'Adaptive Sprint'),
          title: String(item.title || 'Focused Skill Drill'),
          skillTarget: String(item.skillTarget || 'Core Competency'),
          domain: item.domain === 'non-tech' ? 'non-tech' : 'tech',
          durationMinutes: Math.max(15, Math.min(90, Number(item.durationMinutes) || 40)),
          drillPrompt: String(item.drillPrompt || ''),
          resourceLabel: String(item.resourceLabel || 'Study Vault'),
        }),
      );

      res.json({ items });
    } catch (err) {
      const message = formatCleanError(err, 'Failed to generate adaptive plan.');
      console.error('Adaptive plan error:', message);
      res.status(502).json({ error: message });
    }
  });

  // Step 6: Dual Post-Interview Evaluation Generator (Interview Performance + Expert Resume Review)
  router.post('/interview/evaluate', async (req: Request, res: Response) => {
    try {
      const ai = getGeminiClient();
      const { interviewerName, roleTitle, domain, resumeSummary, projectDefenseNote } =
        req.body ?? {};

      const response = await generateWithFallback(ai, {
        contents: `You are ${String(interviewerName || 'an Industry Interviewer')} writing a structured Dual Post-Interview Scorecard for an Indian university candidate interviewing for "${String(roleTitle || 'Software Engineer')}" (${String(domain || 'tech')}).
Candidate resume summary: ${String(resumeSummary || 'Final-year university student with internship and project experience.')}
Candidate defense note during mock interview: ${String(projectDefenseNote || 'Explained core project architecture and metrics clearly, hesitated slightly on edge-case trade-offs.')}
Provide realistic scores (65-94) across communication, domainDepth, problemSolving, bodyLanguage, starClarity, overallScore, a crisp executive performanceSummary, and 3 concrete resumeAnnotations showing how to upgrade their resume based on how they defended their projects.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallScore: { type: Type.INTEGER },
              communication: { type: Type.INTEGER },
              domainDepth: { type: Type.INTEGER },
              problemSolving: { type: Type.INTEGER },
              bodyLanguage: { type: Type.INTEGER },
              starClarity: { type: Type.INTEGER },
              performanceSummary: { type: Type.STRING },
              resumeAnnotations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    section: { type: Type.STRING },
                    finding: { type: Type.STRING },
                    recommendedEdit: { type: Type.STRING },
                  },
                  required: ['section', 'finding', 'recommendedEdit'],
                },
              },
            },
            required: [
              'overallScore',
              'communication',
              'domainDepth',
              'problemSolving',
              'bodyLanguage',
              'starClarity',
              'performanceSummary',
              'resumeAnnotations',
            ],
          },
        },
      });

      const parsed = safeJsonParse(response.text);
      res.json(parsed);
    } catch (err) {
      const message = formatCleanError(err, 'Failed to generate interview evaluation.');
      console.error('Interview eval error:', message);
      res.status(502).json({ error: message });
    }
  });

  return router;
}

export function createApiErrorMiddleware(options?: { matchAllPaths?: boolean }) {
  const matchAll = options?.matchAllPaths ?? false;
  return (err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (!matchAll && !req.path.startsWith('/api/')) {
      next(err);
      return;
    }
    if (err instanceof multer.MulterError) {
      const msg =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Uploaded file exceeds the 6 MB limit.'
          : err.message;
      res.status(400).json({ error: msg });
      return;
    }
    res.status(500).json({ error: formatCleanError(err, 'Unexpected server error.') });
  };
}

export function createApiApp() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  const router = createApiRouter();
  // Mount at both /api and / so Vercel rewrites work whether /api prefix is preserved or stripped
  app.use('/api', router);
  app.use('/', router);
  app.use(createApiErrorMiddleware({ matchAllPaths: true }));

  return app;
}

const app = createApiApp();
export default app;
