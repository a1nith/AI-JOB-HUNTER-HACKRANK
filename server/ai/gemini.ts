import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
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

const MODEL_NAME = 'gemini-4-hydrogen';

function parseJsonSafe<T>(raw: string | undefined, fallbackMsg: string): T {
  if (!raw) {
    throw new Error(fallbackMsg);
  }
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

export async function analyzeJobMatch(params: {
  profile: Record<string, unknown>;
  resumeText?: string;
  job: Record<string, unknown>;
}) {
  const ai = getGeminiClient();
  const prompt = `
Evaluate how well this candidate matches the target job description.
Be realistic, honest, and specific. Never claim guaranteed selection or employer probability—this is an estimated profile alignment analysis.

CANDIDATE PROFILE:
${JSON.stringify(params.profile, null, 2)}

${params.resumeText ? `CANDIDATE RESUME TEXT:\n${params.resumeText.slice(0, 12000)}` : ''}

TARGET JOB:
${JSON.stringify(params.job, null, 2)}
`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          matchPercentage: { type: Type.INTEGER, description: '0-100 estimated compatibility percentage' },
          matchingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          areasForImprovement: { type: Type.ARRAY, items: { type: Type.STRING } },
          applicationRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
          verdictSummary: { type: Type.STRING },
        },
        required: [
          'matchPercentage',
          'matchingSkills',
          'missingSkills',
          'strengths',
          'areasForImprovement',
          'applicationRecommendations',
          'verdictSummary',
        ],
      },
    },
  });

  return parseJsonSafe(response.text, 'Failed to parse job match evaluation.');
}

export async function analyzeResumeContent(params: {
  resumeText?: string;
  pdfBase64?: string;
  targetJobTitle?: string;
  targetJobDescription?: string;
}) {
  const ai = getGeminiClient();

  const instruction = `
You are an expert technical recruiter and ATS specialist.
1. Extract structured resume details accurately from the provided resume (do not fabricate experience or companies).
2. Score the resume honestly across all 8 required categories (0-100) and compute an indicative overallScore (0-100). Never guarantee ATS outcomes or interview selection.
3. Identify 2 to 5 concrete weak or vague bullet points/statements from the resume and provide stronger, action-oriented rewrites with quantified placeholders where metrics are missing.
4. Highlight missing information, missing industry keywords, and concrete project description improvements.
${params.targetJobDescription ? `5. Also perform a Job-Specific Analysis comparing this resume against the target role (${params.targetJobTitle || 'Target Role'}):\n${params.targetJobDescription.slice(0, 6000)}` : ''}

Return strictly valid JSON matching the schema. The 8 categories in "categories" MUST be:
1. Professional Summary
2. Technical Skills
3. Education
4. Projects
5. Experience
6. Certifications
7. Formatting & Readability
8. ATS-Friendly Structure
`;

  const contents = params.pdfBase64
    ? {
        parts: [
          {
            inlineData: {
              mimeType: 'application/pdf',
              data: params.pdfBase64,
            },
          },
          { text: instruction },
        ],
      }
    : `${instruction}\n\nRESUME TEXT:\n${(params.resumeText || '').slice(0, 24000)}`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          extractedProfile: {
            type: Type.OBJECT,
            properties: {
              fullName: { type: Type.STRING },
              email: { type: Type.STRING },
              phone: { type: Type.STRING },
              location: { type: Type.STRING },
              linkedin: { type: Type.STRING },
              github: { type: Type.STRING },
              portfolio: { type: Type.STRING },
              summary: { type: Type.STRING },
              skills: { type: Type.ARRAY, items: { type: Type.STRING } },
              education: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    degree: { type: Type.STRING },
                    institution: { type: Type.STRING },
                    year: { type: Type.STRING },
                    grade: { type: Type.STRING },
                  },
                },
              },
              experience: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    role: { type: Type.STRING },
                    company: { type: Type.STRING },
                    location: { type: Type.STRING },
                    startDate: { type: Type.STRING },
                    endDate: { type: Type.STRING },
                    bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                },
              },
              projects: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    techStack: { type: Type.STRING },
                    link: { type: Type.STRING },
                    bullets: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                },
              },
              certifications: { type: Type.ARRAY, items: { type: Type.STRING } },
              achievements: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
          overallScore: { type: Type.INTEGER },
          summaryVerdict: { type: Type.STRING },
          categories: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                score: { type: Type.INTEGER },
                status: { type: Type.STRING },
                feedback: { type: Type.STRING },
              },
            },
          },
          weakStatements: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                original: { type: Type.STRING },
                improved: { type: Type.STRING },
                reason: { type: Type.STRING },
              },
            },
          },
          missingInfo: { type: Type.ARRAY, items: { type: Type.STRING } },
          missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          projectRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
          jobSpecificAnalysis: {
            type: Type.OBJECT,
            properties: {
              compatibilityScore: { type: Type.INTEGER },
              matchingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
              missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
        },
        required: [
          'extractedProfile',
          'overallScore',
          'summaryVerdict',
          'categories',
          'weakStatements',
          'missingInfo',
          'missingKeywords',
          'projectRecommendations',
        ],
      },
    },
  });

  return parseJsonSafe(response.text, 'Failed to parse resume analysis response.');
}

