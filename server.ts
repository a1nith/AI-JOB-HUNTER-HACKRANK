import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import mammoth from 'mammoth';
import { discoverJobs } from './server/jobs/providers.ts';
import {
  analyzeJobMatch,
  analyzeResumeContent,
  careerAssistantChat,
  generateCareerInsights,
  generateCoverLetter,
  interviewPrepAction,
  resumeBuilderAssist,
  analyzeSkillGap,
} from './server/ai/gemini.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    });
  });

  // Job Discovery API (Live providers + labelled Demonstration Catalog)
  app.get('/api/jobs', async (req: Request, res: Response) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 120) : undefined;
      const employmentType = typeof req.query.employmentType === 'string' ? req.query.employmentType : undefined;
      const workMode = typeof req.query.workMode === 'string' ? req.query.workMode : undefined;
      const experienceLevel = typeof req.query.experienceLevel === 'string' ? req.query.experienceLevel : undefined;
      const region = typeof req.query.region === 'string' ? req.query.region : undefined;
      const industry = typeof req.query.industry === 'string' ? req.query.industry : undefined;
      const sourceType =
        req.query.sourceType === 'live_api' || req.query.sourceType === 'demonstration'
          ? req.query.sourceType
          : 'all';

      const result = await discoverJobs({
        q,
        employmentType,
        workMode,
        experienceLevel,
        region,
        industry,
        sourceType,
      });
      res.json(result);
    } catch (error) {
      console.error('Job discovery error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to load jobs' });
    }
  });

  // AI Job Match Evaluation
  app.post('/api/ai/job-match', async (req: Request, res: Response) => {
    try {
      const { profile, resumeText, job } = req.body ?? {};
      if (!profile || typeof profile !== 'object' || !job || typeof job !== 'object') {
        res.status(400).json({ error: 'Valid profile and job objects are required.' });
        return;
      }
      const data = await analyzeJobMatch({
        profile,
        resumeText: typeof resumeText === 'string' ? resumeText : undefined,
        job,
      });
      res.json(data);
    } catch (error) {
      console.error('Job match AI error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'AI job matching failed' });
    }
  });

  // AI Resume Analyzer (supports PDF, DOCX, TXT/MD, or pasted text)
  app.post('/api/ai/analyze-resume', async (req: Request, res: Response) => {
    try {
      const { fileName, mimeType, base64Data, resumeText, targetJobTitle, targetJobDescription } = req.body ?? {};

      let extractedText = typeof resumeText === 'string' ? resumeText.trim() : '';
      let pdfBase64: string | undefined;

      if (typeof base64Data === 'string' && base64Data.length > 0) {
        const estimatedBytes = (base64Data.length * 3) / 4;
        if (estimatedBytes > 8 * 1024 * 1024) {
          res.status(400).json({ error: 'Resume file must be 8 MB or smaller.' });
          return;
        }
        const buffer = Buffer.from(base64Data, 'base64');
        const lowerName = typeof fileName === 'string' ? fileName.toLowerCase() : '';

        if (mimeType === 'application/pdf' || lowerName.endsWith('.pdf')) {
          pdfBase64 = base64Data;
        } else if (
          mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
          lowerName.endsWith('.docx')
        ) {
          const parsed = await mammoth.extractRawText({ buffer });
          extractedText = parsed.value.trim();
        } else if (
          mimeType === 'text/plain' ||
          mimeType === 'text/markdown' ||
          lowerName.endsWith('.txt') ||
          lowerName.endsWith('.md')
        ) {
          extractedText = buffer.toString('utf-8').trim();
        } else {
          res.status(400).json({ error: 'Unsupported file type. Please upload PDF, DOCX, or TXT.' });
          return;
        }
      }

      if (!pdfBase64 && extractedText.length < 40) {
        res.status(400).json({ error: 'Please upload a valid resume file or paste at least 40 characters of resume text.' });
        return;
      }

      const analysis = await analyzeResumeContent({
        resumeText: extractedText,
        pdfBase64,
        targetJobTitle: typeof targetJobTitle === 'string' ? targetJobTitle.slice(0, 180) : undefined,
        targetJobDescription: typeof targetJobDescription === 'string' ? targetJobDescription.slice(0, 8000) : undefined,
      });

      res.json({
        analysis,
        rawText: extractedText.slice(0, 30000),
      });
    } catch (error) {
      console.error('Resume analyzer AI error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Resume analysis failed' });
    }
  });

  // AI Resume Builder Assistant
  app.post('/api/ai/resume-assist', async (req: Request, res: Response) => {
    try {
      const { action, targetRole, jobDescription, bulletText, skills, experienceLevel, currentResume } = req.body ?? {};
      if (!['generate_summary', 'improve_bullet', 'optimize_for_role'].includes(action)) {
        res.status(400).json({ error: 'Invalid resume assist action.' });
        return;
      }
      const data = await resumeBuilderAssist({
        action,
        targetRole: typeof targetRole === 'string' ? targetRole.slice(0, 180) : undefined,
        jobDescription: typeof jobDescription === 'string' ? jobDescription.slice(0, 6000) : undefined,
        bulletText: typeof bulletText === 'string' ? bulletText.slice(0, 1000) : undefined,
        skills: Array.isArray(skills) ? skills.slice(0, 40) : undefined,
        experienceLevel: typeof experienceLevel === 'string' ? experienceLevel : undefined,
        currentResume: typeof currentResume === 'object' ? currentResume : undefined,
      });
      res.json(data);
    } catch (error) {
      console.error('Resume assist error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Resume assist failed' });
    }
  });

  // AI Cover Letter Generator
  app.post('/api/ai/cover-letter', async (req: Request, res: Response) => {
    try {
      const { profile, resumeSummary, jobTitle, company, jobDescription, tone } = req.body ?? {};
      if (!jobTitle || typeof jobTitle !== 'string' || !company || typeof company !== 'string') {
        res.status(400).json({ error: 'Job title and company name are required.' });
        return;
      }
      const allowedTones = ['Formal', 'Modern', 'Concise', 'Enthusiastic'];
      const safeTone = allowedTones.includes(tone) ? tone : 'Modern';
      const data = await generateCoverLetter({
        profile: typeof profile === 'object' && profile ? profile : {},
        resumeSummary: typeof resumeSummary === 'string' ? resumeSummary : undefined,
        jobTitle: jobTitle.slice(0, 180),
        company: company.slice(0, 160),
        jobDescription: typeof jobDescription === 'string' ? jobDescription.slice(0, 6000) : undefined,
        tone: safeTone,
      });
      res.json(data);
    } catch (error) {
      console.error('Cover letter error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Cover letter generation failed' });
    }
  });

  // AI Interview Coach
  app.post('/api/ai/interview-prep', async (req: Request, res: Response) => {
    try {
      const { action, role, company, interviewType, difficulty, profile, question, answer } = req.body ?? {};
      if (!['generate_questions', 'evaluate_answer'].includes(action)) {
        res.status(400).json({ error: 'Invalid interview prep action.' });
        return;
      }
      if (!role || typeof role !== 'string') {
        res.status(400).json({ error: 'Target role is required.' });
        return;
      }
      const data = await interviewPrepAction({
        action,
        role: role.slice(0, 160),
        company: typeof company === 'string' ? company.slice(0, 160) : undefined,
        interviewType: typeof interviewType === 'string' ? interviewType : 'Mixed',
        difficulty: typeof difficulty === 'string' ? difficulty : 'Fresher / Intern',
        profile: typeof profile === 'object' ? profile : undefined,
        question: typeof question === 'string' ? question.slice(0, 1200) : undefined,
        answer: typeof answer === 'string' ? answer.slice(0, 4000) : undefined,
      });
      res.json(data);
    } catch (error) {
      console.error('Interview prep error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Interview coaching failed' });
    }
  });

  // AI Skill Gap Analyzer
  app.post('/api/ai/skill-gap', async (req: Request, res: Response) => {
    try {
      const { profile, targetRole, jobDescription } = req.body ?? {};
      if (!targetRole || typeof targetRole !== 'string') {
        res.status(400).json({ error: 'Target role is required.' });
        return;
      }
      const data = await analyzeSkillGap({
        profile: typeof profile === 'object' && profile ? profile : {},
        targetRole: targetRole.slice(0, 160),
        jobDescription: typeof jobDescription === 'string' ? jobDescription.slice(0, 6000) : undefined,
      });
      res.json(data);
    } catch (error) {
      console.error('Skill gap error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Skill gap analysis failed' });
    }
  });

  // AI Career Insights
  app.post('/api/ai/career-insights', async (req: Request, res: Response) => {
    try {
      const { profile, stats } = req.body ?? {};
      const data = await generateCareerInsights({
        profile: typeof profile === 'object' && profile ? profile : {},
        stats: typeof stats === 'object' && stats ? stats : {},
      });
      res.json(data);
    } catch (error) {
      console.error('Career insights error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Career insights failed' });
    }
  });

  // AI Career Assistant Chat
  app.post('/api/ai/career-chat', async (req: Request, res: Response) => {
    try {
      const { profile, history, message } = req.body ?? {};
      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Message cannot be empty.' });
        return;
      }
      const data = await careerAssistantChat({
        profile: typeof profile === 'object' && profile ? profile : {},
        history: Array.isArray(history) ? history.slice(-12) : [],
        message: message.trim().slice(0, 4000),
      });
      res.json(data);
    } catch (error) {
      console.error('Career chat error:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Career assistant failed' });
    }
  });

  // Vite dev middleware or production static assets
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI Job Hunter server running on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
