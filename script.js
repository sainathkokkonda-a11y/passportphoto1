// State variables (Stored internally in mm)
let pageW_mm = 210;
let pageH_mm = 297;
let userImg = null;
let imgX = 0;
let imgY = 0;
let isDragging = false;
let startX = 0;
let startY = 0;

const cropCanvas = document.getElementById("psm-crop-canvas");
const cropCtx = cropCanvas.getContext("2d");
const sheetCanvas = document.getElementById("psm-sheet-canvas");
const sheetCtx = sheetCanvas.getContext("2d");

// Switch between the 4 top boxes
function psmSwitchTab(idx) {
  document.querySelectorAll(".psm-tab-btn").forEach((b, i) => {
    b.classList.toggle("active", i === idx);
  });
  document.querySelectorAll(".psm-panel").forEach((p, i) => {
    p.classList.toggle("active", i === idx);
  });

  if (idx === 1) psmUpdateCropBox();
  if (idx === 3) psmRenderSheet();
}

// BOX 1: Page Presets & Units
function psmApplyPagePreset() {
  const val = document.getElementById("psm-page-preset").value;
  const isInch = document.getElementById("psm-page-unit").checked;
  const presets = {
    A4: [210, 297],
    "4x6": [101.6, 152.4],
    "5x7": [127, 177.8],
    Letter: [215.9, 279.4]
  };

  if (presets[val]) {
    pageW_mm = presets[val][0];
    pageH_mm = presets[val][1];

    if (document.getElementById("psm-page-orient").value === "landscape") {
      [pageW_mm, pageH_mm] = [pageH_mm, pageW_mm];
    }

    document.getElementById("psm-page-w").value = isInch ? (pageW_mm / 25.4).toFixed(2) : pageW_mm;
    document.getElementById("psm-page-h").value = isInch ? (pageH_mm / 25.4).toFixed(2) : pageH_mm;
  }

  psmRenderSheet();
}

function psmTogglePageUnit() {
  const isInch = document.getElementById("psm-page-unit").checked;
  const wEl = document.getElementById("psm-page-w");
  const hEl = document.getElementById("psm-page-h");
  const mEl = document.getElementById("psm-page-margin");

  if (isInch) {
    document.getElementById("psm-lbl-ph").innerText = "Height (inch)";
    document.getElementById("psm-lbl-pw").innerText = "Width (inch)";
    document.getElementById("psm-lbl-pm").innerText = "Page Margin (inch)";
    wEl.value = (parseFloat(wEl.value) / 25.4).toFixed(2);
    hEl.value = (parseFloat(hEl.value) / 25.4).toFixed(2);
    mEl.value = (parseFloat(mEl.value) / 25.4).toFixed(2);
  } else {
    document.getElementById("psm-lbl-ph").innerText = "Height (mm)";
    document.getElementById("psm-lbl-pw").innerText = "Width (mm)";
    document.getElementById("psm-lbl-pm").innerText = "Page Margin (mm)";
    wEl.value = (parseFloat(wEl.value) * 25.4).toFixed(1);
    hEl.value = (parseFloat(hEl.value) * 25.4).toFixed(1);
    mEl.value = (parseFloat(mEl.value) * 25.4).toFixed(1);
  }
}

function psmChangeOrientation() {
  const wEl = document.getElementById("psm-page-w");
  const hEl = document.getElementById("psm-page-h");
  const temp = wEl.value;
  wEl.value = hEl.value;
  hEl.value = temp;
  psmRenderSheet();
}

// BOX 2: Photo Presets, Units & Cropping
function psmApplyPhotoPreset() {
  const val = document.getElementById("psm-photo-preset").value;
  const isInch = document.getElementById("psm-photo-unit").checked;

  if (val !== "Custom") {
    const [w, h] = val.split("x").map(Number);
    document.getElementById("psm-photo-w").value = isInch ? (w / 25.4).toFixed(2) : w;
    document.getElementById("psm-photo-h").value = isInch ? (h / 25.4).toFixed(2) : h;
    psmUpdateCropBox();
  }
}

