const Interview = require("../models/Interview");
const Resume = require("../models/Resume");
const Report = require("../models/Report");
const User = require("../models/User");

const {
    generateInterviewQuestions,
    generateFollowUpQuestion,
    evaluateAnswer,
    generateReportInsights,
    generateQuestionCoaching,
    generateAnswerImprovements
} = require("../services/ai.service");



// CREATE INTERVIEW

const createInterview = async (req, res, next) => {

    try {

        const {
            type,
            difficulty = "intermediate",
            jobRole,
            skills: customSkills
        } = req.body;


        console.log("INTERVIEW TYPE:", type);


        const resume = await Resume.findOne({
            user: req.user._id,
            isActive: true
        });


        const skills = customSkills?.length
            ? customSkills
            : (resume?.parsedData?.skills || []);



        const questions =
            await generateInterviewQuestions(
                type,
                skills,
                difficulty,
                resume?.parsedData || {}
            );


       if (!Array.isArray(questions)) {

    console.log("AI QUESTIONS RESPONSE:", questions);

    throw new Error(
        "AI did not return questions array"
    );

}


const interviewQuestions = questions.map(q => ({

    text: q.text,

    difficulty: q.difficulty || difficulty,

    category: q.category || type,

    answer: "",

    isFollowUp: q.isFollowUp || false

}));


        const interview =
            await Interview.create({

                user: req.user._id,

                resume: resume?._id,

                type,

                difficulty,

                jobRole,

                skills,

                questions: interviewQuestions,

                status: "pending"

            });



        res.status(201).json({

            success: true,

            interview

        });



    } catch(error){

        console.log(
            "CREATE INTERVIEW ERROR:",
            error
        );

        next(error);

    }

};




// START INTERVIEW

const startInterview = async(req,res,next)=>{

    try{

        const interview =
            await Interview.findOne({
                _id:req.params.id,
                user:req.user._id
            });


        if(!interview){

            return res.status(404).json({
                success:false,
                message:"Interview not found"
            });

        }


        interview.status="in-progress";
        interview.startedAt=new Date();

        await interview.save();


        res.json({
            success:true,
            interview
        });


    }catch(error){

        next(error);

    }

};




// SUBMIT ANSWER

const submitAnswer = async (req, res, next) => {

    try {

        const {
            questionIndex,
            answer,
            timeSpent,
            voiceMetrics
        } = req.body;


        const interview = await Interview.findOne({
            _id: req.params.id,
            user: req.user._id
        });


        if(!interview){

            return res.status(404).json({
                success:false,
                message:"Interview not found"
            });

        }


        const question = interview.questions[questionIndex];


        if(!question){

            return res.status(400).json({
                success:false,
                message:"Invalid question index"
            });

        }



        // Save candidate answer

        question.answer = answer;

        question.timeSpent = timeSpent || 0;

        question.voiceMetrics = voiceMetrics || {};

        question.answeredAt = new Date();



        await interview.save();



        // Send only success
        // No AI feedback here

        res.json({

            success:true,

            message:"Answer saved successfully",

            questionIndex

        });



    }catch(error){

        console.log(
            "SUBMIT ANSWER ERROR:",
            error
        );

        next(error);

    }

};


// COMPLETE INTERVIEW