export async function resumeBuilderAssist(params: {
  action: 'generate_summary' | 'improve_bullet' | 'optimize_for_role';
  targetRole?: string;
  jobDescription?: string;
  bulletText?: string;
  skills?: string[];
  experienceLevel?: string;
  currentResume?: Record<string, unknown>;
}) {
  const ai = getGeminiClient();

  if (params.action === 'generate_summary') {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Write a crisp, high-impact 3-sentence professional resume summary for a ${params.experienceLevel || 'candidate'} targeting ${params.targetRole || 'software & product roles'}.
Skills: ${(params.skills || []).join(', ')}.
Resume context: ${JSON.stringify(params.currentResume || {}).slice(0, 4000)}
Avoid buzzwords like "passionate rockstar" or "synergistic". Focus on concrete capabilities, technical stack, and measurable value.`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
          },
          required: ['summary'],
        },
      },
    });
    return parseJsonSafe(response.text, 'Failed to generate summary.');
  }

  if (params.action === 'improve_bullet') {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Rewrite this resume bullet point into 3 stronger, action-oriented ATS-friendly variations using the XYZ / STAR formula. Target role: ${params.targetRole || 'General Tech'}.
Original bullet: "${params.bulletText || ''}"`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['suggestions'],
        },
      },
    });
    return parseJsonSafe(response.text, 'Failed to improve bullet point.');
  }

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Analyze this resume against the target job description and suggest concrete optimizations:
1) An optimized professional summary
2) Top 8 missing or high-leverage keywords to integrate honestly where applicable
3) 3 specific section edits to strengthen alignment.

TARGET ROLE: ${params.targetRole || 'Target Role'}
JOB DESCRIPTION: ${(params.jobDescription || '').slice(0, 5000)}
CURRENT RESUME: ${JSON.stringify(params.currentResume || {}).slice(0, 8000)}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          optimizedSummary: { type: Type.STRING },
          recommendedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
          sectionTips: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['optimizedSummary', 'recommendedKeywords', 'sectionTips'],
      },
    },
  });
  return parseJsonSafe(response.text, 'Failed to optimize resume.');
}

export async function generateCoverLetter(params: {
  profile: Record<string, unknown>;
  resumeSummary?: string;
  jobTitle: string;
  company: string;
  jobDescription?: string;
  tone: string;
}) {
  const ai = getGeminiClient();
  const prompt = `
Write a personalized, authentic cover letter for:
Role: ${params.jobTitle}
Company: ${params.company}
Tone: ${params.tone}

Candidate Profile:
${JSON.stringify(params.profile, null, 2)}

${params.resumeSummary ? `Resume Highlights:\n${params.resumeSummary.slice(0, 4000)}` : ''}
${params.jobDescription ? `Job Description:\n${params.jobDescription.slice(0, 5000)}` : ''}

Requirements:
- Keep it concise (260-360 words), structured into clear paragraphs.
- Reference genuine skills, projects, or education from the candidate profile—never invent fake work history.
- Avoid generic filler phrases like "I am writing to express my keen interest in..." if a sharper opening fits the ${params.tone} tone.
- Include a professional greeting and sign-off with the candidate's name.
`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          content: { type: Type.STRING },
        },
        required: ['content'],
      },
    },
  });

  return parseJsonSafe(response.text, 'Failed to generate cover letter.');
}

