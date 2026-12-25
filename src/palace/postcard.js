/**
 * Generates a museum-style Forbidden City souvenir postcard PNG from the live WebGL canvas,
 * framed with warm Xuan-paper margin, calligraphy inscription, and a traditional red seal stamp.
 */
export function composePostcard(webglCanvas, landmark, atmosphere) {
  const out = document.createElement('canvas');
  const W = 1440;
  const H = 960;
  out.width = W;
  out.height = H;
  const ctx = out.getContext('2d');

  // Warm Xuan-paper card background
  ctx.fillStyle = '#f5efe4';
  ctx.fillRect(0, 0, W, H);

  // Subtle gold inner hairline border
  ctx.strokeStyle = 'rgba(166, 44, 34, 0.24)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, W - 48, H - 48);

  // Photo viewport box
  const padX = 52;
  const padTop = 52;
  const photoW = W - padX * 2;
  const photoH = 696;

  // Center-crop the live WebGL canvas nicely into the 16:9-ish frame
  const srcW = webglCanvas.width;
  const srcH = webglCanvas.height;
  const targetRatio = photoW / photoH;
  const srcRatio = srcW / srcH;

  let sx = 0;
  let sy = 0;
  let sw = srcW;
  let sh = srcH;
  if (srcRatio > targetRatio) {
    sw = srcH * targetRatio;
    sx = (srcW - sw) * 0.5;
  } else {
    sh = srcW / targetRatio;
    sy = (srcH - sh) * 0.5;
  }

  ctx.save();
  ctx.drawImage(webglCanvas, sx, sy, sw, sh, padX, padTop, photoW, photoH);
  // Subtle frame stroke around photograph
  ctx.strokeStyle = 'rgba(20, 17, 15, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(padX, padTop, photoW, photoH);
  ctx.restore();

  // Footer calligraphy inscription area
  const footerTop = padTop + photoH + 34;

  ctx.fillStyle = '#1b1614';
  ctx.font = '700 44px "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif';
  ctx.textBaseline = 'top';
  ctx.fillText(`紫禁城 · ${landmark.name}`, padX, footerTop + 4);

  ctx.fillStyle = '#5c4d44';
  ctx.font = '400 24px "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif';
  ctx.fillText(landmark.poem, padX, footerTop + 66);

  // Date & atmosphere stamp on the right
  const now = new Date();
  const dateStr = `${now.getFullYear()} 年 ${now.getMonth() + 1} 月 ${now.getDate()} 日`;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#6c5a4f';
  ctx.font = '400 21px "Noto Sans SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(`${atmosphere.title} · ${dateStr}`, W - padX - 104, footerTop + 22);

  ctx.fillStyle = '#8b776a';
  ctx.font = '400 18px "Noto Sans SC", "Microsoft YaHei", sans-serif';
  ctx.fillText('紫禁城中轴线数字游记', W - padX - 104, footerTop + 60);

  // Authentic traditional cinnabar-red Chinese seal stamp (朱文印章 · 紫禁游记)
  const sealSize = 78;
  const sealX = W - padX - sealSize;
  const sealY = footerTop + 14;
  ctx.save();
  ctx.fillStyle = '#a62c22';
  ctx.fillRect(sealX, sealY, sealSize, sealSize);
  ctx.strokeStyle = '#f5efe4';
  ctx.lineWidth = 3;
  ctx.strokeRect(sealX + 5, sealY + 5, sealSize - 10, sealSize - 10);

  ctx.fillStyle = '#f5efe4';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 25px "Noto Serif SC", "Songti SC", "SimSun", serif';
  // Traditional right-to-left seal order: 紫禁 / 游记
  ctx.fillText('紫', sealX + 54, sealY + 25);
  ctx.fillText('禁', sealX + 54, sealY + 54);
  ctx.fillText('游', sealX + 24, sealY + 25);
  ctx.fillText('记', sealX + 24, sealY + 54);
  ctx.restore();

  return out.toDataURL('image/png');
}
