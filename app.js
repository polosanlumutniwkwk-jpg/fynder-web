import { FaceDetector, FilesetResolver } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";

const $ = (id) => document.getElementById(id);
const screens = ["homeScreen", "scanScreen", "resultScreen"];
let detector = null;
let currentUrl = null;
let cameraStream = null;
let lastFaceCount = 0;

function showScreen(id) {
  screens.forEach(s => $(s).classList.toggle("active", s === id));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setProgress(percent, status) {
  $("progressBar").style.width = `${percent}%`;
  $("scanPercent").textContent = `${percent}%`;
  $("scanStatus").textContent = status;
}

async function getDetector() {
  if (detector) return detector;
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
  );
  detector = await FaceDetector.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite",
      delegate: "CPU"
    },
    runningMode: "IMAGE",
    minDetectionConfidence: 0.5
  });
  return detector;
}

function drawBoxes(detections, image) {
  const canvas = $("overlay");
  const ctx = canvas.getContext("2d");
  const rect = image.getBoundingClientRect();
  const scale = window.devicePixelRatio || 1;
  canvas.width = rect.width * scale;
  canvas.height = rect.height * scale;
  ctx.scale(scale, scale);
  const sx = rect.width / image.naturalWidth;
  const sy = rect.height / image.naturalHeight;
  // The image uses object-fit: cover inside a square frame.
  const cover = Math.max(rect.width / image.naturalWidth, rect.height / image.naturalHeight);
  const offsetX = (rect.width - image.naturalWidth * cover) / 2;
  const offsetY = (rect.height - image.naturalHeight * cover) / 2;
  detections.forEach((item) => {
    const b = item.boundingBox;
    const x = b.originX * cover + offsetX;
    const y = b.originY * cover + offsetY;
    const w = b.width * cover;
    const h = b.height * cover;
    ctx.strokeStyle = "#12d9e8";
    ctx.lineWidth = 2;
    ctx.shadowColor = "#12d9e8";
    ctx.shadowBlur = 12;
    ctx.strokeRect(x, y, w, h);
    ctx.shadowBlur = 0;
    (item.keypoints || []).forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x * rect.width, p.y * rect.height, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = "#12d9e8";
      ctx.fill();
    });
  });
}

async function analyze(file) {
  if (!file || !file.type.startsWith("image/")) return;
  if (cameraStream) {
    cameraStream.getTracks().forEach(t => t.stop());
    cameraStream = null;
  }
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl = URL.createObjectURL(file);
  $("previewImage").src = currentUrl;
  $("resultImage").src = currentUrl;
  $("faceCount").textContent = "—";
  $("detectorState").textContent = "LOAD";
  setProgress(8, "Preparing image...");
  showScreen("scanScreen");

  const img = $("previewImage");
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
  });

  try {
    setProgress(25, "Initializing face detector...");
    const faceDetector = await getDetector();
    setProgress(55, "Detecting facial regions...");
    await new Promise(r => setTimeout(r, 350));
    const result = faceDetector.detect(img);
    const detections = result.detections || [];
    lastFaceCount = detections.length;
    drawBoxes(detections, img);
    $("faceCount").textContent = String(lastFaceCount);
    $("detectorState").textContent = "READY";
    setProgress(100, "Analysis complete.");
    await new Promise(r => setTimeout(r, 650));
    $("resultFaces").textContent = String(lastFaceCount);
    $("resultSummary").textContent = lastFaceCount
      ? `Found ${lastFaceCount} face region${lastFaceCount === 1 ? "" : "s"} in this image. No identity matching was performed.`
      : "No clear face region was detected. Try a brighter, front-facing photo.";
    showScreen("resultScreen");
  } catch (err) {
    console.error(err);
    $("detectorState").textContent = "ERROR";
    $("scanStatus").textContent = "Could not analyze image.";
    $("resultFaces").textContent = "—";
    $("resultSummary").textContent = "The face detector could not load. Check your internet connection and try again.";
    setTimeout(() => showScreen("resultScreen"), 700);
  }
}

$("uploadBtn").addEventListener("click", () => $("fileInput").click());
$("fileInput").addEventListener("change", e => analyze(e.target.files[0]));

$("cameraBtn").addEventListener("click", async () => {
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
    const video = document.createElement("video");
    video.srcObject = cameraStream;
    video.autoplay = true;
    video.playsInline = true;
    await video.play();
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    cameraStream.getTracks().forEach(t => t.stop());
    cameraStream = null;
    canvas.toBlob(blob => analyze(new File([blob], "camera-photo.jpg", { type: "image/jpeg" })), "image/jpeg", .92);
  } catch (err) {
    alert("Kamera tidak bisa dibuka. Izinkan akses kamera dan pastikan web memakai HTTPS.");
  }
});

function buildSearchLinks() {
  const term = $("nameInput").value.trim();
  if (!term) {
    $("nameInput").focus();
    $("nameInput").placeholder = "Enter a name first...";
    return;
  }
  const q = encodeURIComponent(term);
  const urls = {
    instagram: `https://www.google.com/search?q=site%3Ainstagram.com%2F+${q}`,
    tiktok: `https://www.tiktok.com/search?q=${q}`,
    youtube: `https://www.youtube.com/results?search_query=${q}`,
    x: `https://x.com/search?q=${q}&src=typed_query`
  };
  document.querySelectorAll(".platform").forEach(a => {
    a.href = urls[a.dataset.platform];
  });
}
$("searchBtn").addEventListener("click", buildSearchLinks);
$("nameInput").addEventListener("keydown", e => { if (e.key === "Enter") buildSearchLinks(); });
$("newScanBtn").addEventListener("click", () => {
  $("fileInput").value = "";
  $("overlay").getContext("2d").clearRect(0, 0, $("overlay").width, $("overlay").height);
  showScreen("homeScreen");
});
$("homeLink").addEventListener("click", e => { e.preventDefault(); showScreen("homeScreen"); });
$("menuBtn").addEventListener("click", () => showScreen("homeScreen"));
