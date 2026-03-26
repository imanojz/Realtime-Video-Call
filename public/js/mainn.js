const Btn = document.getElementById("SubmitBTN");
const username = document.getElementById("username");
const ul = document.getElementById("ul");
const localVideo = document.getElementById("localVideo");
const localVideoBox = document.querySelector(".localBox");
const remoteVideo = document.getElementById("remoteVideo");
const mainPar = document.getElementById("mainParent");

let isMuted = false;
const muteIcon = document.getElementById("muteIcon");
let isCamoff = false;
const cameraIcon = document.getElementById("cameraIcon");

const Main = document.querySelector(".main");
const callingUserName = document.querySelector(".CallingName");
const ftEndBtn = document.querySelector(".BTNCallEnd");
const EndCallBtn = document.getElementById("EndCallIcon");
let caller = [];

const CallName = document.querySelector(".caller-name");
const AnswerCall = document.getElementById("AnswerCall");
const EndCall = document.getElementById("CutCall");
const removePopBtn = document.getElementById("closePopupBtn");

const socket = io();
let localStream;

const PeerConnection = (() => {
    let peerConnection;

    const createPeerConnection = () => {

        const config = {
            iceService: [
                {
                    urls: "stun:stun.l.google.com:19302"
                }
            ]
        };

        peerConnection = new RTCPeerConnection(config);

        // add LocalStream to peer connection
        localStream.getTracks().forEach( track => {
            peerConnection.addTrack(track, localStream);
        });

        // listen to remote stream and add to peer connection
        peerConnection.ontrack = (event) => {
            remoteVideo.srcObject = event.streams[0];
        };

        // listen from iceCandidate and emit on server from socket
        peerConnection.onicecandidate = (event) => {
            if(event.candidate){
                socket.emit("icecandidate", event.candidate);
            }
        };
        return peerConnection;
    };

    return {
        getInstance: () => {
            if(!peerConnection){
                peerConnection = createPeerConnection();
            }
            return peerConnection;
        }
    }
})();

Btn.addEventListener("click", (e) => {
    if(username.value){
        console.log(username.value);
        socket.emit("join-user", username.value);
        StartVideo();
        mainPar.setAttribute("class", "videoPage");
    }
});



socket.on("joined", (allusers) => {
    
    console.log("joined Object: ", {allusers});

    const printJoinedUsers = () => {
        ul.innerHTML = "";
        for(const user in allusers){
            const li = document.createElement("li");

            const sp1 = document.createElement("span");
            sp1.setAttribute("class", "U1");

            const sp2 = document.createElement("span");
            sp2.setAttribute("class", "U2");
            sp2.textContent = user;

            if(user !== username.value){
                const img = document.createElement("img");
                img.setAttribute("height", "100%");
                img.setAttribute("width", "100%");
                img.setAttribute("src", "/images/phone.png");

                img.addEventListener("click", (e) => {
                    videoCall_New(user);
                });

                sp1.appendChild(img);
            }

            li.appendChild(sp1);
            li.appendChild(sp2);
            ul.appendChild(li);
           
        }
    };
    printJoinedUsers();
});

 

// removePopBtn.addEventListener("click", (e) => {
//     mainPar.setAttribute("class", "videoPage");  
// });


EndCallBtn.addEventListener("click", (e) => {
    socket.emit("end-call", caller);
    // socket.emit("clickEndshowCall", caller);
});





socket.on("offer", async ({from, to, offer}) => {
    const pc = PeerConnection.getInstance();
    await pc.setRemoteDescription(offer);
    
    if(offer){
         mainPar.setAttribute("class", "calling");
         CallName.textContent = `${from} is Calling...`;
         caller = [from, to];

         AnswerCall.addEventListener("click", async () => {
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            socket.emit("answer", {from, to, answer: pc.localDescription});
            socket.emit("callbtn", {from, to});
         });

         EndCall.addEventListener("click", () => {
            mainPar.setAttribute("class", "CallEnded");
            socket.emit("callDisconnect", {from, to});
         });
    }
});



socket.on("answer", async ({from, to, answer}) => {
    const pc = PeerConnection.getInstance();
    await pc.setRemoteDescription(answer);
    caller = [from, to];
});



socket.on("icecandidate", async (candidate) => {
    const pc = PeerConnection.getInstance();
    await pc.addIceCandidate(new RTCIceCandidate(candidate));
});


removePopBtn.addEventListener("click", () => {
    socket.emit("end-call", caller);
});

socket.on("end-call", (caller) => {
    videoCall_delete();
    ftEndBtn.classList.add("dn");
    setTimeout(()=>{
        localVideoBox.classList.remove("minimise");
    }, 100);
});


// socket.on("clickEndshowCall", (caller) => {
//     ul.classList.remove("dn");
// });


socket.on("callDisconnect", ({from, to}) => {
    mainPar.setAttribute("class", "CallDisconnect");
});


socket.on("callbtn", ({from, to}) => {
    mainPar.setAttribute("class", "videoPage");
    ul.classList.add("dn");
    ftEndBtn.classList.remove("dn");
    setTimeout(()=>{
        localVideoBox.classList.add("minimise");
    }, 100);
});


// Camera On/Off Btn
cameraIcon.addEventListener("click", function(){
    toggleCamera();
});

socket.on('peer-toggle-camera', ({ isCameraOff }) => {
  console.log('Peer camera status changed:', isCameraOff);
});


// Camera Exccess function
const toggleCamera = () => {
  const videoTrack = localStream.getVideoTracks()[0];
  if(isCamoff){
    videoTrack.enabled = true;
    cameraIcon.innerHTML = "<i class='fas fa-video'></i>";
    isCamoff = false;
  }
  else{
    videoTrack.enabled = false;
    cameraIcon.innerHTML = "<i class='fas fa-video-slash'></i>";
    isCamoff = true;
  }

  socket.emit('toggle-camera', { isCameraOff: !videoTrack.enabled });
};


// Mute Icon Btn 
muteIcon.addEventListener("click", function(e){
    toggleMute();
});

socket.on('peer-toggle-mute', ({ isMuted }) => {
  console.log('Peer mute status changed:', isMuted);
});

// Mute-Call Function
const toggleMute = async () => {
  const audioTrack = await localStream.getAudioTracks()[0];

  if (isMuted) {
    // 🔊 Unmute
    audioTrack.enabled = true;
    muteIcon.innerHTML = "<i class='fas fa-microphone'></i>";
    muteIcon.style.color = "#444444";
    isMuted = false;
  } else {
    // 🔇 Mute
    audioTrack.enabled = false;
    muteIcon.innerHTML = "<i class='fas fa-microphone-slash'></i>";
    muteIcon.style.color = "red";
    isMuted = true;
  }
  

  // Emit event to inform other user
  socket.emit('toggle-mute', { isMuted: !audioTrack.enabled });
};


// End Call Function
const videoCall_delete = async () => {
    const pc = PeerConnection.getInstance();
    if(pc){
        pc.close();
    }
};


// Start Call Function
const videoCall_New = async (user) => {
    console.log("Start Call user", user);

    callingUserName.innerText = `Calling the ${user}, please wait.`;
    mainPar.setAttribute("class", "CallingPop");

    const pc = PeerConnection.getInstance();
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    socket.emit("offer", {from: username.value, to: user, offer: pc.localDescription });
};



const StartVideo = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
    localStream = stream;
    localVideo.srcObject = stream;
};

