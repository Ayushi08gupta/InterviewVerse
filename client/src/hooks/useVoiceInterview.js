import { useState, useEffect, useRef, useCallback } from "react";

const FILLER_WORDS = [
  "um",
  "uh",
  "like",
  "you know",
  "basically",
  "literally",
  "actually",
  "so",
  "right",
  "okay"
];


export const useVoiceInterview = () => {


const [isSpeaking,setIsSpeaking] = useState(false);
const [isListening,setIsListening] = useState(false);

const [transcript,setTranscript] = useState("");
const [interimTranscript,setInterimTranscript] = useState("");

const [waveformData,setWaveformData] =
useState(new Array(32).fill(2));

const [micPermission,setMicPermission] =
useState("pending");

const [speechSupported,setSpeechSupported] =
useState(true);


const recognitionRef = useRef(null);

const synthRef = useRef(
window.speechSynthesis
);


const micStreamRef = useRef(null);

const audioContextRef = useRef(null);

const analyserRef = useRef(null);

const animationRef = useRef(null);


const isListeningRef = useRef(false);

const recognitionRunningRef = useRef(false);

const restartTimerRef = useRef(null);





useEffect(()=>{


const SpeechRecognition =
window.SpeechRecognition ||
window.webkitSpeechRecognition;


if(!SpeechRecognition){

setSpeechSupported(false);

console.log(
"Speech recognition not supported"
);

}



return()=>{

clearTimeout(
restartTimerRef.current
);


if(recognitionRef.current){

try{

recognitionRef.current.abort();

}catch(e){}

}


synthRef.current?.cancel();


};


},[]);






const initRecognition = useCallback(()=>{


if(recognitionRef.current)
return;



const SpeechRecognition =
window.SpeechRecognition ||
window.webkitSpeechRecognition;



if(!SpeechRecognition)
return;




const recognition =
new SpeechRecognition();



recognition.continuous = false;

recognition.interimResults = true;

recognition.lang="en-US";

recognition.maxAlternatives=1;




recognition.onstart=()=>{


console.log(
"[VoiceHook] recognition started"
);


recognitionRunningRef.current=true;


};





recognition.onresult=(event)=>{


let finalText="";
let interim="";



for(
let i=event.resultIndex;
i<event.results.length;
i++
){


const text =
event.results[i][0].transcript;



if(event.results[i].isFinal){

finalText += text+" ";

}
else{

interim += text;

}


}



if(finalText.trim()){


console.log(
"FINAL:",
finalText
);


setTranscript(prev=>
prev+finalText
);


}



setInterimTranscript(interim);



};







recognition.onerror=(event)=>{


console.log(
"Speech Error:",
event.error
);



if(event.error==="not-allowed"){

setMicPermission(
"denied"
);

}



};







recognition.onend=()=>{


console.log(
"[VoiceHook] recognition ended"
);



recognitionRunningRef.current=false;



if(!isListeningRef.current)
return;




clearTimeout(
restartTimerRef.current
);



restartTimerRef.current =
setTimeout(()=>{


if(
isListeningRef.current &&
!recognitionRunningRef.current
){


try{


recognition.start();



console.log(
"Recognition restarted"
);



}
catch(error){


console.log(
"Restart prevented",
error.message
);


}



}


},800);





};




recognitionRef.current =
recognition;



},[]);









const requestMicPermission =
useCallback(async()=>{


try{


const stream =
await navigator.mediaDevices.getUserMedia({
audio:true
});


micStreamRef.current =
stream;



setMicPermission(
"granted"
);



initRecognition();



return true;



}
catch(error){


console.log(
"Mic error",
error
);


setMicPermission(
"denied"
);


return false;


}



},[initRecognition]);









const startListening =
useCallback(()=>{


if(
micPermission!=="granted"
){

console.log(
"Mic permission missing"
);

return;

}



initRecognition();



if(!recognitionRef.current)
return;



if(
recognitionRunningRef.current
){

console.log(
"Already listening"
);

return;

}




setTranscript("");

setInterimTranscript("");



isListeningRef.current=true;



try{


recognitionRef.current.start();


setIsListening(true);



}
catch(error){


console.log(
"Start error",
error
);


}



},[
micPermission,
initRecognition
]);









const stopListening =
useCallback(()=>{


isListeningRef.current=false;



clearTimeout(
restartTimerRef.current
);



try{


recognitionRef.current?.stop();


}
catch(error){}



setIsListening(false);



setInterimTranscript("");



return transcript;



},[transcript]);









const speak =
useCallback((text,onEnd)=>{


return new Promise(resolve=>{


synthRef.current.cancel();



const utter =
new SpeechSynthesisUtterance(text);



utter.rate=0.92;

utter.pitch=1;

utter.volume=1;



utter.onstart=()=>{

setIsSpeaking(true);

};



utter.onend=()=>{


setIsSpeaking(false);


onEnd?.();


resolve();


};




utter.onerror=()=>{


setIsSpeaking(false);


resolve();


};



synthRef.current.speak(
utter
);



});



},[]);










const stopSpeaking =
useCallback(()=>{


synthRef.current.cancel();

setIsSpeaking(false);


},[]);









const analyzeVoiceMetrics =
useCallback((text,duration)=>{


const words =
text.trim()
.split(/\s+/)
.filter(Boolean);



const wordCount =
words.length;



const wordsPerMinute =
duration>0
?
Math.round(
(wordCount/duration)*60
)
:
0;



const fillerCount =
words.filter(word=>
FILLER_WORDS.includes(
word.toLowerCase()
.replace(/[.,!?]/g,"")
)
).length;




return {


wordCount,

wordsPerMinute,

fillerCount,


confidenceScore:
Math.max(
10,
100-(fillerCount*5)
)



};



},[]);







return{


isSpeaking,

isListening,

transcript,

interimTranscript,


waveformData,


micPermission,


speechSupported,


requestMicPermission,


startListening,


stopListening,


speak,


stopSpeaking,


analyzeVoiceMetrics,


setTranscript


};



};