const completeInterview = async(req,res,next)=>{

    try{


        const interview =
            await Interview.findOne({
                _id:req.params.id,
                user:req.user._id
            });



        if(!interview){

            return res.status(404).json({
                success:false,
                message:"Interview not found"
            });

        }



        const scores =
            calculateScores(
                interview.questions,
                interview.type
            );



        interview.scores=scores;

        interview.status="completed";

        interview.completedAt=new Date();



        await interview.save();



       const baseQuestions = interview.questions.map(q => ({
    question: q.text,
    answer: q.answer || '',
    score: q.evaluation?.score || scoreFromAnswer(q.answer || ''),
    feedback: q.evaluation?.feedback || ''
}));

// Run insights + per-question coaching in parallel
let insights;
let questionsAnalysis;

try {
    const [insightsResult, coachingResults] = await Promise.all([
        generateReportInsights(scores, baseQuestions, interview.type)
            .then(r => {
                if (!r || typeof r !== 'object') throw new Error('bad insights');
                return r;
            }),
        Promise.all(
            baseQuestions.map(q =>
                generateQuestionCoaching(q.question, q.answer, q.score)
                    .catch(() => buildFallbackCoaching(q.question, q.answer, q.score))
            )
        )
    ]);

    insights = insightsResult;
    questionsAnalysis = baseQuestions.map((q, i) => ({
        ...q,
        ...coachingResults[i]
    }));
} catch (aiErr) {
    console.error('AI insights failed, using fallback:', aiErr.message);
    insights = buildFallbackInsights(scores);
    questionsAnalysis = baseQuestions.map(q => ({
        ...q,
        ...buildFallbackCoaching(q.question, q.answer, q.score)
    }));
}


        const report =
await Report.create({

    user:req.user._id,

    interview:interview._id,

    interviewType:interview.type,

    interviewDate:interview.completedAt,

    scores,

    strengths:insights.strengths || [],

    weaknesses:insights.weaknesses || [],

    recommendations:
        insights.recommendations || [],

    learningRoadmap:
        insights.learningRoadmap || [],

    recruiterPerspective:
        insights.recruiterPerspective || "",

    practiceAreas:
        insights.practiceAreas || [],

    questionsAnalysis: questionsAnalysis

}).catch(async (err) => {
    // duplicate key — report already exists for this interview, return existing
    if (err.code === 11000) {
        return Report.findOne({ interview: interview._id });
    }
    throw err;
});

console.log("NEW REPORT CREATED:", report._id);
res.json({

    success:true,

    interview,

    report

});


}catch(error){

    console.error(
        "COMPLETE INTERVIEW ERROR:",
        error.message,
        error.code || ''
    );

    next(error);

}

};



// Pure rule-based fallback — used when AI call fails
const buildFallbackInsights = (scores) => {
  const overall = scores.overall || 0;

  const strengths = [];
  if (scores.communication >= 60) strengths.push('Clear communication and structured responses');
  if (scores.technical >= 60) strengths.push('Solid technical knowledge demonstrated');
  if (scores.confidence >= 60) strengths.push('Confident delivery throughout the interview');
  if (strengths.length === 0) strengths.push('Attempted all questions and showed willingness to engage');

  const weaknesses = [];
  if (scores.communication < 60) weaknesses.push('Communication needs more structure and clarity');
  if (scores.technical < 60) weaknesses.push('Technical depth needs improvement');
  if (scores.confidence < 60) weaknesses.push('Answers lacked confidence and specificity');
  if (weaknesses.length === 0) weaknesses.push('Minor inconsistencies in answer depth across topics');

  const recommendations = overall >= 70
    ? ['Polish answers with quantifiable outcomes', 'Prepare leadership and system design scenarios', 'Practice STAR-L method for senior roles']
    : overall >= 50
    ? ['Deepen knowledge in weak technical areas', 'Add real examples to every answer', 'Practice structured responses using STAR method']
    : ['Study core fundamentals thoroughly', 'Practice STAR method for all behavioral questions', 'Complete at least 3 mock interviews per week'];

  const learningRoadmap = overall >= 70
    ? ['Week 1-2: Sharpen top 5 answers with metrics', 'Week 3-4: Practice advanced scenarios under time pressure', 'Month 2: Target stretch roles to raise your ceiling']
    : ['Week 1-2: Rewrite weak answers using STAR method', 'Week 3-4: Study core concepts in your skill areas', 'Month 2: Do peer mock interviews and gather feedback'];

  const recruiterPerspective = overall >= 70
    ? 'This candidate shows strong potential and would likely advance in a competitive hiring process. Continue refining answers with measurable outcomes.'
    : overall >= 50
    ? 'This candidate shows potential but inconsistency in answers would raise concerns. More structured preparation is recommended.'
    : 'This candidate needs more structured interview preparation before applying to competitive roles.';

  const practiceAreas = [];
  if (scores.communication < 65) practiceAreas.push('Communication: Record and review your answers for clarity and filler words');
  if (scores.technical < 65) practiceAreas.push('Technical: Solve problems daily and review system design fundamentals');
  if (scores.confidence < 65) practiceAreas.push('Confidence: Practice assertive language and structured delivery');
  if (practiceAreas.length < 2) practiceAreas.push('Advanced: Research target companies and tailor answers to their values');

  return { strengths, weaknesses, recommendations, learningRoadmap, recruiterPerspective, practiceAreas };
};

