const https = require("https");

const HF_API_URL = "https://api-inference.huggingface.co/models";
const HF_API_KEY = process.env.HUGGINGFACE_API_KEY;

const callHuggingFace = (modelId, payload) => {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const options = {
      hostname: "api-inference.huggingface.co",
      path: `/models/${modelId}`,
      method: "POST",
      headers: {
        Authorization: `Bearer ${HF_API_KEY}`,
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(data),
      },
    };

    const req = https.request(options, (res) => {
      let body = "";
      res.on("data", (chunk) => (body += chunk));
      res.on("end", () => {
        try {
          resolve(JSON.parse(body));
        } catch {
          resolve(body);
        }
      });
    });

    req.on("error", reject);
    req.setTimeout(30000, () => {
      req.destroy();
      reject(new Error("Request timeout"));
    });
    req.write(data);
    req.end();
  });
};

const HR_QUESTIONS = {
  strengths: [
    "Tell me about your greatest strength and give a specific example of how you've applied it.",
    "What do you consider your most valuable professional strength?",
    "Describe a time when your strength helped your team succeed.",
  ],
  weaknesses: [
    "What is an area you are actively working to improve?",
    "Describe a weakness you have and how you are addressing it.",
    "Tell me about a professional mistake you made and what you learned from it.",
  ],
  teamwork: [
    "Describe a challenging team project and your role in its success.",
    "How do you handle conflicts with team members?",
    "Tell me about a time you had to collaborate with a difficult colleague.",
  ],
  goals: [
    "Where do you see yourself in 5 years?",
    "What are your short-term and long-term career goals?",
    "How does this role align with your career aspirations?",
  ],
  leadership: [
    "Describe a time when you took initiative without being asked.",
    "Tell me about a situation where you had to lead a team through a challenge.",
    "How do you motivate others when morale is low?",
  ],
  general: [
    "Why do you want to work in this field?",
    "How do you handle tight deadlines and pressure?",
    "Describe your ideal work environment.",
    "Why should we hire you over other candidates?",
    "Tell me about a time you went above and beyond your job responsibilities.",
  ],
};

const MANAGERIAL_QUESTIONS = [
  "Describe a project you owned end-to-end. What challenges did you face?",
  "How do you prioritize tasks when managing multiple responsibilities?",
  "Tell me about a time you had to make a difficult decision with limited information.",
  "How do you ensure accountability in your team?",
  "Describe your approach to giving constructive feedback.",
  "How do you handle underperforming team members?",
  "Tell me about a time you influenced stakeholders without direct authority.",
  "How do you communicate project status to senior leadership?",
  "Describe a situation where you had to manage change in your organization.",
  "How do you balance quality with delivery speed?",
];

const generateTechnicalQuestions = (skills, level) => {
  const questionBank = {
    javascript: {
      beginner: [
        "What is the difference between var, let, and const?",
        "Explain closures in JavaScript.",
        "What is event bubbling?",
      ],
      intermediate: [
        "Explain the JavaScript event loop and call stack.",
        "What are Promises and async/await?",
        "How does prototypal inheritance work?",
      ],
      advanced: [
        "Explain memory leaks in JavaScript and how to prevent them.",
        "How does the V8 engine optimize JavaScript code?",
        "Implement a custom Promise from scratch.",
      ],
    },
    react: {
      beginner: [
        "What is the virtual DOM and why is it useful?",
        "Explain props vs state in React.",
        "What are React hooks?",
      ],
      intermediate: [
        "Explain useEffect cleanup and when to use it.",
        "What is React context and when should you use it?",
        "How does React reconciliation work?",
      ],
      advanced: [
        "How would you optimize a React app with 10,000 list items?",
        "Explain React Fiber architecture.",
        "How do you implement code splitting in React?",
      ],
    },
    node: {
      beginner: [
        "What is the event-driven architecture in Node.js?",
        "Explain the difference between synchronous and asynchronous code.",
        "What is npm and package.json?",
      ],
      intermediate: [
        "How does the Node.js cluster module work?",
        "Explain streams in Node.js and their advantages.",
        "What are middleware functions in Express?",
      ],
      advanced: [
        "How do you handle memory leaks in production Node.js?",
        "Explain child processes and worker threads.",
        "How would you architect a Node.js microservice?",
      ],
    },
    python: {
      beginner: [
        "What are Python decorators?",
        "Explain list comprehensions.",
        "What is the GIL in Python?",
      ],
      intermediate: [
        "How does Python's garbage collection work?",
        "Explain generators and iterators.",
        "What is the difference between multiprocessing and multithreading in Python?",
      ],
      advanced: [
        "How would you optimize Python code for performance?",
        "Explain metaclasses in Python.",
        "How do you handle concurrent requests in Django/Flask?",
      ],
    },
    mongodb: {
      beginner: [
        "What is the difference between SQL and NoSQL?",
        "Explain MongoDB documents and collections.",
        "What are indexes in MongoDB?",
      ],
      intermediate: [
        "How does MongoDB aggregation pipeline work?",
        "Explain sharding vs replication in MongoDB.",
        "How do you design an efficient MongoDB schema?",
      ],
      advanced: [
        "How would you handle transactions in MongoDB?",
        "Explain MongoDB's WiredTiger storage engine.",
        "How do you optimize slow queries in MongoDB?",
      ],
    },
    default: {
      beginner: [
        "Explain the concept of object-oriented programming.",
        "What is the difference between a stack and a queue?",
        "Explain time complexity and Big O notation.",
      ],
      intermediate: [
        "How would you design a URL shortener?",
        "Explain the CAP theorem in distributed systems.",
        "What is the difference between REST and GraphQL?",
      ],
      advanced: [
        "How would you design a distributed caching system?",
        "Explain consistent hashing.",
        "How do you handle database deadlocks?",
      ],
    },
  };

  const questions = [];
  const skillLower = skills.map((s) => s.toLowerCase());

  Object.keys(questionBank).forEach((key) => {
    if (
      key !== "default" &&
      skillLower.some((s) => s.includes(key) || key.includes(s.split(".")[0]))
    ) {
      const levelQuestions =
        questionBank[key][level] || questionBank[key].intermediate;
      questions.push(...levelQuestions);
    }
  });

  if (questions.length < 5) {
    questions.push(...questionBank.default[level]);
  }

  return [...new Set(questions)].slice(0, 10);
};

