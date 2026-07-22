const { HfInference } = require("@huggingface/inference");

console.log(
    "HF KEY:",
    process.env.HUGGINGFACE_API_KEY?.substring(0, 10)
);

const hf = new HfInference(process.env.HUGGINGFACE_API_KEY);


function cleanJSON(text) {
    try {
        let clean = text
            .replace(/```json/g, "")
            .replace(/```/g, "")
            .trim();

        if (clean.includes("[")) {
            clean = clean.substring(
                clean.indexOf("["),
                clean.lastIndexOf("]") + 1
            );
        } else if (clean.includes("{")) {
            clean = clean.substring(
                clean.indexOf("{"),
                clean.lastIndexOf("}") + 1
            );
        }

        return JSON.parse(clean);
    } catch (e) {
        console.error('cleanJSON parse failed. Raw text:', text?.substring(0, 200));
        throw new Error('AI returned invalid JSON: ' + e.message);
    }
}



const AI_TIMEOUT_MS = 20000;
const AI_QUESTION_TIMEOUT_MS = 8000;
const COACHING_MODEL = 'Qwen/Qwen2.5-72B-Instruct';
const FAST_MODEL     = 'meta-llama/Llama-3.1-8B-Instruct';

async function askAI(prompt, retries = 1, opts = {}) {
    const model       = opts.model       || FAST_MODEL;
    const temperature = opts.temperature ?? 0.3;
    const max_tokens  = opts.max_tokens  || 1200;
    const system      = opts.system      || null;

    const messages = system
        ? [{ role: 'system', content: system }, { role: 'user', content: prompt }]
        : [{ role: 'user', content: prompt }];

    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error('AI request timed out')), AI_TIMEOUT_MS)
            );
            const aiPromise = hf.chatCompletion({ model, messages, max_tokens, temperature });
            const response  = await Promise.race([aiPromise, timeoutPromise]);
            return response.choices[0].message.content;
        } catch (err) {
            console.error(`HuggingFace Error (attempt ${attempt + 1}):`, err.message);
            if (attempt === retries) throw err;
            await new Promise(r => setTimeout(r, 1500));
        }
    }
}





// ── Fallback question banks ───────────────────────────────────────────────────
const FALLBACK_QUESTIONS = {
  hr: [
    { text: 'Describe a time you had to adapt quickly to an unexpected change at work or in a project. What did you do?', category: 'Adaptability' },
    { text: 'Tell me about a situation where you disagreed with a teammate. How did you handle it?', category: 'Conflict Resolution' },
    { text: 'Walk me through a goal you set for yourself and the steps you took to achieve it.', category: 'Goal Setting' },
    { text: 'Describe a moment when you received critical feedback. How did you respond?', category: 'Self-Awareness' },
    { text: 'Give an example of a time you had to manage multiple priorities under a tight deadline.', category: 'Time Management' },
    { text: 'Tell me about a project where you had to collaborate with people from different backgrounds or skill sets.', category: 'Teamwork' },
    { text: 'Describe a failure you experienced. What did you learn from it?', category: 'Resilience' },
    { text: 'How do you stay motivated when working on long or repetitive tasks?', category: 'Work Ethic' },
  ],
  technical: [
    { text: 'Explain the difference between synchronous and asynchronous programming. When would you use each?', category: 'Concepts' },
    { text: 'Describe a technical problem you solved recently. Walk me through your debugging process.', category: 'Problem Solving' },
    { text: 'How do you ensure code quality in a team environment? What practices do you follow?', category: 'Best Practices' },
    { text: 'Explain how you would design a REST API for a user authentication system.', category: 'System Design' },
    { text: 'What is the difference between SQL and NoSQL databases? When would you choose one over the other?', category: 'Databases' },
    { text: 'How do you approach optimizing a slow-performing application or query?', category: 'Optimization' },
    { text: 'Describe your experience with version control. How do you handle merge conflicts?', category: 'Tools' },
    { text: 'Walk me through how you would test a new feature before deploying it to production.', category: 'Testing' },
  ],
  managerial: [
    { text: 'Describe a time you had to make a difficult decision with incomplete information. What was your process?', category: 'Decision Making' },
    { text: 'How do you prioritize tasks for your team when multiple deadlines conflict?', category: 'Planning' },
    { text: 'Tell me about a time you had to give difficult feedback to a team member. How did you approach it?', category: 'Leadership' },
    { text: 'Describe a situation where a project was going off track. What steps did you take to course-correct?', category: 'Ownership' },
    { text: 'How do you build trust and accountability within a team?', category: 'Team Management' },
    { text: 'Tell me about a time you had to manage a conflict between two team members.', category: 'Conflict Resolution' },
    { text: 'How do you communicate project status and risks to stakeholders?', category: 'Stakeholder Management' },
    { text: 'Describe how you have mentored or developed someone on your team.', category: 'Mentoring' },
  ],
};

