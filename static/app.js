const button = document.getElementById("pushTalkButton");
const uploadAudioButton = document.getElementById("uploadAudioButton");
const audioFileInput = document.getElementById("audioFileInput");
const statusBadge = document.getElementById("statusBadge");
const statusText = document.getElementById("statusText");
const banglaResult = document.getElementById("banglaResult");
const englishResult = document.getElementById("englishResult");
const commandResult = document.getElementById("commandResult");
const robotResult = document.getElementById("robotResult");
const robotConnectionBadge = document.getElementById("robotConnectionBadge");
const cameraFrame = document.getElementById("cameraFrame");
const commandLog = document.getElementById("commandLog");

let mediaRecorder = null;
let mediaStream = null;
let audioChunks = [];
let isRecording = false;

function setRobotConnectionStatus(isConnected) {
  if (isConnected) {
    robotConnectionBadge.textContent = "🟢 Connected";
    robotConnectionBadge.className = "status-badge connected";
  } else {
    robotConnectionBadge.textContent = "🔴 Disconnected";
    robotConnectionBadge.className = "status-badge disconnected";
  }
}

async function refreshRobotStatus() {
  try {
    const response = await fetch('/robot-status');
    if (!response.ok) {
      setRobotConnectionStatus(false);
      return;
    }
    const data = await response.json();
    setRobotConnectionStatus(data.status === 'connected');
  } catch (error) {
    setRobotConnectionStatus(false);
  }
}

function setStatus(kind, text) {
  statusBadge.className = `status-badge ${kind}`;
  statusText.textContent = text;
}

function resetResults() {
  banglaResult.textContent = "—";
  englishResult.textContent = "—";
  commandResult.textContent = "—";
  robotResult.textContent = "—";
}

function appendCommandLog(message) {
  const logItem = document.createElement("li");
  logItem.className = "command-log-item";
  logItem.innerHTML = `<span>${new Date().toLocaleTimeString([], { hour12: false })}</span> → ${message}`;

  if (commandLog.children.length === 1 && commandLog.children[0].textContent.includes("No commands yet")) {
    commandLog.innerHTML = "";
  }

  commandLog.prepend(logItem);
}

async function startRecording() {
  if (isRecording) {
    return;
  }

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
    setStatus("idle", "This browser does not support microphone recording. Please upload an audio file instead.");
    return;
  }

  resetResults();
  setStatus("recording", "Recording… release to stop.");
  button.classList.add("recording");
  button.querySelector(".button-label").textContent = "Recording...";

  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mimeType = MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/ogg";
    mediaRecorder = new MediaRecorder(mediaStream, { mimeType });
    audioChunks = [];

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        audioChunks.push(event.data);
      }
    };

    mediaRecorder.start();
    isRecording = true;
  } catch (error) {
    console.error(error);
    setStatus("idle", "Microphone access was blocked or unavailable.");
    button.classList.remove("recording");
    button.querySelector(".button-label").textContent = "Push to Talk";
  }
}

function stopRecording() {
  if (!isRecording || !mediaRecorder) {
    return;
  }

  setStatus("processing", "Processing...");
  button.classList.remove("recording");
  button.querySelector(".button-label").textContent = "Processing...";
  mediaRecorder.stop();
  isRecording = false;

  if (mediaStream) {
    mediaStream.getTracks().forEach((track) => track.stop());
  }
}

function sendAudioToServer(blob, filename = "voice-command.webm") {
  const formData = new FormData();
  formData.append("audio", blob, filename);

  fetch("/process-audio", {
    method: "POST",
    body: formData,
  })
    .then((response) => response.json())
    .then((result) => {
      if (result.success) {
        banglaResult.textContent = result.bangla || "—";
        englishResult.textContent = result.english || "—";
        commandResult.textContent = result.command || "unknown";
        robotResult.textContent = result.robot_status || "unknown";
        setStatus("idle", "Completed successfully.");

        if (result.command) {
          appendCommandLog(`Command: ${result.command}`);
        }
      } else {
        setStatus("idle", result.error || "Processing failed.");
        robotResult.textContent = "Error";
        appendCommandLog(`Error: ${result.error || "Failed processing"}`);
      }
    })
    .catch((error) => {
      console.error(error);
      setStatus("idle", "The request failed. Please try again.");
      robotResult.textContent = "Error";
      appendCommandLog("Request failed.");
    })
    .finally(() => {
      button.querySelector(".button-label").textContent = "Push to Talk";
    });
}

async function uploadSelectedAudioFile() {
  const file = audioFileInput.files && audioFileInput.files[0];
  if (!file) {
    setStatus("idle", "Please choose an audio file first.");
    return;
  }

  resetResults();
  setStatus("processing", "Processing uploaded audio...");
  button.classList.remove("recording");
  button.querySelector(".button-label").textContent = "Processing...";

  try {
    const arrayBuffer = await file.arrayBuffer();
    const blob = new Blob([arrayBuffer], { type: file.type || "audio/webm" });
    if (blob.size > 0) {
      appendCommandLog("Uploading selected audio...");
      sendAudioToServer(blob, file.name);
    } else {
      setStatus("idle", "No audio was captured.");
      button.querySelector(".button-label").textContent = "Push to Talk";
    }
  } catch (error) {
    console.error(error);
    setStatus("idle", "Could not read the selected audio file.");
    button.querySelector(".button-label").textContent = "Push to Talk";
  }
}

window.addEventListener("load", () => {
  refreshRobotStatus();
  setInterval(refreshRobotStatus, 10000);
});

uploadAudioButton.addEventListener("click", () => {
  audioFileInput.click();
});

audioFileInput.addEventListener("change", () => {
  if (audioFileInput.files && audioFileInput.files.length > 0) {
    uploadSelectedAudioFile();
  }
});

function handleRecordingStop() {
  if (!mediaRecorder || mediaRecorder.state === "inactive") {
    return;
  }

  mediaRecorder.onstop = () => {
    const blob = new Blob(audioChunks, { type: mediaRecorder.mimeType || "audio/webm" });
    if (blob.size > 0) {
      appendCommandLog("Waiting for ASR result...");
      sendAudioToServer(blob);
    } else {
      setStatus("idle", "No audio was captured.");
      button.querySelector(".button-label").textContent = "Push to Talk";
    }
  };

  stopRecording();
}

button.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  startRecording();
});

button.addEventListener("pointerup", handleRecordingStop);
button.addEventListener("pointerleave", handleRecordingStop);
button.addEventListener("pointercancel", handleRecordingStop);
button.addEventListener("touchend", handleRecordingStop);
button.addEventListener("touchcancel", handleRecordingStop);
button.addEventListener("mouseup", handleRecordingStop);