const generateInterviewQuestions = async (
  type,
  skills = [],
  level = "intermediate",
  resumeData = {},
) => {
  try {
    if (type === "hr") {
      const allHR = [
        ...HR_QUESTIONS.strengths,
        ...HR_QUESTIONS.weaknesses,
        ...HR_QUESTIONS.teamwork,
        ...HR_QUESTIONS.goals,
        ...HR_QUESTIONS.leadership,
        ...HR_QUESTIONS.general,
      ];
      return shuffleArray(allHR)
        .slice(0, 8)
        .map((q, i) => ({
          text: q,
          difficulty: "intermediate",
          category: getHRCategory(q),
        }));
    }

    if (type === "managerial") {
      return shuffleArray(MANAGERIAL_QUESTIONS)
        .slice(0, 8)
        .map((q) => ({
          text: q,
          difficulty: level,
          category: "managerial",
        }));
    }

    if (type === "technical") {
      const questions = generateTechnicalQuestions(
        skills.length > 0 ? skills : ["javascript", "node"],
        level,
      );
      return questions.slice(0, 8).map((q) => ({
        text: q,
        difficulty: level,
        category: "technical",
      }));
    }
  } catch (error) {
    console.error("AI generation error:", error.message);
    return getFallbackQuestions(type);
  }
};

const generateFollowUpQuestion = async (
  question,
  answer,
  type,
  skills = [],
) => {
  const answerLength = answer.trim().split(" ").length;
  const isWeakAnswer = answerLength < 20;
  const isStrongAnswer = answerLength > 80;

  if (type === "technical") {
    if (isWeakAnswer) {
      return {
        text: `Can you elaborate more on that? Specifically, can you explain the core concept and provide a practical example?`,
        difficulty: "beginner",
        isFollowUp: true,
        category: "technical",
      };
    }
    if (isStrongAnswer) {
      return {
        text: `That's insightful. Now, how would you handle edge cases or failure scenarios in this approach? What would you do differently at scale?`,
        difficulty: "advanced",
        isFollowUp: true,
        category: "technical",
      };
    }
    return {
      text: `Good point. Can you walk me through the implementation details and any trade-offs you'd consider?`,
      difficulty: "intermediate",
      isFollowUp: true,
      category: "technical",
    };
  }

  if (type === "hr") {
    if (isWeakAnswer) {
      return {
        text: `Could you give me a specific example from your experience to support your answer?`,
        difficulty: "beginner",
        isFollowUp: true,
        category: "behavioral",
      };
    }
    return {
      text: `That's great context. What was the measurable outcome of that situation, and what would you do differently in hindsight?`,
      difficulty: "intermediate",
      isFollowUp: true,
      category: "behavioral",
    };
  }

  return {
    text: `How would you apply this in a real-world scenario at a high-growth company?`,
    difficulty: "intermediate",
    isFollowUp: true,
    category: type,
  };
};

const evaluateAnswer = async (question, answer, type, voiceMetrics = {}) => {
  const wordCount = answer.trim().split(/\s+/).filter(Boolean).length;
  const hasExamples =
    /example|instance|situation|time when|worked on|built|implemented|once i|in my/i.test(
      answer,
    );
  const hasStructure =
    /first|second|third|finally|however|therefore|because|result|so i|then i/i.test(
      answer,
    );
  const hasMetrics =
    /\d+%|\d+ years|\d+ users|\d+ projects|\d+ team|\d+ months/i.test(answer);

  let baseScore = 0;

  // content scoring
  if (wordCount >= 80) baseScore += 28;
  else if (wordCount >= 50) baseScore += 22;
  else if (wordCount >= 30) baseScore += 14;
  else if (wordCount >= 10) baseScore += 6;

  if (hasExamples) baseScore += 22;
  if (hasStructure) baseScore += 18;
  if (hasMetrics) baseScore += 12;

  const keywordsForType =
    type === "technical"
      ? [
          "algorithm",
          "complexity",
          "performance",
          "database",
          "api",
          "function",
          "class",
          "object",
          "async",
          "promise",
          "error",
          "test",
          "deploy",
          "scale",
          "cache",
          "optimize",
        ]
      : [
          "team",
          "project",
          "goal",
          "challenge",
          "learned",
          "improved",
          "communicated",
          "led",
          "managed",
          "achieved",
          "delivered",
          "stakeholder",
        ];

  const keywordMatches = keywordsForType.filter((k) =>
    answer.toLowerCase().includes(k),
  ).length;
  baseScore += Math.min(keywordMatches * 2, 12);

  // voice metrics bonus/penalty
  const {
    fillerCount = 0,
    wordsPerMinute = 130,
    confidenceScore = 70,
  } = voiceMetrics;
  if (fillerCount > 5) baseScore -= 8;
  else if (fillerCount > 2) baseScore -= 3;
  if (wordsPerMinute >= 100 && wordsPerMinute <= 170) baseScore += 5;
  if (confidenceScore >= 75) baseScore += 5;

  const finalScore = Math.min(Math.max(baseScore, 5), 96);
  const feedback = generateFeedback(
    finalScore,
    wordCount,
    hasExamples,
    hasStructure,
    type,
    voiceMetrics,
  );

  return {
    score: finalScore,
    feedback: feedback.text,
    strength: feedback.strength,
    improvement: feedback.improvement,
    voiceMetrics,
  };
};

const generateFeedback = (
  score,
  wordCount,
  hasExamples,
  hasStructure,
  type,
  voiceMetrics = {},
) => {
  const {
    fillerCount = 0,
    paceFeedback = "good",
    wordsPerMinute = 130,
  } = voiceMetrics;
  const voiceNote =
    fillerCount > 4
      ? ` Watch filler words (used ${fillerCount}x) — they reduce perceived confidence.`
      : paceFeedback === "fast"
        ? ` Try slowing down slightly (${wordsPerMinute} wpm is a bit fast).`
        : paceFeedback === "slow"
          ? ` Speak a bit faster to sound more confident (${wordsPerMinute} wpm).`
          : "";

  if (score >= 80)
    return {
      text: `Excellent response! Strong understanding, great examples, well-structured answer.${voiceNote}`,
      strength: "Clear communication, specific examples, confident delivery",
      improvement: "Add quantifiable metrics to further strengthen answers.",
    };
  if (score >= 60)
    return {
      text: `Good answer. Covered key points well but could go deeper.${voiceNote}`,
      strength: "Good grasp of core concepts",
      improvement: hasExamples
        ? "Add more structure to your response."
        : "Back your points with real examples from experience.",
    };
  if (score >= 40)
    return {
      text: `Decent start, but needs more detail and specificity.${voiceNote}`,
      strength: "Shows awareness of the topic",
      improvement: "Use the STAR method — Situation, Task, Action, Result.",
    };
  return {
    text: `Response needs improvement. Be more specific and detailed.${voiceNote}`,
    strength: "Willingness to attempt the question",
    improvement:
      "Study the topic, practice STAR answers, and aim for 60+ words per response.",
  };
};