function getFallbackQuestions(type, level) {
  const bank = FALLBACK_QUESTIONS[type] || FALLBACK_QUESTIONS.hr;
  // shuffle so each interview feels different
  const shuffled = [...bank].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 8).map(q => ({ ...q, difficulty: level }));
}

async function generateInterviewQuestions(
    type,
    skills = [],
    level = "Intermediate",
    resume = {}
) {

const sessionId = Math.floor(Math.random() * 1000000);

const prompt = `
You are an expert interviewer.

Interview Session ID: ${sessionId}

Generate a NEW and DIFFERENT interview every time.

Interview Type:
${type}

Candidate Skills:
${skills.join(", ") || "General"}

Experience:
${resume.experience || "Fresher"}

Difficulty:
${level}

RULES

• Never repeat common interview questions.
• Every interview should feel different.
• Use different wording every time.
• Use different categories.
• Mix direct, situational, behavioural and scenario-based questions.
• Avoid duplicate questions.
• Questions should not look like previous interviews.

For HR:
- Ask only behavioural questions.
- Topics:
  strengths,
  weaknesses,
  teamwork,
  communication,
  conflict,
  goals,
  failures,
  achievements,
  adaptability,
  work pressure,
  leadership,
  learning.

For Technical:
- Ask questions using candidate skills.
- Mix:
  theory,
  coding concepts,
  debugging,
  real projects,
  optimization,
  scenarios,
  best practices.

For Managerial:
- Ask about:
  leadership,
  ownership,
  decision making,
  deadlines,
  stakeholder management,
  mentoring,
  conflict resolution,
  planning.

Difficulty Rules

Beginner:
- Basic concepts.
- Easy examples.
- No deep scenarios.

Intermediate:
- Practical implementation.
- Real-world situations.
- Moderate difficulty.

Advanced:
- Expert concepts.
- Optimization.
- System design.
- Trade-offs.
- Complex scenarios.

VERY IMPORTANT

Generate EXACTLY 8 UNIQUE questions.

Every question MUST belong to a DIFFERENT category whenever possible.

Randomize:
- wording
- order
- categories
- scenarios

DO NOT repeat famous interview questions like:
"Tell me about yourself."
"What are your strengths?"
"Why should we hire you?"

unless absolutely necessary.

Return ONLY VALID JSON.

[
 {
   "text":"",
   "difficulty":"${level}",
   "category":""
 }
]
`;

try {
    const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('AI question timeout')), AI_QUESTION_TIMEOUT_MS)
    );
    const aiPromise = hf.chatCompletion({
        model: 'meta-llama/Llama-3.1-8B-Instruct',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 1200,
        temperature: 0.7
    }).then(r => r.choices[0].message.content);

    const text = await Promise.race([aiPromise, timeoutPromise]);
    const questions = cleanJSON(text);
    if (Array.isArray(questions) && questions.length >= 6) {
        console.log('AI questions generated successfully');
        return questions;
    }
    throw new Error('AI returned insufficient questions');
} catch (err) {
    console.warn('generateInterviewQuestions falling back to local bank:', err.message);
    return getFallbackQuestions(type, level);
}

}