function psmTogglePhotoUnit() {
  const isInch = document.getElementById("psm-photo-unit").checked;
  const wEl = document.getElementById("psm-photo-w");
  const hEl = document.getElementById("psm-photo-h");

  if (isInch) {
    document.getElementById("psm-lbl-ih").innerText = "Photo Height (inch)";
    document.getElementById("psm-lbl-iw").innerText = "Photo Width (inch)";
    wEl.value = (parseFloat(wEl.value) / 25.4).toFixed(2);
    hEl.value = (parseFloat(hEl.value) / 25.4).toFixed(2);
  } else {
    document.getElementById("psm-lbl-ih").innerText = "Photo Height (mm)";
    document.getElementById("psm-lbl-iw").innerText = "Photo Width (mm)";
    wEl.value = (parseFloat(wEl.value) * 25.4).toFixed(1);
    hEl.value = (parseFloat(hEl.value) * 25.4).toFixed(1);
  }
}

function getPhotoMM() {
  const isInch = document.getElementById("psm-photo-unit").checked;
  const w = parseFloat(document.getElementById("psm-photo-w").value) || 35;
  const h = parseFloat(document.getElementById("psm-photo-h").value) || 45;
  return isInch ? { w: w * 25.4, h: h * 25.4 } : { w, h };
}

function getPageMM() {
  const isInch = document.getElementById("psm-page-unit").checked;
  const w = parseFloat(document.getElementById("psm-page-w").value) || 210;
  const h = parseFloat(document.getElementById("psm-page-h").value) || 297;
  const m = parseFloat(document.getElementById("psm-page-margin").value) || 5;
  return isInch ? { w: w * 25.4, h: h * 25.4, m: m * 25.4 } : { w, h, m };
}

function psmUpdateCropBox() {
  const { w, h } = getPhotoMM();
  const maxH = 260;
  const ratio = w / h;
  cropCanvas.height = maxH;
  cropCanvas.width = Math.round(maxH * ratio);
  psmDrawCrop();
}

function psmLoadImage(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function (evt) {
    const img = new Image();
    img.onload = function () {
      userImg = img;
      imgX = 0;
      imgY = 0;
      const scaleFit = Math.max(cropCanvas.width / img.width, cropCanvas.height / img.height);
      document.getElementById("psm-zoom").value = scaleFit.toFixed(2);
      psmDrawCrop();
    };
    img.src = evt.target.result;
  };
  reader.readAsDataURL(file);
}

function psmDrawCrop() {
  const bg = document.getElementById("psm-bg-color").value;
  const bright = document.getElementById("psm-bright").value;
  const contrast = document.getElementById("psm-contrast").value;
  const zoom = parseFloat(document.getElementById("psm-zoom").value);
  const angle = (parseFloat(document.getElementById("psm-rotate").value) * Math.PI) / 180;

  cropCtx.save();
  cropCtx.fillStyle = bg;
  cropCtx.fillRect(0, 0, cropCanvas.width, cropCanvas.height);

  if (userImg) {
    cropCtx.filter = `brightness(${bright}%) contrast(${contrast}%)`;
    cropCtx.translate(cropCanvas.width / 2 + imgX, cropCanvas.height / 2 + imgY);
    cropCtx.rotate(angle);
    cropCtx.scale(zoom, zoom);
    cropCtx.drawImage(userImg, -userImg.width / 2, -userImg.height / 2);
  } else {
    cropCtx.fillStyle = "#64748b";
    cropCtx.font = "14px sans-serif";
    cropCtx.textAlign = "center";
    cropCtx.fillText("Upload Photo Above", cropCanvas.width / 2, cropCanvas.height / 2);
  }
  cropCtx.restore();

  // Subtle face alignment oval guide on screen preview
  cropCtx.save();
  cropCtx.strokeStyle = "rgba(13, 91, 181, 0.45)";
  cropCtx.setLineDash([4, 4]);
  cropCtx.lineWidth = 1.5;
  cropCtx.beginPath();
  cropCtx.ellipse(
    cropCanvas.width / 2,
    cropCanvas.height * 0.44,
    cropCanvas.width * 0.28,
    cropCanvas.height * 0.32,
    0,
    0,
    Math.PI * 2
  );
  cropCtx.stroke();
  cropCtx.restore();
}