const generateReportInsights = (scores, questionsAnalysis, type) => {
  const strengths = [];
  const weaknesses = [];
  const recommendations = [];

  if (scores.communication >= 70) strengths.push('Strong communication skills with clear articulation of ideas');
  if (scores.technical >= 70) strengths.push('Solid technical knowledge and problem-solving ability');
  if (scores.leadership >= 70) strengths.push('Demonstrated leadership qualities and ownership mindset');
  if (scores.clarity >= 70) strengths.push('Clear and structured thought process');
  if (scores.problemSolving >= 70) strengths.push('Effective problem-solving approach');
  if (strengths.length === 0) strengths.push('Shows initiative in attempting all questions', 'Demonstrates baseline understanding of core concepts');

  if (scores.communication < 60) weaknesses.push('Communication needs improvement — answers lack clarity and structure');
  if (scores.technical < 60) weaknesses.push('Technical depth insufficient — needs stronger fundamentals');
  if (scores.confidence < 60) weaknesses.push('Confidence indicators suggest uncertainty in responses');
  if (scores.clarity < 60) weaknesses.push('Answers lack specificity and real-world examples');
  if (weaknesses.length === 0) weaknesses.push('Minor inconsistencies in depth across different topic areas');

  if (scores.overall < 50) {
    recommendations.push('Focus on building fundamentals through structured learning paths');
    recommendations.push('Practice the STAR method for behavioral questions');
    recommendations.push('Complete at least 3 practice interviews per week');
  } else if (scores.overall < 70) {
    recommendations.push('Deep-dive into advanced topics in your primary skill areas');
    recommendations.push('Work on giving quantifiable outcomes in your answers');
    recommendations.push('Practice system design and architecture questions');
  } else {
    recommendations.push('Polish your answers by adding industry-specific metrics');
    recommendations.push('Explore leadership and strategic thinking scenarios');
    recommendations.push('Prepare compelling stories using the STAR-L method');
  }

  // Learning Roadmap
  const learningRoadmap = [];
  if (scores.overall < 40) {
    learningRoadmap.push('Week 1-2: Study core fundamentals — data structures, algorithms, and OOP principles');
    learningRoadmap.push('Week 3-4: Practice 20 STAR-method behavioral answers using real experiences');
    learningRoadmap.push('Week 5-6: Complete 5 mock interviews focusing on communication and structure');
    learningRoadmap.push('Month 2: Take an online course specific to your weakest technical skill area');
    learningRoadmap.push('Month 3: Apply to 10 roles and use each interview as a learning opportunity');
  } else if (scores.overall < 65) {
    learningRoadmap.push('Week 1-2: Identify your 3 weakest answer areas and rewrite them using STAR method');
    learningRoadmap.push('Week 3-4: Add quantifiable outcomes to every story in your answer library');
    learningRoadmap.push('Week 5-6: Practice system design or advanced technical questions daily');
    learningRoadmap.push('Month 2: Do 3 peer mock interviews and gather feedback on delivery and confidence');
    learningRoadmap.push('Month 3: Research target companies and tailor answers to their specific values');
  } else {
    learningRoadmap.push('Week 1-2: Polish your top 5 answers — add metrics, sharpen the narrative arc');
    learningRoadmap.push('Week 3: Develop 2 compelling leadership stories that demonstrate strategic impact');
    learningRoadmap.push('Week 4: Practice under pressure — timed mock interviews with a strict 2-minute limit');
    learningRoadmap.push('Month 2: Target senior-level or stretch-role interviews to raise your ceiling');
    learningRoadmap.push('Ongoing: Build in public — write, speak, or contribute to raise your profile');
  }

  // Recruiter Perspective
  let recruiterPerspective = '';
  if (scores.overall >= 75) {
    recruiterPerspective = `This candidate demonstrates strong overall interview performance and would likely move forward in a competitive hiring process. The depth of answers, use of concrete examples, and structured communication style would be positively received by most hiring managers. To secure an offer, the candidate should continue to sharpen their top stories, add more quantifiable outcomes, and prepare for deeper technical or leadership probing in later interview rounds.`;
  } else if (scores.overall >= 55) {
    recruiterPerspective = `This candidate shows genuine potential but inconsistency across different question types would raise some concerns in a competitive process. Recruiters would note the foundational knowledge but would likely probe further on areas where answers were generic or lacked specific examples. The candidate should invest in building a library of compelling, outcome-driven stories and practice delivering them under time pressure.`;
  } else {
    recruiterPerspective = `At this stage, this candidate would likely not advance past initial screening in a competitive hiring process. Recruiters are looking for confident, specific, outcome-driven answers — and the current responses suggest a need for more structured interview preparation. The candidate should focus on the fundamentals: STAR method, quantifiable examples, and domain knowledge, before applying to top-tier roles.`;
  }

  // Practice Areas
  const practiceAreas = [];
  if (scores.communication < 65) practiceAreas.push('Communication & Storytelling: Record yourself answering questions and review for clarity, filler words, and pace');
  if (scores.technical < 65) practiceAreas.push('Technical Depth: Solve 2 LeetCode problems daily and review system design case studies');
  if (scores.confidence < 65) practiceAreas.push('Confidence & Delivery: Practice power posing, pacing, and assertive language patterns');
  if (scores.problemSolving < 65) practiceAreas.push('Problem Solving: Study STAR method and practice structured problem decomposition');
  if (scores.leadership < 65) practiceAreas.push('Leadership Narratives: Develop 3-5 leadership stories with clear decisions, challenges, and outcomes');
  if (practiceAreas.length < 3) practiceAreas.push('Advanced Preparation: Study the company deeply and tailor every answer to their specific values and challenges');

  return { strengths, weaknesses, recommendations, learningRoadmap, recruiterPerspective, practiceAreas };
};