async function generateFollowUpQuestion(
question,
answer,
type
) {

const prompt = `
You are an interviewer.

Question:
${question}

Candidate Answer:
${answer}

Generate ONE follow-up question.

RULES:

- Return ONLY valid JSON.
- No markdown.
- No explanation.

FORMAT:

{
"text":"",
"difficulty":"",
"category":"",
"isFollowUp":true
}

`;

const response = await hf.chatCompletion({

    model:"meta-llama/Llama-3.1-8B-Instruct",

    messages:[
        {
            role:"user",
            content:prompt
        }
    ],

    temperature:0.95,
    top_p:0.95,
    max_tokens:1000

});


const text = response.choices[0].message.content;

function cleanJSON(text) {

try {

let clean = text
.replace(/```json/g, "")
.replace(/```/g, "")
.trim();


if(clean.includes("[")){

clean = clean.substring(
clean.indexOf("["),
clean.lastIndexOf("]")+1
);

}

else if(clean.includes("{")){

clean = clean.substring(
clean.indexOf("{"),
clean.lastIndexOf("}")+1
);

}


return JSON.parse(clean);


}
catch(error){

console.log("JSON CLEAN ERROR");
console.log("RAW RESPONSE:");
console.log(text);


return {};

}

}

}





async function evaluateAnswer(
    question,
    answer,
    type
){

const prompt = `
You are an AI interview assistant.

Your task is NOT to give feedback or scores.

Analyze the candidate answer and create a better framed answer.

For each response return:

Question:
${question}

Candidate Answer:
${answer}


Rules:
1. If candidate answer is meaningful and relevant:
- Keep the same experience and information.
- Improve grammar, structure, clarity and professionalism.
- Do not add fake information.

2. If candidate answer is incomplete:
- Understand the candidate's intention.
- Create a sample professional answer.
- Keep it realistic for the candidate.

Return JSON only:

{
 "candidateAnswer": "",
 "newFramedAnswer": ""
}

`;



const text = await askAI(prompt);


console.log("EVALUATION RESPONSE:",text);


return cleanJSON(text);


}





async function generateReportInsights(scores, answers, type) {
    const answeredSummary = answers
        .filter(a => a.answer && a.answer.trim().length > 5)
        .slice(0, 6)
        .map((a, i) => `Q${i + 1}: ${a.question}\nA: ${a.answer.substring(0, 200)}`)
        .join('\n\n');

    const prompt = `You are an expert interview coach. Analyze this ${type} interview and return a JSON report.

Overall Score: ${scores.overall}/100
Technical: ${scores.technical} | Communication: ${scores.communication} | Confidence: ${scores.confidence} | Clarity: ${scores.clarity} | Problem Solving: ${scores.problemSolving} | Leadership: ${scores.leadership}

Sample Answers:
${answeredSummary || 'No answers provided'}

Return ONLY this exact JSON structure with no markdown, no explanation, no extra text:
{
  "strengths": ["string1", "string2", "string3"],
  "weaknesses": ["string1", "string2"],
  "recommendations": ["string1", "string2", "string3"],
  "learningRoadmap": ["Week 1-2: string", "Week 3-4: string", "Month 2: string"],
  "recruiterPerspective": "2-3 sentence recruiter assessment string",
  "practiceAreas": ["string1", "string2"]
}

IMPORTANT: Output must be valid JSON only. Start with { and end with }.`;

    const text = await askAI(prompt, 1);
    const result = cleanJSON(text);

    // Validate all required keys exist
    const required = ['strengths', 'weaknesses', 'recommendations', 'learningRoadmap', 'recruiterPerspective', 'practiceAreas'];
    for (const key of required) {
        if (!(key in result)) throw new Error(`AI response missing key: ${key}`);
    }

    return result;
}