const buildFallbackCoaching = (question, answer, score) => {
  const isStrong  = score >= 70;
  const hasAnswer = answer && answer.trim().length > 10;

  // Extract key words from the question to make the fallback feel specific
  const q = question.toLowerCase();
  const isTeamwork     = /team|collaborat|colleague|together/i.test(q);
  const isConflict     = /conflict|disagree|difficult person|challenge with/i.test(q);
  const isFailure      = /fail|mistake|went wrong|didn't work/i.test(q);
  const isStrength     = /strength|good at|excel|best quality/i.test(q);
  const isWeakness     = /weakness|improve|struggle|develop/i.test(q);
  const isLeadership   = /lead|manag|decision|ownership|responsib/i.test(q);
  const isTechnical    = /code|debug|design|implement|system|database|api|algorithm/i.test(q);
  const isMotivation   = /motivat|passion|drive|why|goal/i.test(q);
  const isPressure     = /pressure|deadline|stress|tight|urgent/i.test(q);

  let idealAnswer = '';

  if (!hasAnswer) {
    // No answer given — write a generic but question-specific sample
    if (isTeamwork)
      idealAnswer = 'In my last project, I worked closely with a team of four developers where clear communication was key. I made it a habit to share daily progress updates and flag blockers early so no one was blocked. When one teammate was struggling with their module, I paired with them after hours to help them get unstuck. The project shipped on time and the team appreciated the collaborative approach.';
    else if (isConflict)
      idealAnswer = 'During a group project, a teammate and I had different views on the technical approach. Instead of escalating it, I scheduled a one-on-one to understand their reasoning. We laid out both approaches with pros and cons and agreed on a hybrid solution. The outcome was better than either of our original ideas and we maintained a strong working relationship.';
    else if (isFailure)
      idealAnswer = 'Early in my career I underestimated the time needed for testing a feature and it caused a delay in the release. I took ownership immediately, communicated the delay to the team, and worked extra hours to close the gap. From that point I always build buffer time into my estimates and flag risks early. That experience made me a much more reliable team member.';
    else if (isStrength)
      idealAnswer = 'My strongest quality is my ability to break down complex problems into smaller, manageable steps. When I face an unfamiliar challenge, I research thoroughly, ask the right questions, and build a clear plan before executing. This approach has helped me consistently deliver quality work even in areas where I had limited prior experience.';
    else if (isWeakness)
      idealAnswer = 'I used to struggle with delegating tasks because I wanted to ensure quality by doing things myself. I recognized this was limiting the team and my own growth. I started deliberately assigning tasks to teammates with clear expectations and check-ins. Over time I have become much more comfortable trusting others and it has made the whole team more productive.';
    else if (isLeadership)
      idealAnswer = 'When our team lead was unavailable during a critical deployment, I stepped up to coordinate the release. I assigned clear responsibilities, set up a communication channel for real-time updates, and made the call to roll back when we hit an unexpected issue. The rollback was clean and we resolved the root cause within two hours. The team appreciated having a clear point of contact during the incident.';
    else if (isTechnical)
      idealAnswer = 'I approach technical problems by first understanding the requirements fully before writing any code. I break the solution into components, identify potential edge cases early, and write clean modular code with meaningful variable names. I always test my implementation against both expected and unexpected inputs before considering it done. Code reviews are something I actively seek out because they consistently improve my output.';
    else if (isMotivation)
      idealAnswer = 'I am motivated by solving problems that have a real impact on users. Seeing a feature I built being used by people and making their workflow easier is genuinely satisfying. I also stay motivated by continuously learning — I set aside time each week to study new concepts or improve my existing skills. That combination of impact and growth keeps me engaged even on challenging days.';
    else if (isPressure)
      idealAnswer = 'When facing tight deadlines I prioritize ruthlessly — I identify the tasks that are truly critical for the deadline and focus on those first. I communicate proactively with stakeholders about what is achievable and what may need to be descoped. I also break the work into small milestones so I can track progress and catch delays early. This approach has helped me consistently deliver under pressure without compromising quality.';
    else
      idealAnswer = 'I approach this kind of situation by first gathering all relevant information before making any decisions. I identify the key stakeholders involved and consider how my actions will affect them. I then take a clear, decisive action while staying open to feedback and adjusting if needed. Reflecting on outcomes is something I do consistently so I can improve my approach each time.';
  } else if (isStrong) {
    // Good answer — just use it as-is, AI would have refined it
    idealAnswer = answer;
  } else {
    // Weak answer — append what was missing based on question type
    const base = answer.trim();
    if (isTeamwork)
      idealAnswer = base + ' I made sure to communicate progress clearly with the team and supported teammates when they were blocked. The collaboration resulted in a successful outcome that none of us could have achieved individually.';
    else if (isFailure)
      idealAnswer = base + ' I took full ownership of the mistake, communicated it to the team immediately, and put a plan in place to prevent it from happening again. That experience taught me to always validate assumptions early and build in buffer time for testing.';
    else if (isLeadership)
      idealAnswer = base + ' I made sure everyone had clarity on their responsibilities and felt supported throughout. The outcome demonstrated that clear ownership and communication are the foundation of effective leadership.';
    else
      idealAnswer = base + ' I made sure to communicate clearly throughout the process and reflected on the outcome to identify what I could do better next time. This kind of experience has consistently helped me grow both technically and professionally.';
  }

  return {
    answerQualityStatus: isStrong ? 'Strong' : hasAnswer ? 'Needs Refinement' : 'Incomplete',
    answerMode: isStrong ? 'refine' : 'correct',
    idealAnswer: isStrong ? '' : idealAnswer,
    refinedAnswer: isStrong ? idealAnswer : '',
    improvementSuggestions: [
      isStrong ? 'Quantify your outcomes with specific numbers or metrics' : 'Add a specific real example from your own experience',
      isStrong ? 'End with the impact your action had on the team or project' : 'Describe the result or outcome of your actions'
    ],
    whatYouDidWell: isStrong ? ['Addressed the question directly', 'Showed relevant experience'] : (hasAnswer ? ['Attempted to answer the question'] : []),
    whatWasMissing: isStrong ? [] : ['Specific outcome or result', 'Concrete example with measurable impact']
  };
};

