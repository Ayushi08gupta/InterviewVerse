const { HfInference } = require("@huggingface/inference");

console.log(
    "HF KEY:",
    process.env.HUGGINGFACE_API_KEY?.substring(0, 10)
);

const hf = new HfInference(process.env.HUGGINGFACE_API_KEY);


function cleanJSON(text) {

    let clean = text
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim();


    // Extract JSON array
    if (clean.includes("[")) {
        clean = clean.substring(
            clean.indexOf("["),
            clean.lastIndexOf("]") + 1
        );
    }

    // Extract JSON object
    else if (clean.includes("{")) {
        clean = clean.substring(
            clean.indexOf("{"),
            clean.lastIndexOf("}") + 1
        );
    }


    return JSON.parse(clean);
}



async function askAI(prompt) {

    try {

        const response = await hf.chatCompletion({

            model: "meta-llama/Llama-3.1-8B-Instruct",

            messages: [
                {
                    role: "user",
                    content: prompt
                }
            ],

            max_tokens: 1200,
            temperature: 0.1

        });


        return response.choices[0].message.content;


    } catch (err) {

        console.error(
            "HuggingFace Error:",
            err.message
        );

        throw err;
    }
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

const text = await askAI(prompt);

return cleanJSON(text);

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





async function generateReportInsights(
    scores,
    answers,
    type
) {


    const prompt = `
Generate interview report.


Scores:
${JSON.stringify(scores)}


Answers:
${JSON.stringify(answers)}


Return ONLY JSON.


FORMAT:

{
"strengths":[],
"weaknesses":[],
"recommendations":[],
"learningRoadmap":[],
"recruiterPerspective":"",
"practiceAreas":[]
}

`;


    const text = await askAI(prompt);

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
    generateAnswerImprovements

};