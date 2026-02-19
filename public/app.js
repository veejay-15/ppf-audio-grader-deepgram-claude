// ==============================
// PPF Audio Grader - Frontend
// ==============================

// Update this to your deployed backend URL
// Auto-detect: use same origin when deployed, localhost for local dev
const API_BASE_URL = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1"
  ? "http://localhost:8000"
  : "";

// DOM Elements
const form = document.getElementById("gradeForm");
const dropZone = document.getElementById("dropZone");
const audioFileInput = document.getElementById("audioFile");
const dropZoneContent = document.getElementById("dropZoneContent");
const fileSelected = document.getElementById("fileSelected");
const fileNameEl = document.getElementById("fileName");
const submitBtn = document.getElementById("submitBtn");
const loadingState = document.getElementById("loadingState");
const resultsSection = document.getElementById("resultsSection");
const emailPreview = document.getElementById("emailPreview");
const emailStatusText = document.getElementById("emailStatusText");
const errorState = document.getElementById("errorState");
const errorMessage = document.getElementById("errorMessage");
const retryBtn = document.getElementById("retryBtn");
const copyEmailBtn = document.getElementById("copyEmailBtn");

let selectedFile = null;

// ---- File Upload (Drag & Drop + Click) ----

dropZone.addEventListener("click", () => audioFileInput.click());

dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("drag-over");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("drag-over");
});

dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("drag-over");
  const file = e.dataTransfer.files[0];
  if (file) handleFileSelect(file);
});

audioFileInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (file) handleFileSelect(file);
});

function handleFileSelect(file) {
  const allowedTypes = [
    "audio/mpeg", "audio/wav", "audio/x-wav", "audio/mp4",
    "audio/ogg", "audio/webm", "audio/flac",
  ];
  const ext = file.name.split(".").pop().toLowerCase();
  const allowedExts = ["mp3", "wav", "m4a", "ogg", "webm", "flac"];

  if (!allowedExts.includes(ext) && !allowedTypes.includes(file.type)) {
    showError("Please upload a valid audio file (MP3, WAV, M4A, OGG, FLAC).");
    return;
  }

  if (file.size > 25 * 1024 * 1024) {
    showError("File is too large. Maximum size is 25 MB.");
    return;
  }

  selectedFile = file;
  dropZoneContent.classList.add("hidden");
  fileSelected.classList.remove("hidden");
  fileNameEl.textContent = `${file.name} (${(file.size / 1024 / 1024).toFixed(1)} MB)`;
}

// ---- Form Submission ----

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (!selectedFile) {
    showError("Please upload an audio file.");
    return;
  }

  const studentName = document.getElementById("studentName").value.trim();
  const coachEmail = document.getElementById("coachEmail").value.trim();
  const referenceScript = document.getElementById("referenceScript").value.trim();

  if (!studentName || !coachEmail || !referenceScript) {
    showError("Please fill in all fields.");
    return;
  }

  // Build form data
  const formData = new FormData();
  formData.append("audio_file", selectedFile);
  formData.append("reference_script", referenceScript);
  formData.append("student_name", studentName);
  formData.append("coach_email", coachEmail);

  // Show loading state
  form.classList.add("hidden");
  errorState.classList.add("hidden");
  resultsSection.classList.add("hidden");
  loadingState.classList.remove("hidden");

  try {
    const response = await fetch(`${API_BASE_URL}/api/grade`, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || `Server error (${response.status})`);
    }

    const data = await response.json();
    showResults(data);
  } catch (err) {
    showError(err.message || "Failed to connect to the grading server.");
    form.classList.remove("hidden");
  } finally {
    loadingState.classList.add("hidden");
  }
});

// ---- Display Results ----

function showResults(data) {
  loadingState.classList.add("hidden");
  resultsSection.classList.remove("hidden");

  // Update email status
  if (data.email_sent) {
    emailStatusText.textContent = "Grading complete! Results have been sent to the coach's email.";
  } else {
    emailStatusText.textContent = "Grading complete! (Email could not be sent — results shown below.)";
  }

  // Show the HTML email preview
  emailPreview.innerHTML = data.email_preview || "<p>No preview available.</p>";
}

// ---- Error Handling ----

function showError(message) {
  errorState.classList.remove("hidden");
  errorMessage.textContent = message;
}

// ---- Retry ----

retryBtn.addEventListener("click", () => {
  errorState.classList.add("hidden");
  form.classList.remove("hidden");
  resultsSection.classList.add("hidden");
});

// ---- Copy Email as Text ----

copyEmailBtn.addEventListener("click", () => {
  const previewText = emailPreview.innerText;
  navigator.clipboard.writeText(previewText).then(() => {
    copyEmailBtn.textContent = "Copied!";
    setTimeout(() => {
      copyEmailBtn.textContent = "Copy as Text";
    }, 2000);
  });
});
