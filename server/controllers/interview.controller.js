const Interview = require("../models/Interview");
const Resume = require("../models/Resume");
const Report = require("../models/Report");
const User = require("../models/User");

const {
    generateInterviewQuestions,
    generateFollowUpQuestion,
    evaluateAnswer,
    generateReportInsights,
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



       const reportQuestions =
interview.questions.map(q=>({

    question:q.text,

    answer:q.answer,

    score:q.evaluation?.score || 0,

    feedback:q.evaluation?.feedback || ""

}));



const insights =
await generateReportInsights(
    scores,
    reportQuestions,
    interview.type
);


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

    questionsAnalysis: reportQuestions

});

console.log("NEW REPORT CREATED:", report._id);
res.json({

    success:true,

    interview,

    report

});


}catch(error){

    console.log(
        "COMPLETE INTERVIEW ERROR:",
        error
    );

    next(error);

}

};



// SCORE CALCULATION

const calculateScores = (questions,type)=>{


const answered =
    questions.filter(
        q=>q.answer && q.evaluation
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
(sum,q)=>sum+(q.evaluation.score || 0),
0
)/answered.length;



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