export async function interviewPrepAction(params: {
  action: 'generate_questions' | 'evaluate_answer';
  role: string;
  company?: string;
  interviewType: string;
  difficulty: string;
  profile?: Record<string, unknown>;
  question?: string;
  answer?: string;
}) {
  const ai = getGeminiClient();

  if (params.action === 'generate_questions') {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Generate 5 realistic, sharp interview questions for:
Role: ${params.role}
Company: ${params.company || 'Modern Tech Company'}
Interview Type: ${params.interviewType}
Candidate Level: ${params.difficulty}
Candidate Skills Context: ${JSON.stringify((params.profile as Record<string, unknown>)?.skills || [])}

Ensure questions vary in angle and match real-world Indian & global tech hiring standards.`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  question: { type: Type.STRING },
                  category: { type: Type.STRING },
                  whatInterviewersLookFor: { type: Type.STRING },
                  hint: { type: Type.STRING },
                },
              },
            },
          },
          required: ['questions'],
        },
      },
    });
    return parseJsonSafe(response.text, 'Failed to generate interview questions.');
  }

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Evaluate this candidate's mock interview answer constructively.
Role: ${params.role} (${params.difficulty} - ${params.interviewType})
Question: ${params.question}
Candidate Answer: ${params.answer}

Provide an honest score (0-100), specific strengths, specific gaps/improvements, and a concise example of a high-scoring answer.`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER },
          strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
          improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
          sampleStrongAnswer: { type: Type.STRING },
        },
        required: ['score', 'strengths', 'improvements', 'sampleStrongAnswer'],
      },
    },
  });
  return parseJsonSafe(response.text, 'Failed to evaluate interview answer.');
}

export async function analyzeSkillGap(params: {
  profile: Record<string, unknown>;
  targetRole: string;
  jobDescription?: string;
}) {
  const ai = getGeminiClient();
  const prompt = `
Perform an actionable Skill Gap Analysis for a candidate aiming for: "${params.targetRole}".
Candidate Profile:
${JSON.stringify(params.profile, null, 2)}

${params.jobDescription ? `Target Job Description:\n${params.jobDescription.slice(0, 5000)}` : ''}

Return:
1. readinessScore (0-100)
2. summary (2-3 sentences)
3. matchedSkills (skills candidate already has that fit the role)
4. criticalMissingSkills (each with skill, priority: 'High' | 'Medium' | 'Foundational', reason, estimatedWeeks)
5. learningRoadmap (3-4 structured phases with actionItems and a concrete portfolio project idea per phase)
6. certificationSuggestions (2-4 credible certifications/courses)
`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          readinessScore: { type: Type.INTEGER },
          summary: { type: Type.STRING },
          matchedSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          criticalMissingSkills: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                skill: { type: Type.STRING },
                priority: { type: Type.STRING },
                reason: { type: Type.STRING },
                estimatedWeeks: { type: Type.INTEGER },
              },
            },
          },
          learningRoadmap: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                phase: { type: Type.STRING },
                title: { type: Type.STRING },
                duration: { type: Type.STRING },
                actionItems: { type: Type.ARRAY, items: { type: Type.STRING } },
                recommendedProjectIdea: { type: Type.STRING },
              },
            },
          },
          certificationSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'readinessScore',
          'summary',
          'matchedSkills',
          'criticalMissingSkills',
          'learningRoadmap',
          'certificationSuggestions',
        ],
      },
    },
  });
  return parseJsonSafe(response.text, 'Failed to analyze skill gap.');
}

export async function generateCareerInsights(params: {
  profile: Record<string, unknown>;
  stats: Record<string, unknown>;
}) {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Based ONLY on this real candidate profile and application tracker stats, provide 3 concrete, actionable career recommendations. Do not fabricate metrics.
Profile: ${JSON.stringify(params.profile, null, 2)}
Tracker Stats: ${JSON.stringify(params.stats, null, 2)}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          insights: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                detail: { type: Type.STRING },
                actionLabel: { type: Type.STRING },
                targetView: { type: Type.STRING },
              },
            },
          },
        },
        required: ['insights'],
      },
    },
  });
  return parseJsonSafe(response.text, 'Failed to generate career insights.');
}

export async function careerAssistantChat(params: {
  profile: Record<string, unknown>;
  history: { sender: 'user' | 'assistant'; content: string }[];
  message: string;
}) {
  const ai = getGeminiClient();
  const formattedHistory = params.history
    .slice(-10)
    .map((m) => `${m.sender === 'user' ? 'Candidate' : 'Career Strategist'}: ${m.content}`)
    .join('\n');

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `${formattedHistory ? `Conversation History:\n${formattedHistory}\n\n` : ''}Candidate: ${params.message}`,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction: `You are an experienced Career Strategist and Technical Recruiter inside AI Job Hunter.
You advise college students, freshers, internship seekers, and experienced professionals across India (Bengaluru, Hyderabad, Pune, NCR, Mumbai, Chennai) and international job markets.
Candidate Profile Context: ${JSON.stringify(params.profile).slice(0, 3500)}
Be practical, honest, concise, and specific. Use clear bullet points and actionable next steps.`,
    },
  });

  if (!response.text) {
    throw new Error('Career assistant returned an empty response.');
  }
  return { reply: response.text };
}
