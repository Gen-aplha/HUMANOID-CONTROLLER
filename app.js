const $=id=>document.getElementById(id);
let endpoint="",connected=false,recognition=null,activeMove=null,voiceStopTimer=null;
let faceSocket=null,faceRetryTimer=null,currentFaceState="idle";
function broadcastFaceState(state){
  currentFaceState=state;
  if(faceSocket&&faceSocket.readyState===WebSocket.OPEN){
    try{faceSocket.send(JSON.stringify({type:"face-state",state}))}catch(_){}
  }
}
function connectFaceSync(){
  clearTimeout(faceRetryTimer);
  try{
    faceSocket=new WebSocket("wss://nexora-life-face-sync.mayankhindubro.workers.dev/room");
    faceSocket.onopen=()=>{
      $("faceSyncLabel").textContent="FACE LINK CONNECTED";
      $("faceSyncLabel").style.color="#5be0ad";
      broadcastFaceState(currentFaceState);
    };
    faceSocket.onclose=()=>{
      $("faceSyncLabel").textContent="FACE LINK RECONNECTING";
      $("faceSyncLabel").style.color="#ffb65b";
      faceRetryTimer=setTimeout(connectFaceSync,2000);
    };
    faceSocket.onerror=()=>{try{faceSocket.close()}catch(_){}};
  }catch(_){
    $("faceSyncLabel").textContent="FACE LINK OFFLINE";
    faceRetryTimer=setTimeout(connectFaceSync,3000);
  }
}
connectFaceSync();
window.nexoraFaceState=broadcastFaceState;
function setConnection(ok,msg){connected=ok;$("connectionLabel").textContent=ok?"CONNECTED":"NOT CONNECTED";$("connectionTag").textContent=ok?"API REACHABLE":"DEMO MODE";$("controllerStatus").textContent=ok?"Reachable":"Offline";$("connectionMessage").textContent=msg;$("connectionLabel").style.color=ok?"#5be0ad":"#929bb7";document.querySelector(".pulse").style.background=ok?"#5be0ad":"#ffb65b"}
function cleanBase(v){return v.trim().replace(/\/+$/,"")}
async function sendMove(move){if(!connected||!endpoint){$("driveMessage").textContent="Preview only. Connect to a configured controller first.";return}
 if(activeMove===move&&move!=="stop")return;activeMove=move;$("driveMessage").textContent="Sending "+move+"…";
 try{const u=new URL("/command",endpoint);u.searchParams.set("move",move);const r=await fetch(u,{method:"GET",mode:"cors",cache:"no-store"});if(!r.ok)throw Error("HTTP "+r.status);$("driveMessage").textContent="Controller accepted: "+move;if(move==="stop")activeMove=null}catch(e){$("driveMessage").textContent="Command failed: "+e.message+". Check the ESP32 API and network."}}
$("connectBtn").addEventListener("click",async()=>{const v=cleanBase($("endpoint").value);if(!v){setConnection(false,"Enter the ESP32 address first.");return}try{const u=new URL("/status",v);const r=await fetch(u,{method:"GET",mode:"cors",cache:"no-store"});if(!r.ok)throw Error("HTTP "+r.status);endpoint=v;setConnection(true,"Controller status endpoint responded. Confirm its API matches this app before using movement controls.");}catch(e){endpoint="";setConnection(false,"Could not reach /status: "+e.message+". Preview mode remains active.");}});
document.querySelectorAll("[data-move]").forEach(b=>{const m=b.dataset.move;if(m==="stop"){b.addEventListener("click",()=>sendMove("stop"));return}b.addEventListener("pointerdown",e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);sendMove(m)});const release=()=>{if(activeMove===m)sendMove("stop")};b.addEventListener("pointerup",release);b.addEventListener("pointercancel",release);b.addEventListener("lostpointercapture",release);b.addEventListener("contextmenu",e=>e.preventDefault())});
$("loadCameraBtn").addEventListener("click",()=>{const url=$("cameraUrl").value.trim();if(!url){$("cameraStatus").textContent="Not connected";return}try{const u=new URL(url);if(!["http:","https:"].includes(u.protocol))throw Error("Use an HTTP(S) stream URL");const v=$("cameraVideo");v.src=u.href;v.style.display="block";$("cameraEmpty").style.display="none";v.play().then(()=>{$("cameraStatus").textContent="Loading stream"}).catch(()=>{$("cameraStatus").textContent="Playback blocked";$("cameraEmpty").style.display="flex";v.style.display="none";$("cameraEmpty").querySelector("b").textContent="Could not play this stream";});v.onplaying=()=>$("cameraStatus").textContent="Playing";v.onerror=()=>{$("cameraStatus").textContent="Stream error";$("cameraEmpty").style.display="flex";v.style.display="none"};}catch(e){$("cameraStatus").textContent=e.message}});
$("castBtn").addEventListener("click",async()=>{const v=$("cameraVideo");if(!v.src){$("driveMessage").textContent="Load a compatible camera video first.";return}try{if(v.remote?.prompt)await v.remote.prompt();else $("driveMessage").textContent="This browser/device does not expose video casting. Try a compatible casting browser or receiver."}catch(e){$("driveMessage").textContent="Casting was cancelled or unavailable."}});
function executeVoiceCommand(text){
 const t=text.toLowerCase();const map=[["forward",/\b(forward|go ahead)\b/],["backward",/\b(backward|reverse|go back)\b/],["left",/\b(left)\b/],["right",/\b(right)\b/],["stop",/\b(stop|halt)\b/]];const hit=map.find(x=>x[1].test(t));
 broadcastFaceState("thinking");
 if(hit){
  $("voiceResult").textContent="Heard: "+text+" → "+hit[0];
  Promise.resolve(sendMove(hit[0])).finally(()=>setTimeout(()=>broadcastFaceState("happy"),700));
  if(hit[0]!=="stop"){clearTimeout(voiceStopTimer);voiceStopTimer=setTimeout(()=>sendMove("stop"),900)}
 }else{
  $("voiceResult").textContent="Heard: "+text+". Try forward, backward, left, right or stop.";
  setTimeout(()=>broadcastFaceState("idle"),1200);
 }
}
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
if(SpeechRecognition){
 recognition=new SpeechRecognition();recognition.lang="en-IN";recognition.continuous=false;recognition.interimResults=false;
 recognition.onstart=()=>{broadcastFaceState("listening");$("voiceBtn").classList.add("listening");$("voiceLabel").textContent="Listening…"};
 recognition.onresult=e=>executeVoiceCommand(e.results[0][0].transcript);
 recognition.onerror=e=>{$("voiceResult").textContent="Voice error: "+e.error;broadcastFaceState("idle")};
 recognition.onend=()=>{$("voiceBtn").classList.remove("listening");$("voiceLabel").textContent="Start listening";if(currentFaceState==="listening")broadcastFaceState("idle")};
 $("voiceBtn").addEventListener("click",()=>{try{recognition.start()}catch(e){$("voiceResult").textContent="Voice recognition is already active."}});
}else{$("voiceBtn").disabled=true;$("voiceLabel").textContent="Voice recognition unavailable";$("voiceResult").textContent="Try a browser that supports speech recognition."}