// Dragging photo inside crop box (Mouse + Touch)
function startDrag(x, y) {
  isDragging = true;
  startX = x - imgX;
  startY = y - imgY;
}

function moveDrag(x, y) {
  if (!isDragging) return;
  imgX = x - startX;
  imgY = y - startY;
  psmDrawCrop();
}

function endDrag() {
  isDragging = false;
}

cropCanvas.addEventListener("mousedown", (e) => startDrag(e.offsetX, e.offsetY));
cropCanvas.addEventListener("mousemove", (e) => moveDrag(e.offsetX, e.offsetY));
window.addEventListener("mouseup", endDrag);

cropCanvas.addEventListener(
  "touchstart",
  (e) => {
    const r = cropCanvas.getBoundingClientRect();
    startDrag(e.touches[0].clientX - r.left, e.touches[0].clientY - r.top);
  },
  { passive: true }
);

cropCanvas.addEventListener(
  "touchmove",
  (e) => {
    if (!isDragging) return;
    e.preventDefault();
    const r = cropCanvas.getBoundingClientRect();
    moveDrag(e.touches[0].clientX - r.left, e.touches[0].clientY - r.top);
  },
  { passive: false }
);

window.addEventListener("touchend", endDrag);

// Generate clean single cropped photo at 300 DPI
function getCleanSinglePhotoCanvas(dpi) {
  const { w, h } = getPhotoMM();
  const pxW = Math.round((w / 25.4) * dpi);
  const pxH = Math.round((h / 25.4) * dpi);
  const tempCanvas = document.createElement("canvas");
  tempCanvas.width = pxW;
  tempCanvas.height = pxH;
  const tCtx = tempCanvas.getContext("2d");

  const bg = document.getElementById("psm-bg-color").value;
  const bright = document.getElementById("psm-bright").value;
  const contrast = document.getElementById("psm-contrast").value;
  const zoom = parseFloat(document.getElementById("psm-zoom").value);
  const angle = (parseFloat(document.getElementById("psm-rotate").value) * Math.PI) / 180;
  const ratioScale = pxW / cropCanvas.width;

  tCtx.fillStyle = bg;
  tCtx.fillRect(0, 0, pxW, pxH);

  if (userImg) {
    tCtx.filter = `brightness(${bright}%) contrast(${contrast}%)`;
    tCtx.translate(pxW / 2 + imgX * ratioScale, pxH / 2 + imgY * ratioScale);
    tCtx.rotate(angle);
    tCtx.scale(zoom * ratioScale, zoom * ratioScale);
    tCtx.drawImage(userImg, -userImg.width / 2, -userImg.height / 2);
  }

  return tempCanvas;
}

// BOX 4: Render Print Sheet at 300 DPI
function psmRenderSheet() {
  const dpi = 300;
  const preset = document.getElementById("psm-page-preset").value;
  const singlePhoto = getCleanSinglePhotoCanvas(dpi);
  const borderType = document.getElementById("psm-border").value;

  if (preset === "Single") {
    sheetCanvas.width = singlePhoto.width;
    sheetCanvas.height = singlePhoto.height;
    sheetCtx.drawImage(singlePhoto, 0, 0);
    drawPhotoBorder(sheetCtx, 0, 0, singlePhoto.width, singlePhoto.height, borderType);
    document.getElementById("psm-sheet-info").innerText =
      `Single Photo: ${singlePhoto.width} x ${singlePhoto.height} px (300 DPI)`;
    return;
  }

  const page = getPageMM();
  const gap_mm = parseFloat(document.getElementById("psm-gap").value) || 0;
  const copyMode = document.getElementById("psm-copy-mode").value;

  const sheetW = Math.round((page.w / 25.4) * dpi);
  const sheetH = Math.round((page.h / 25.4) * dpi);
  const marginPx = Math.round((page.m / 25.4) * dpi);
  const gapPx = Math.round((gap_mm / 25.4) * dpi);
  const pW = singlePhoto.width;
  const pH = singlePhoto.height;

  sheetCanvas.width = sheetW;
  sheetCanvas.height = sheetH;
  sheetCtx.fillStyle = "#ffffff";
  sheetCtx.fillRect(0, 0, sheetW, sheetH);

  const usableW = sheetW - marginPx * 2;
  const usableH = sheetH - marginPx * 2;
  const cols = Math.floor((usableW + gapPx) / (pW + gapPx));
  const rows = Math.floor((usableH + gapPx) / (pH + gapPx));
  const maxCopies = Math.max(0, cols * rows);
  const targetCopies = copyMode === "auto" ? maxCopies : Math.min(parseInt(copyMode, 10), maxCopies);

  let count = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (count >= targetCopies) break;
      const x = marginPx + c * (pW + gapPx);
      const y = marginPx + r * (pH + gapPx);
      sheetCtx.drawImage(singlePhoto, x, y);
      drawPhotoBorder(sheetCtx, x, y, pW, pH, borderType);
      count++;
    }
  }

  document.getElementById("psm-sheet-info").innerText =
    `Sheet: ${page.w.toFixed(1)} x ${page.h.toFixed(1)} mm | Total Photos: ${count}`;
}