// Fallback scorer when no AI evaluation exists
const scoreFromAnswer = (answer = '') => {
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const hasExample = /example|situation|project|built|worked|implemented/i.test(answer);
  const hasStructure = /first|second|because|result|therefore|however/i.test(answer);
  let s = 0;
  if (words >= 80) s += 30;
  else if (words >= 50) s += 22;
  else if (words >= 25) s += 14;
  else if (words >= 10) s += 6;
  if (hasExample) s += 20;
  if (hasStructure) s += 15;
  return Math.min(Math.max(s, 10), 85);
};

// SCORE CALCULATION

const calculateScores = (questions,type)=>{


const answered =
    questions.filter(
        q => q.answer && q.answer.trim()
    );


if(!answered.length){

return {

overall:0,
technical:0,
communication:0,
confidence:0,
clarity:0,
problemSolving:0,
leadership:0

};

}


const avg =
answered.reduce(
(sum, q) => sum + (q.evaluation?.score || scoreFromAnswer(q.answer)),
0
) / answered.length;



return {


overall:Math.round(avg),


technical:
Math.round(avg),


communication:
Math.min(
100,
Math.round(avg + 5)
),


confidence:
Math.min(
100,
Math.round(avg + 3)
),


clarity:
Math.round(avg),


problemSolving:
Math.min(
100,
Math.round(avg + 4)
),


leadership:
type==="managerial"
?
Math.round(avg+8)
:
Math.round(avg)



};


};





const getMyInterviews = async(req,res,next)=>{

    try{


        const interviews =
            await Interview.find({
                user:req.user._id
            })
            .sort({
                createdAt:-1
            });



        res.json({

            success:true,

            interviews

        });



    }catch(error){

        next(error);

    }

};





const getInterviewById = async(req,res,next)=>{

    try{


        const interview =
            await Interview.findOne({
                _id:req.params.id,
                user:req.user._id
            });


        res.json({

            success:true,

            interview

        });



    }catch(error){

        next(error);

    }

};

const abandonInterview = async(req,res,next)=>{

    try{

        const interview =
            await Interview.findOneAndUpdate(
                {
                    _id:req.params.id,
                    user:req.user._id
                },
                {
                    status:"abandoned"
                },
                {
                    new:true
                }
            );


        if(!interview){

            return res.status(404).json({

                success:false,

                message:"Interview not found"

            });

        }


        res.json({

            success:true,

            interview

        });


    }catch(error){

        next(error);

    }

};



module.exports = {

    createInterview,

    startInterview,

    submitAnswer,

    completeInterview,

    getMyInterviews,

    getInterviewById,

    abandonInterview

};