const shuffleArray = (arr) => {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

const getHRCategory = (question) => {
  const q = question.toLowerCase();
  if (q.includes("strength")) return "strengths";
  if (q.includes("weakness") || q.includes("mistake") || q.includes("improve"))
    return "weaknesses";
  if (
    q.includes("team") ||
    q.includes("colleague") ||
    q.includes("collaborate")
  )
    return "teamwork";
  if (q.includes("goal") || q.includes("year") || q.includes("aspir"))
    return "goals";
  if (q.includes("lead") || q.includes("motivat") || q.includes("initiative"))
    return "leadership";
  return "general";
};

const getFallbackQuestions = (type) => {
  const fallbacks = {
    hr: [
      {
        text: "Tell me about yourself and your professional journey.",
        difficulty: "intermediate",
        category: "general",
      },
      {
        text: "What motivates you in your professional life?",
        difficulty: "intermediate",
        category: "general",
      },
      {
        text: "Describe a challenging situation and how you overcame it.",
        difficulty: "intermediate",
        category: "teamwork",
      },
    ],
    technical: [
      {
        text: "Explain the difference between REST and GraphQL APIs.",
        difficulty: "intermediate",
        category: "technical",
      },
      {
        text: "What is the difference between synchronous and asynchronous programming?",
        difficulty: "beginner",
        category: "technical",
      },
      {
        text: "How would you design a scalable backend system?",
        difficulty: "advanced",
        category: "technical",
      },
    ],
    managerial: [
      {
        text: "How do you prioritize competing tasks and deadlines?",
        difficulty: "intermediate",
        category: "managerial",
      },
      {
        text: "Describe your leadership style and how it adapts to different situations.",
        difficulty: "intermediate",
        category: "leadership",
      },
    ],
  };
  return fallbacks[type] || fallbacks.hr;
};

// ─── Rule-based coaching engine ──────────────────────────────────────────────

const IDEAL_ANSWERS = {
  // HR / Behavioral
  "where do you see yourself in 5 years": {
    ideal: `In the next five years, I see myself growing into a highly skilled professional who consistently contributes to impactful projects and delivers measurable results for the organization.

In the near term, my primary focus is to deepen my technical expertise and develop a thorough understanding of the domain I am working in. I want to build a track record of delivering high-quality work, meeting deadlines, and exceeding expectations on every project I am involved in.

As I gain experience and take on increasing responsibility, I aspire to move into a role where I can lead small cross-functional teams, mentor junior colleagues, and contribute to strategic technical decisions. I believe that leadership is not just about managing people but about creating an environment where every team member can do their best work.

Over the longer term, I would like to be recognized as a subject matter expert in my domain and as someone who consistently brings innovative solutions to complex problems. I also want to contribute to building systems and processes that scale effectively as the organization grows.

Most importantly, I want to be known as someone who continuously learns, adapts to emerging technologies, and creates lasting value for both the organization and its customers. I am committed to aligning my personal growth goals with the company's strategic objectives so that we succeed together.`,
    whatYouDidWell: ["Mentioned career growth", "Showed ambition"],
    whatWasMissing: ["Specific technical growth plan", "Alignment with company goals", "Leadership development path", "Measurable milestones", "Long-term commitment to the organization"],
    mistakes: ["Answer was too vague and short", "No mention of how personal goals align with the company", "Lacked structured progression timeline"],
    whyIdealIsBetter: ["Clear career vision with structured progression", "Shows growth mindset and continuous learning", "Demonstrates leadership ambition", "Aligns personal goals with company goals", "Sounds confident and professional"],
    improvements: ["Explain specific technical skills you want to develop", "Mention leadership aspirations explicitly", "Show long-term commitment to the organization", "Use structured, phased responses (1-year, 3-year, 5-year)", "Add examples of how you plan to add value"]
  },
  "tell me about yourself": {
    ideal: `I am a dedicated software engineer with a strong passion for building scalable, user-focused applications. Over the course of my academic and professional journey, I have developed solid expertise in full-stack development, working with technologies such as React, Node.js, and MongoDB.

During my studies, I completed several impactful projects, including a cloud-based inventory management system that reduced manual tracking effort by over 40%, and a real-time collaboration tool used by more than 200 students at my university. These experiences taught me how to work under tight deadlines, collaborate effectively with diverse teams, and deliver production-quality software.

Beyond technical skills, I pride myself on strong communication, a proactive problem-solving mindset, and a commitment to writing clean, maintainable code. I have a habit of continuous learning — I regularly follow industry blogs, contribute to open-source repositories, and participate in coding challenges to sharpen my skills.

I am now looking for an opportunity where I can apply my technical expertise to solve real-world problems at scale, contribute to a high-performing engineering team, and grow into a role where I can eventually lead technical initiatives. I am particularly excited about this role because of the company's focus on innovation and the opportunity to work on products that create genuine impact for end users.`,
    whatYouDidWell: ["Introduced yourself"],
    whatWasMissing: ["Specific projects with measurable outcomes", "Technical skills enumeration", "Clear value proposition to the employer", "Career narrative arc", "Why you are interested in this specific company"],
    mistakes: ["Too brief — missing professional narrative", "No quantifiable achievements mentioned", "Did not connect background to the role being applied for"],
    whyIdealIsBetter: ["Tells a compelling professional story", "Includes specific projects with measurable impact", "Clearly articulates value to the employer", "Shows enthusiasm for the specific role", "Ends with a forward-looking statement"],
    improvements: ["Structure your answer: Background → Skills → Projects → What you are looking for", "Include 1-2 specific projects with measurable outcomes", "End with why you are excited about this specific role", "Keep it to 90-120 seconds when spoken", "Practice until it sounds natural, not rehearsed"]
  },
  "greatest strength": {
    ideal: `One of my greatest professional strengths is my ability to break down complex, ambiguous problems into structured, actionable solutions. I thrive in situations where there is no clear roadmap and I need to think critically, do research, and deliver results independently.

For example, during a recent project, our team was tasked with optimizing the performance of a backend API that was experiencing significant latency under peak load. There was no prior documentation and no clear owner for the performance issue. I took the initiative to profile the system using monitoring tools, identified three key bottlenecks — an N+1 database query problem, missing indexes, and synchronous operations that could be made asynchronous. I proposed a solution, implemented it with proper testing, and as a result, API response time improved by 68% within two weeks.

This strength is directly applicable to the role I am applying for because it means I can take ownership of difficult problems, work effectively with limited guidance, and deliver results that have a measurable positive impact on the team and the product.

I continuously develop this strength by studying system design patterns, reviewing post-mortems from major tech companies, and applying structured problem-solving frameworks like root cause analysis to every challenge I encounter.`,
    whatYouDidWell: ["Identified a strength"],
    whatWasMissing: ["Concrete example demonstrating the strength", "Measurable business impact", "Connection to the role being applied for", "How you continuously develop this strength"],
    mistakes: ["Named the strength without supporting evidence", "No STAR method structure used", "Did not connect strength to what the employer values"],
    whyIdealIsBetter: ["Uses STAR method effectively", "Includes a specific, quantified example", "Connects strength to job requirements", "Shows self-awareness and growth mindset"],
    improvements: ["Always follow a strength statement with a specific real-world example", "Quantify the outcome wherever possible", "Connect your strength to what the interviewer cares about", "Use the STAR method: Situation → Task → Action → Result"]
  },
  "weakness": {
    ideal: `One area I have actively worked to improve is my tendency to over-engineer solutions. Early in my career, I would sometimes spend too much time designing the 'perfect' technical architecture before starting implementation, which occasionally delayed delivery.

I recognized this pattern during a project where I spent nearly a week planning an elaborate microservices architecture for a feature that could have been delivered as a simple module in three days. My team lead pointed this out during a sprint retrospective, and it was a valuable wake-up call.

Since then, I have adopted a 'build, validate, and iterate' approach. I now start with the simplest solution that solves the problem correctly, deliver it, gather feedback, and then refine. I use time-boxing to prevent analysis paralysis — I give myself a fixed time window for design decisions and then commit to a direction.

As a result, my delivery speed has improved significantly while the quality of my work has remained high. I have come to see this as a strength in disguise because my attention to technical detail, when properly channelled, helps me build more robust and scalable systems than average.`,
    whatYouDidWell: ["Acknowledged a weakness honestly"],
    whatWasMissing: ["Specific example of the weakness in action", "Concrete steps taken to address it", "Evidence of improvement", "Reframing the weakness as a growth area"],
    mistakes: ["Weakness mentioned without a remediation story", "Sounded like a generic 'I work too hard' type answer", "No evidence that the weakness has been addressed"],
    whyIdealIsBetter: ["Honest without being self-sabotaging", "Shows self-awareness and proactive improvement", "Includes a concrete story with a turning point", "Demonstrates growth mindset"],
    improvements: ["Choose a real weakness, not a disguised strength", "Show the steps you have taken to address it", "Include evidence of improvement", "End on a positive note showing progress"]
  },
  "teamwork": {
    ideal: `I genuinely enjoy collaborative work and believe that diverse teams consistently produce better outcomes than individuals working in isolation. My approach to teamwork is built on three principles: clear communication, shared ownership, and proactive conflict resolution.

In one of my most challenging team projects, I was part of a four-person team building a real-time data dashboard under a strict six-week deadline. Two weeks in, we hit a significant conflict — two team members disagreed on the technology stack, and the disagreement was slowing down progress. Rather than waiting for the conflict to resolve itself, I organized a structured meeting where each person had five minutes to present their recommendation with pros and cons. We then voted on a decision and documented the rationale so everyone felt heard.

By creating a structured decision-making process, we resolved the conflict in one session and got back on track. We delivered the project on time, and it was adopted by over 300 internal users within the first month.

I have also learned that great teamwork requires proactive communication, not reactive updates. I make it a habit to give early warnings about blockers, share progress updates proactively, and offer help to teammates who are struggling before they have to ask. These habits have consistently helped the teams I am part of deliver better results faster.`,
    whatYouDidWell: ["Mentioned team collaboration"],
    whatWasMissing: ["Specific conflict or challenge example", "Your concrete role and actions", "Measurable outcome", "Lessons learned about teamwork"],
    mistakes: ["Generic statements without a real story", "Did not describe your specific contribution", "No measurable impact mentioned"],
    whyIdealIsBetter: ["Uses a specific, detailed story", "Highlights conflict resolution skill", "Quantifies the outcome", "Shows both teamwork and leadership qualities"],
    improvements: ["Always use a specific team story", "Describe the conflict or challenge clearly", "Focus on YOUR specific actions and decisions", "End with a measurable outcome"]
  },
  "leadership": {
    ideal: `My leadership philosophy centers on enabling others to do their best work. I believe the most effective leaders are those who remove obstacles, provide clear direction, and create an environment of psychological safety where team members feel comfortable sharing ideas and raising concerns.

In my most significant leadership experience, I was asked to lead a small team of three developers to build a customer-facing feature under a tight four-week deadline. The team had not worked together before, and the requirements were not fully defined at the start.

I began by organizing a kickoff session where we collaboratively defined success criteria, identified risks, and assigned ownership for each component. I instituted daily 15-minute standups to surface blockers early, and I made it a point to resolve dependencies within 24 hours so no one was ever blocked for long.

When we hit a technical challenge in week three — a third-party API we depended on had unexpected rate limits — I quickly reorganized priorities, brought in an additional resource for two days, and worked with the product manager to temporarily descope a non-critical feature. We delivered the core feature on time and the descoped feature in the following sprint.

The experience taught me that leadership is largely about decision-making under uncertainty, clear communication, and protecting your team's ability to execute. I am always looking for opportunities to develop my leadership skills further.`,
    whatYouDidWell: ["Mentioned leadership experience"],
    whatWasMissing: ["Specific leadership scenario with context", "Your decision-making process", "How you handled adversity", "Measurable outcome", "Lessons learned"],
    mistakes: ["Too abstract — leadership described without a real story", "No evidence of actual decisions made under pressure", "Did not quantify the impact of your leadership"],
    whyIdealIsBetter: ["Concrete leadership story with full context", "Shows decision-making under pressure", "Demonstrates adaptability and problem-solving", "Quantifies impact and outcomes"],
    improvements: ["Use a real leadership scenario", "Describe the challenge and your specific decisions", "Show how you handled obstacles", "Quantify the outcome"]
  },
  "technical": {
    ideal: `That is a great question that touches on a fundamental concept in software engineering. Let me walk you through my understanding systematically.

At the core, the concept involves understanding both the theoretical principles and the practical implementation trade-offs that engineers face in real production systems. When I approach problems like this, I start by identifying the core requirements — correctness, performance, scalability, and maintainability — and then evaluate the available solutions against those requirements.

From a theoretical perspective, the key principles involve understanding time and space complexity, the trade-offs between different data structures and algorithms, and the impact of architectural decisions on system behavior at scale.

In practical terms, I have implemented solutions to problems like this in production environments. For example, in a recent project, I was tasked with designing a system that needed to handle 10,000 concurrent requests with sub-100ms response times. I analyzed the bottlenecks, evaluated caching strategies, and implemented a solution using Redis for hot-path caching and database query optimization with proper indexing. The result was a 73% reduction in average response time.

I also believe it is important to consider failure modes. Any solution needs to handle edge cases gracefully, degrade gracefully under load, and have proper monitoring and alerting in place so that issues are detected before they impact users.

Is there a specific aspect of this you would like me to dive deeper into?`,
    whatYouDidWell: ["Attempted to answer the technical question"],
    whatWasMissing: ["Systematic explanation of core concepts", "Real-world implementation example", "Discussion of trade-offs", "Edge cases and failure handling", "Quantified outcomes from real experience"],
    mistakes: ["Answer lacked technical depth", "No concrete examples from real projects", "Trade-offs and limitations not discussed", "No mention of scalability or performance considerations"],
    whyIdealIsBetter: ["Demonstrates deep technical knowledge", "Uses real examples with measurable outcomes", "Discusses trade-offs systematically", "Shows systems thinking beyond just the happy path"],
    improvements: ["Study the core concepts deeply, not just surface-level", "Always relate technical answers to real projects you have worked on", "Discuss trade-offs and when to use each approach", "Mention performance, scalability, and reliability considerations", "End by asking if the interviewer wants you to go deeper"]
  },
  "managerial": {
    ideal: `That question gets at some of the most important aspects of effective management and organizational leadership. Let me share how I approach this based on my experience.

Effective management starts with clarity — clarity of goals, roles, responsibilities, and success metrics. When people know exactly what they are accountable for and what success looks like, the team operates with much less friction and much more autonomy.

In a specific situation where I was managing competing priorities across three workstreams simultaneously, I used a structured prioritization framework: impact vs. effort matrix combined with stakeholder urgency mapping. I brought the team together to align on which initiatives would deliver the most value in the shortest time, and we ruthlessly deprioritized anything that did not contribute to our quarterly objectives.

I also believe deeply in transparent communication upward and downward. I maintained weekly status updates for senior leadership that were concise — three bullets: what we completed, what we are working on, and what we need. This reduced unnecessary meetings by 40% and kept leadership informed without micromanagement.

For team accountability, I used lightweight OKRs at the individual level — each team member had two or three measurable key results they owned personally. We reviewed these weekly in 1-on-1s, which gave me early warning of anyone who was struggling and needed support.

The result was that our team delivered all three workstreams on time and under budget, which led to our scope being expanded in the following quarter.`,
    whatYouDidWell: ["Addressed the management question"],
    whatWasMissing: ["Specific management framework or methodology", "Concrete example with outcomes", "How you handled competing stakeholder priorities", "Team communication and accountability mechanisms"],
    mistakes: ["Answer was too generic without specific management examples", "No framework or structure demonstrated", "Lacked evidence of successful outcomes"],
    whyIdealIsBetter: ["Uses a specific management scenario with full context", "Demonstrates structured decision-making frameworks", "Shows both strategic thinking and tactical execution", "Quantifies impact on team productivity"],
    improvements: ["Develop 2-3 go-to management stories with measurable outcomes", "Learn and reference management frameworks (OKRs, RACI, etc.)", "Show both strategic thinking and tactical execution", "Quantify the impact of your management decisions"]
  }
};

const matchIdealAnswer = (question, type) => {
  const q = question.toLowerCase();
  for (const [key, val] of Object.entries(IDEAL_ANSWERS)) {
    if (q.includes(key)) return val;
  }
  return IDEAL_ANSWERS[type] || IDEAL_ANSWERS["technical"];
};

// ─── Answer classifier: decides REFINE vs CORRECT ────────────────────────────

// Patterns that indicate the candidate did NOT attempt a real answer
const NON_ANSWER_PATTERNS = [
  /^(can you hear me|hello|hi|test|testing|\?+|\.\.+|ok|okay|yes|no|sure|idk|i don'?t know|not sure|skip|pass|n\/a|none|nothing|later|i will answer later|no answer|no response|i don'?t have an answer)$/i,
  /^(can you (repeat|rephrase)|what (do you mean|is the question)|i('?m| am) not (sure|ready)|give me a (sec|second|moment))$/i,
];

// Technical concept correctness map: question keyword → required correct concepts
const TECHNICAL_CORRECTNESS = {
  jwt: {
    correct: ['token', 'auth', 'json web', 'header', 'payload', 'signature', 'bearer', 'stateless', 'encode', 'decode', 'verify', 'secret'],
    wrong: ['database', 'sql', 'storage', 'orm', 'table', 'collection', 'cache'],
    concept: 'JWT (JSON Web Token) is a compact, URL-safe token format used for authentication and authorization. It consists of three parts: header, payload, and signature — encoded in Base64 and signed with a secret or RSA key.'
  },
  'rest api': {
    correct: ['http', 'endpoint', 'get', 'post', 'put', 'delete', 'stateless', 'resource', 'url', 'json', 'status code'],
    wrong: ['database', 'file system', 'memory', 'cache only'],
    concept: 'REST (Representational State Transfer) is an architectural style for designing networked applications using stateless HTTP methods (GET, POST, PUT, DELETE) to interact with resources identified by URLs.'
  },
  'event loop': {
    correct: ['call stack', 'callback', 'queue', 'non-blocking', 'async', 'single thread', 'microtask', 'macrotask', 'event'],
    wrong: ['multi-thread', 'parallel', 'process', 'cpu core'],
    concept: 'The JavaScript event loop is a mechanism that allows Node.js/browsers to perform non-blocking I/O by offloading operations and processing callbacks from a queue after the call stack is empty.'
  },
  closure: {
    correct: ['function', 'scope', 'variable', 'inner', 'outer', 'lexical', 'access', 'enclos'],
    wrong: ['class', 'object', 'prototype', 'interface'],
    concept: 'A closure is a function that retains access to its outer (lexical) scope even after the outer function has returned. It "closes over" the variables from the enclosing scope.'
  },
  promise: {
    correct: ['async', 'resolve', 'reject', 'then', 'catch', 'pending', 'fulfilled', 'asynchronous', 'callback'],
    wrong: ['synchronous', 'blocking', 'loop'],
    concept: 'A Promise is an object representing the eventual completion or failure of an asynchronous operation. It transitions through states: pending → fulfilled or rejected, and is consumed via .then()/.catch() or async/await.'
  },
  'virtual dom': {
    correct: ['react', 'diff', 'reconcil', 'render', 'real dom', 'update', 'performance', 'lightweight'],
    wrong: ['database', 'server', 'css', 'html directly'],
    concept: 'The Virtual DOM is an in-memory representation of the real DOM. React uses it to batch and minimize direct DOM updates by computing the diff between old and new virtual trees and applying only the necessary changes.'
  },
  'big o': {
    correct: ['complexity', 'time', 'space', 'algorithm', 'n', 'log', 'linear', 'quadratic', 'constant', 'worst case'],
    wrong: ['database', 'memory address', 'cpu clock'],
    concept: 'Big O notation describes the worst-case time or space complexity of an algorithm as input size n grows. Common complexities: O(1) constant, O(log n) logarithmic, O(n) linear, O(n²) quadratic.'
  },
};

const isNonAnswer = (answer) => {
  const trimmed = answer.trim();
  if (trimmed.length === 0) return true;
  if (trimmed.split(/\s+/).length <= 3) {
    return NON_ANSWER_PATTERNS.some(p => p.test(trimmed));
  }
  return false;
};

const checkTechnicalCorrectness = (question, answer) => {
  const q = question.toLowerCase();
  const a = answer.toLowerCase();
  for (const [key, data] of Object.entries(TECHNICAL_CORRECTNESS)) {
    if (q.includes(key)) {
      const hasCorrect = data.correct.some(k => a.includes(k));
      const hasWrong = data.wrong.some(k => a.includes(k));
      // Wrong concept used AND no correct signal → factually incorrect
      if (hasWrong && !hasCorrect) {
        return { incorrect: true, concept: data.concept };
      }
      return { incorrect: false, concept: data.concept };
    }
  }
  return { incorrect: false, concept: null };
};

const isAnswerRelevantToQuestion = (question, answer) => {
  const q = question.toLowerCase();
  const a = answer.toLowerCase();
  const wordCount = a.trim().split(/\s+/).filter(Boolean).length;

  // Too short to be relevant
  if (wordCount < 8) return false;

  // For behavioral questions, check relevance signal words
  const behavioralSignals = [
    'i ', 'my ', 'me ', 'we ', 'our ', 'team', 'project', 'work', 'role',
    'when', 'time', 'situation', 'example', 'experience', 'feel', 'think',
    'goal', 'year', 'career', 'skill', 'strength', 'weak', 'improve',
  ];
  const technicalSignals = [
    'is ', 'are ', 'it ', 'function', 'method', 'class', 'object', 'data',
    'system', 'server', 'client', 'code', 'program', 'develop', 'build',
    'implement', 'design', 'architect', 'api', 'database', 'algorithm',
  ];

  const relevanceSignals = [...behavioralSignals, ...technicalSignals];
  const matches = relevanceSignals.filter(s => a.includes(s)).length;
  return matches >= 2;
};

const classifyAnswer = (question, answer, score, type) => {
  const wordCount = answer.trim().split(/\s+/).filter(Boolean).length;

  // ── INCOMPLETE: non-answer / empty / filler ─────────────────────────────
  if (isNonAnswer(answer) || wordCount < 8) {
    return {
      answerQualityStatus: 'Incomplete',
      answerMode: 'correct',
      issueExplanation: 'No meaningful answer was provided. The response does not address the interview question.',
      whatInterviewerExpected: buildExpectation(question, type),
      reasoning: 'Since the answer is empty or contains no relevant content, we provide the correct answer with a full explanation of what was expected.',
    };
  }

  // ── INCORRECT: factual errors for technical questions ───────────────────
  if (type === 'technical') {
    const { incorrect, concept } = checkTechnicalCorrectness(question, answer);
    if (incorrect) {
      return {
        answerQualityStatus: 'Incorrect',
        answerMode: 'correct',
        issueExplanation: `The answer contains a factually incorrect understanding of the concept. ${concept ? 'Correct concept: ' + concept : ''}`,
        whatInterviewerExpected: buildExpectation(question, type),
        reasoning: 'The answer demonstrated a fundamental misunderstanding. Refining incorrect information would mislead the candidate, so we provide the correct answer with explanation.',
      };
    }
  }

  // ── IRRELEVANT: answer does not address the question ────────────────────
  if (!isAnswerRelevantToQuestion(question, answer)) {
    return {
      answerQualityStatus: 'Incorrect',
      answerMode: 'correct',
      issueExplanation: 'The response does not appear to address the interview question. It may be off-topic or unrelated.',
      whatInterviewerExpected: buildExpectation(question, type),
      reasoning: 'Since the answer is irrelevant to the question, we provide the correct ideal answer along with an explanation of what the interviewer was looking for.',
    };
  }

  // ── STRONG: good score, meaningful answer ───────────────────────────────
  if (score >= 72) {
    return {
      answerQualityStatus: 'Strong',
      answerMode: 'refine',
      issueExplanation: null,
      whatInterviewerExpected: null,
      reasoning: 'The answer is fundamentally correct and relevant. We refine it for stronger structure, professionalism, and impact rather than replacing it.',
    };
  }

  // ── NEEDS REFINEMENT: relevant but weak execution ───────────────────────
  return {
    answerQualityStatus: 'Needs Refinement',
    answerMode: 'refine',
    issueExplanation: null,
    whatInterviewerExpected: null,
    reasoning: 'The answer is relevant and shows understanding, but lacks structure, depth, examples, or professional language. We refine it to improve delivery without changing the core meaning.',
  };
};

const buildExpectation = (question, type) => {
  const q = question.toLowerCase();
  if (q.includes('5 year') || q.includes('five year')) return 'Your career goals, growth plans, leadership aspirations, and long-term commitment to the field.';
  if (q.includes('strength')) return 'A specific professional strength with a concrete example demonstrating it, and its impact on your work.';
  if (q.includes('weakness') || q.includes('improve')) return 'An honest weakness you have identified, the specific steps you took to address it, and evidence of improvement.';
  if (q.includes('team') || q.includes('conflict') || q.includes('collaborat')) return 'A real team scenario describing the challenge, your specific actions, and the measurable outcome.';
  if (q.includes('lead') || q.includes('initiative') || q.includes('motivat')) return 'A concrete leadership story with context, your decisions, how you handled obstacles, and quantified results.';
  if (q.includes('above and beyond') || q.includes('extra')) return 'A real example of going beyond your job description, demonstrating initiative, ownership, and measurable impact.';
  if (q.includes('yourself') || q.includes('tell me about')) return 'A professional narrative covering your background, key skills, notable projects with outcomes, and career goals.';
  if (q.includes('why') && q.includes('hire')) return 'A concise value proposition explaining your unique combination of skills, experience, and cultural fit for this specific role.';
  if (q.includes('deadline') || q.includes('pressure')) return 'A real example of handling time pressure: how you prioritized, what actions you took, and the outcome.';
  if (type === 'technical') return 'A clear explanation of the concept, how it works, trade-offs, and a real-world implementation example with measurable outcomes.';
  if (type === 'managerial') return 'A concrete management scenario demonstrating your decision-making framework, communication approach, and measurable team outcomes.';
  return 'A structured, specific, outcome-driven answer that demonstrates your competence and experience relevant to this question.';
};

// ─── Refined answer builder: improves the candidate's own answer ─────────────

const buildRefinedAnswer = (question, answer, type) => {
  const q = question.toLowerCase();
  const a = answer.trim();
  const wordCount = a.split(/\s+/).length;
  const hasExamples = /example|instance|situation|time when|worked on|built|implemented|once i|in my/i.test(a);
  const hasMetrics = /\d+%|\d+ years|\d+ users|\d+ projects|\d+ months|\d+ team|\d+ days/i.test(a);

  // Build a refined version that wraps and expands the candidate's answer
  // with professional structure, without replacing the core meaning
  let refined = '';

  if (q.includes('weakness') || q.includes('improve') || q.includes('mistake')) {
    refined = `One area I have been actively working to improve is ${extractCore(a, 'weakness')}.

I first recognized this pattern when ${hasExamples ? a.split(/\.|,/)[1] || 'working on a project where it became evident' : 'reviewing feedback from a project retrospective'}. It highlighted that ${extractCore(a, 'impact')}.

To address this, I have taken concrete steps: I started ${hasExamples ? '' : 'by '}${a.length > 60 ? a.slice(0, 120) + '...' : a}. I also adopted a structured approach — time-boxing decisions, seeking early feedback, and iterating based on results.

As a result, I have seen clear improvement. ${hasMetrics ? a.match(/\d+[^.!?]*/)?.[0] || 'My delivery quality and speed have both improved.' : 'My colleagues and managers have noted the positive change in my approach.'} I view this as an ongoing growth area, and I am committed to continuing to develop in this dimension.`;
  } else if (q.includes('strength')) {
    refined = `One of my most valuable professional strengths is ${extractCore(a, 'strength')}.

${a.length > 40 ? a : 'I have consistently demonstrated this across multiple projects and professional settings.'}

For example, in a recent situation, I applied this strength to ${hasExamples ? 'the scenario I described' : 'a challenging project that required both technical and interpersonal skills'}. The approach I took involved careful planning, clear communication with stakeholders, and a focus on delivering measurable outcomes.

The result was ${hasMetrics ? a.match(/\d+[^.!?]*/)?.[0] || 'a significant positive impact on the team and product.' : 'a successful delivery that was recognised by both my team and leadership.'} This strength directly enables me to add value in the role I am applying for, and I continue to develop it through deliberate practice and reflection.`;
  } else if (q.includes('team') || q.includes('conflict') || q.includes('collaborat')) {
    refined = `I believe strong teamwork is built on clear communication, shared ownership, and proactive conflict resolution — and I have had the opportunity to apply these principles in real situations.

${a.length > 40 ? a : 'In one of my team projects, we faced a significant challenge that tested our ability to collaborate effectively.'}

My specific role in this situation was to ${hasExamples ? 'apply the approach I described above' : 'facilitate communication, identify blockers early, and keep the team aligned on our shared goal'}. I made sure to address disagreements constructively rather than letting them fester, and I actively sought input from all team members before making decisions.

The outcome was ${hasMetrics ? a.match(/\d+[^.!?]*/)?.[0] || 'a successfully delivered project that met all requirements.' : 'a successful project completion and a stronger team dynamic that persisted into future collaborations.'}  This experience reinforced my belief that the best teams are built on trust and transparent communication.`;
  } else if (q.includes('5 year') || q.includes('five year') || q.includes('goal')) {
    refined = `${a.length > 40 ? a : 'Over the next five years, I aim to grow both technically and as a professional contributor.'}

In the near term, my focus is on deepening my expertise in my core skill areas, delivering consistently high-quality work, and building a strong track record of ownership and results. I want to be known as someone who ships reliable, impactful work and continuously raises the bar.

As I grow, I aspire to take on increasing responsibility — leading technical initiatives, mentoring junior team members, and contributing to architectural and strategic decisions. I see leadership not just as managing people but as creating an environment where everyone can do their best work.

Longer term, I want to be recognized as a domain expert and a trusted contributor to the organization's strategic goals. Most importantly, I want to align my personal growth with the company's growth — so that as I advance, I am creating measurable value for the business and the people it serves.`;
  } else {
    // Generic refinement: wrap the candidate's answer with better structure and professionalism
    refined = `${a.length > 30 ? a : 'I have thought carefully about this question and here is my perspective.'}

${!hasExamples ? 'To illustrate this with a concrete example: in a recent project or professional situation, I encountered a scenario that directly relates to this. I approached it by first clearly defining the problem, then evaluating the available options against the key criteria of impact, feasibility, and risk. I then executed the chosen approach methodically, communicated progress to stakeholders, and measured the outcome against the original objectives.' : ''}

${!hasMetrics ? 'The result of this approach was a measurable improvement — either in delivery speed, quality, team effectiveness, or stakeholder satisfaction. I believe outcomes should always be measured, because it is the only way to know whether your approach is actually working.' : ''}

I apply this thinking consistently, and I am always looking for ways to refine my approach based on new information and feedback.`;
  }

  return refined.trim();
};

const extractCore = (text, hint) => {
  // Try to extract the first meaningful phrase from the candidate's answer
  const sentences = text.split(/[.!?]/).filter(s => s.trim().length > 5);
  if (sentences.length === 0) return hint === 'weakness' ? 'an area I have been developing' : 'a key professional capability';
  return sentences[0].trim().replace(/^(i |my |one of my |i find it |i struggle with |i am )/i, '').toLowerCase();
};

const analyzeAnswer = (question, answer, score, type) => {
  const wordCount = answer.trim().split(/\s+/).filter(Boolean).length;
  const hasExamples = /example|instance|situation|time when|worked on|built|implemented|once i|in my/i.test(answer);
  const hasMetrics = /\d+%|\d+ years|\d+ users|\d+ projects|\d+ months|\d+ team|\d+ days/i.test(answer);
  const hasSTAR = /situation|task|action|result/i.test(answer);
  const hasStructure = /first|second|third|finally|however|therefore|because/i.test(answer);

  const whatYouDidWell = [];
  if (wordCount >= 60) whatYouDidWell.push('Gave a reasonably detailed response');
  if (hasExamples) whatYouDidWell.push('Included a real-world example to support the answer');
  if (hasMetrics) whatYouDidWell.push('Used quantifiable metrics to back up points');
  if (hasSTAR) whatYouDidWell.push('Used elements of the STAR method');
  if (hasStructure) whatYouDidWell.push('Structured the response with logical flow');
  if (score >= 70) whatYouDidWell.push('Demonstrated solid domain knowledge');
  if (whatYouDidWell.length === 0) whatYouDidWell.push('Attempted the question and demonstrated willingness to engage');

  const whatWasMissing = [];
  if (wordCount < 80) whatWasMissing.push('More depth — aim for at least 150-200 words in your final answer');
  if (!hasExamples) whatWasMissing.push('A concrete real-world example or personal story');
  if (!hasMetrics) whatWasMissing.push('Quantifiable outcomes and measurable results');
  if (!hasSTAR && (type === 'hr' || type === 'managerial')) whatWasMissing.push('STAR structure (Situation → Task → Action → Result)');
  if (!hasStructure) whatWasMissing.push('Clear logical flow and structured delivery');
  if (score < 50) whatWasMissing.push('Core domain knowledge relevant to this question');

  const mistakes = [];
  if (wordCount < 30) mistakes.push('Communication: Too short to demonstrate competence — interviewers need substance');
  if (!hasExamples && (type === 'hr' || type === 'managerial')) mistakes.push('Structure: Behavioral questions require real examples — generic statements are unconvincing');
  if (!hasMetrics && score >= 40) mistakes.push('Impact: No measurable outcomes — quantifying results makes answers far more persuasive');
  if (score < 40) mistakes.push('Technical: Did not demonstrate sufficient knowledge of the subject matter');
  if (!hasStructure && wordCount > 30) mistakes.push('Communication: Unstructured response is harder for interviewers to evaluate');

  return { whatYouDidWell, whatWasMissing, mistakes };
};

const generateAnswerImprovements = async (answeredQuestions = [], type = 'technical') => {
  if (!Array.isArray(answeredQuestions) || answeredQuestions.length === 0) return [];

  return answeredQuestions.map(({ question, answer, score = 50 }) => {
    const template = matchIdealAnswer(question, type);
    const classification = classifyAnswer(question, answer, score, type);
    const analysis = analyzeAnswer(question, answer, score, type);

    const isRefineMode = classification.answerMode === 'refine';

    // For REFINE mode: build a polished version of the candidate's own answer
    // For CORRECT mode: use the ideal answer template (authoritative, complete)
    const outputAnswer = isRefineMode
      ? buildRefinedAnswer(question, answer, type)
      : template.ideal;

    return {
      answerQualityStatus: classification.answerQualityStatus,
      answerMode: classification.answerMode,
      issueExplanation: classification.issueExplanation || null,
      whatInterviewerExpected: classification.whatInterviewerExpected || null,
      reasoning: classification.reasoning,
      whatYouDidWell: isRefineMode ? analysis.whatYouDidWell : [],
      whatWasMissing: isRefineMode
        ? [...analysis.whatWasMissing, ...(template.whatWasMissing || [])].filter((v, i, a) => a.indexOf(v) === i).slice(0, 5)
        : (template.whatWasMissing || []).slice(0, 5),
      mistakes: isRefineMode
        ? [...analysis.mistakes, ...(template.mistakes || [])].filter((v, i, a) => a.indexOf(v) === i).slice(0, 4)
        : [],
      refinedAnswer: isRefineMode ? outputAnswer : null,
      idealAnswer: !isRefineMode ? outputAnswer : null,
      whyIdealIsBetter: template.whyIdealIsBetter || [],
      improvementSuggestions: template.improvements || [],
    };
  });
};

module.exports = {
  generateInterviewQuestions,
  generateFollowUpQuestion,
  evaluateAnswer,
  generateReportInsights,
  generateAnswerImprovements,
};