function drawPhotoBorder(ctx, x, y, w, h, type) {
  if (type === "none") return;
  ctx.save();
  ctx.strokeStyle = type === "black" ? "#000000" : "#bbbbbb";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function psmDownload(format) {
  psmRenderSheet();
  const link = document.createElement("a");
  link.download = `passport-photo-sheet.${format}`;
  link.href = sheetCanvas.toDataURL(`image/${format}`, 0.95);
  link.click();
}

function psmPrintSheet() {
  psmRenderSheet();
  const dataUrl = sheetCanvas.toDataURL("image/png");
  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(
    `<img src="${dataUrl}" style="width:100%;max-width:100%;" onload="window.print();window.close();">`
  );
  win.document.close();
}

// Bind events cleanly (no inline handlers needed)
document.querySelectorAll(".psm-tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => psmSwitchTab(Number(btn.dataset.tab)));
});

document.querySelectorAll("[data-goto-tab]").forEach((btn) => {
  btn.addEventListener("click", () => psmSwitchTab(Number(btn.dataset.gotoTab)));
});

document.getElementById("psm-page-preset").addEventListener("change", psmApplyPagePreset);
document.getElementById("psm-page-unit").addEventListener("change", psmTogglePageUnit);
document.getElementById("psm-page-h").addEventListener("input", psmRenderSheet);
document.getElementById("psm-page-w").addEventListener("input", psmRenderSheet);
document.getElementById("psm-page-orient").addEventListener("change", psmChangeOrientation);
document.getElementById("psm-page-margin").addEventListener("input", psmRenderSheet);

document.getElementById("psm-file-input").addEventListener("change", psmLoadImage);
document.getElementById("psm-photo-preset").addEventListener("change", psmApplyPhotoPreset);
document.getElementById("psm-photo-unit").addEventListener("change", psmTogglePhotoUnit);
document.getElementById("psm-photo-h").addEventListener("input", psmUpdateCropBox);
document.getElementById("psm-photo-w").addEventListener("input", psmUpdateCropBox);
document.getElementById("psm-zoom").addEventListener("input", psmDrawCrop);
document.getElementById("psm-rotate").addEventListener("input", psmDrawCrop);

document.getElementById("psm-bright").addEventListener("input", psmDrawCrop);
document.getElementById("psm-contrast").addEventListener("input", psmDrawCrop);
document.getElementById("psm-bg-color").addEventListener("change", psmDrawCrop);
document.getElementById("psm-copy-mode").addEventListener("change", psmRenderSheet);
document.getElementById("psm-gap").addEventListener("input", psmRenderSheet);
document.getElementById("psm-border").addEventListener("change", psmRenderSheet);

document.getElementById("psm-dl-png").addEventListener("click", () => psmDownload("png"));
document.getElementById("psm-dl-jpg").addEventListener("click", () => psmDownload("jpeg"));
document.getElementById("psm-print-btn").addEventListener("click", psmPrintSheet);

// Initialize on load
psmUpdateCropBox();