async function generateQuestionCoaching(question, answer, score) {
    const hasAnswer = answer && answer.trim().length > 10;
    const isStrong  = score >= 70;

    const system = `You are a senior hiring manager with 15 years of experience conducting interviews at top companies.
Your job is to analyze a candidate's interview answer and write the ideal version of that answer.
You think from the interviewer's perspective — you know exactly what each question is testing and what a great answer looks like.
You NEVER repeat the candidate's answer back. You ALWAYS write a meaningfully better, more complete answer.
You write in natural spoken English, 4-6 sentences, no bullet points, no framework names.`;

    let userPrompt;

    if (!hasAnswer) {
        userPrompt = `Question: "${question}"

The candidate gave no answer.

Write the ideal answer a strong fresher/mid-level candidate would give for this exact question.
Make it specific, concrete, and impressive to an interviewer. Show the skill this question is testing.

Return ONLY this JSON:
{
  "answerMode": "correct",
  "answerQualityStatus": "Incomplete",
  "refinedAnswer": "",
  "idealAnswer": "<your 4-6 sentence ideal answer here>",
  "improvementSuggestions": ["<tip1>", "<tip2>"],
  "whatYouDidWell": [],
  "whatWasMissing": ["No answer was provided"]
}`;
    } else if (isStrong) {
        userPrompt = `Question: "${question}"
Candidate Answer: "${answer}"

This answer scored ${score}/100 — it is decent but can be elevated.

As a hiring manager, rewrite this answer the way a top candidate would deliver it:
- Identify what skill this question is testing
- Keep the candidate's core experience but make it sound more impactful
- Add specific outcomes, ownership language, and confidence
- The rewritten answer must be NOTICEABLY different and better than the original
- Do NOT just rephrase — add depth, specificity, and interviewer-pleasing language

Return ONLY this JSON:
{
  "answerMode": "refine",
  "answerQualityStatus": "Strong",
  "refinedAnswer": "<your elevated 4-6 sentence answer here>",
  "idealAnswer": "",
  "improvementSuggestions": ["<what would make it even stronger>", "<delivery tip>"],
  "whatYouDidWell": ["<what was good about their answer>"],
  "whatWasMissing": []
}`;
    } else {
        userPrompt = `Question: "${question}"
Candidate Answer: "${answer}"

This answer scored ${score}/100 — it is weak or incomplete.

As a hiring manager, write the ideal answer for this question:
- First identify: what is this question actually testing?
- What did the candidate get right (if anything)? Build on it.
- What is completely missing that an interviewer expects?
- Write a full, specific, impressive answer that directly addresses what the question is testing
- The ideal answer must be substantially different from the candidate's answer — not a light edit
- Make it realistic for a fresher or mid-level candidate

Return ONLY this JSON:
{
  "answerMode": "correct",
  "answerQualityStatus": "Needs Refinement",
  "refinedAnswer": "",
  "idealAnswer": "<your 4-6 sentence ideal answer here>",
  "improvementSuggestions": ["<key thing missing from their answer>", "<what would have impressed the interviewer>"],
  "whatYouDidWell": ["<what they got right, or 'Attempted the question' if nothing>"],
  "whatWasMissing": ["<main gap>", "<second gap>"]
}`;
    }

    const text = await askAI(userPrompt, 1, {
        model: COACHING_MODEL,
        temperature: 0.7,
        max_tokens: 800,
        system
    });
    return cleanJSON(text);
}

async function generateAnswerImprovements(
    question,
    answer
) {


    const prompt = `
You are an expert interview coach.


Question:
${question}


Candidate Answer:
${answer}


Suggest improvements.


Return ONLY JSON.


FORMAT:

{
"improvedAnswer":"",
"tips":[]
}

`;


    const text = await askAI(prompt);

    return cleanJSON(text);

}




module.exports = {

    generateInterviewQuestions,
    generateFollowUpQuestion,
    evaluateAnswer,
    generateReportInsights,
    generateQuestionCoaching,
    generateAnswerImprovements

};