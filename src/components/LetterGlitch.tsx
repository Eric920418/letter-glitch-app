'use client';

import { useRef, useEffect, useCallback } from 'react';

interface LetterGlitchProps {
  glitchColors?: string[];
  glitchSpeed?: number;
  centerVignette?: boolean;
  outerVignette?: boolean;
  smooth?: boolean;
  characters?: string;
  scrollSpeed?: number;
  heroImage?: string;
  heroOffsetX?: number; // 主視覺水平偏移 (正值往右)
  heroOffsetY?: number; // 主視覺垂直偏移 (正值往下)
  heroScale?: number; // 主視覺大小 (0-1，預設 0.35)
  phase1Duration?: number; // 纯滚动
  phase2Duration?: number; // 放大
  phase3Duration?: number; // 打散到轮廓
  phase4Duration?: number; // 显形
}

const LetterGlitch = ({
  glitchColors = ['#2b4539', '#61dca3', '#61b3dc'],
  glitchSpeed = 50,
  centerVignette = false,
  outerVignette = true,
  smooth = true,
  characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ!@#$%^&*()-_+=/[]{};:<>.,0123456789',
  scrollSpeed = 30,
  heroImage,
  heroOffsetX = 0,
  heroOffsetY = 0,
  heroScale = 0.35,
  phase1Duration = 2000,
  phase2Duration = 2000,
  phase3Duration = 2000,
  phase4Duration = 1500
}: LetterGlitchProps) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const context = useRef<CanvasRenderingContext2D | null>(null);
  const lastGlitchTime = useRef(Date.now());
  const startTime = useRef<number | null>(null);
  const heroMask = useRef<ImageData | null>(null);
  const heroImageRef = useRef<HTMLImageElement | null>(null);
  const imageLoaded = useRef(false);

  const scaleRef = useRef(1);
  const phaseRef = useRef<1 | 2 | 3 | 4 | 5>(1);
  const maskStrengthRef = useRef(0);
  const heroOpacityRef = useRef(0);

  const columns = useRef<{
    chars: {
      char: string;
      color: string;
      targetColor: string;
      colorProgress: number;
      disperseAngle: number;  // 打散方向
      disperseSpeed: number;  // 打散速度
      disperseThreshold: number; // 何時開始打散 (0-1)
    }[];
    scrollY: number;
    speed: number;
  }[]>([]);

  const gridInfo = useRef({ numCols: 0, numRows: 0, width: 0, height: 0 });
  const heroDrawInfo = useRef({ x: 0, y: 0, width: 0, height: 0 });

  const lettersAndSymbols = Array.from(characters);

  const fontSize = 16;
  const charWidth = 10;
  const charHeight = 20;

  const getRandomChar = () => lettersAndSymbols[Math.floor(Math.random() * lettersAndSymbols.length)];
  const getRandomColor = () => glitchColors[Math.floor(Math.random() * glitchColors.length)];

  const hexToRgb = (hex: string) => {
    const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
    hex = hex.replace(shorthandRegex, (_m, r, g, b) => r + r + g + g + b + b);
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) } : null;
  };

  const interpolateColor = (start: { r: number; g: number; b: number }, end: { r: number; g: number; b: number }, factor: number) => {
    return `rgb(${Math.round(start.r + (end.r - start.r) * factor)}, ${Math.round(start.g + (end.g - start.g) * factor)}, ${Math.round(start.b + (end.b - start.b) * factor)})`;
  };

  const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
  const easeInOutCubic = (t: number) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const loadHeroImage = useCallback(() => {
    console.log('loadHeroImage called, heroImage:', heroImage, 'imageLoaded:', imageLoaded.current);
    if (!heroImage || imageLoaded.current) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      console.log('img.onload triggered');
      heroImageRef.current = img;

      const { width, height } = gridInfo.current;
      console.log('gridInfo:', width, height);
      if (width === 0 || height === 0) return;

      // 響應式調整：手機版使用不同的縮放和偏移
      const isMobile = width < 768;
      const responsiveHeroScale = isMobile ? Math.min(heroScale * 1.2, 0.9) : heroScale;
      const responsiveOffsetX = isMobile ? 0 : heroOffsetX; // 手機版置中

      // 计算图片绘制位置（底部貼地）
      const imgScale = Math.min(width / img.width, height / img.height) * responsiveHeroScale;
      const drawWidth = img.width * imgScale;
      const drawHeight = img.height * imgScale;
      const drawX = (width - drawWidth) / 2 + responsiveOffsetX;
      const drawY = height - drawHeight + heroOffsetY; // 底部對齊

      heroDrawInfo.current = { x: drawX, y: drawY, width: drawWidth, height: drawHeight };

      // 创建遮罩
      const tempCanvas = document.createElement('canvas');
      const tempCtx = tempCanvas.getContext('2d');
      if (!tempCtx) return;

      tempCanvas.width = width;
      tempCanvas.height = height;
      tempCtx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
      heroMask.current = tempCtx.getImageData(0, 0, width, height);
      imageLoaded.current = true;
      console.log('Hero image loaded, mask created');
    };
    img.onerror = (e) => {
      console.error('Failed to load hero image:', e);
    };
    img.src = heroImage;
  }, [heroImage, heroOffsetX, heroOffsetY, heroScale]);

  const initializeColumns = (width: number, height: number) => {
    const numCols = Math.ceil(width / charWidth);
    const numRows = Math.ceil(height / charHeight) + 2;

    gridInfo.current = { numCols, numRows, width, height };

    columns.current = Array.from({ length: numCols }, () => ({
      chars: Array.from({ length: numRows }, () => ({
        char: getRandomChar(),
        color: getRandomColor(),
        targetColor: getRandomColor(),
        colorProgress: 1,
        disperseAngle: Math.random() * Math.PI * 2, // 隨機方向
        disperseSpeed: 50 + Math.random() * 150, // 隨機速度
        disperseThreshold: Math.random() * 0.5 // 在進度 0-0.5 之間開始打散
      })),
      scrollY: Math.random() * charHeight * numRows,
      speed: 0.9 + Math.random() * 0.2
    }));
  };

  const resizeCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = parent.getBoundingClientRect();

    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    if (context.current) {
      context.current.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    initializeColumns(rect.width, rect.height);
  };

  const isInMask = (x: number, y: number): number => {
    if (!heroMask.current) return 0;
    const { width } = gridInfo.current;
    const px = Math.floor(x);
    const py = Math.floor(y);
    if (px < 0 || px >= heroMask.current.width || py < 0 || py >= heroMask.current.height) return 0;
    const index = (py * width + px) * 4;
    return heroMask.current.data[index + 3] > 30 ? 1 : 0;
  };

  const drawFrame = () => {
    if (!context.current || columns.current.length === 0) return;
    const ctx = context.current;
    const { width, height, numRows } = gridInfo.current;

    ctx.clearRect(0, 0, width, height);

    const currentScale = scaleRef.current;
    const { x: heroX, y: heroY, width: heroW, height: heroH } = heroDrawInfo.current;

    // 縮放中心：SVG 底部中心
    const zoomCenterX = heroW > 0 ? heroX + heroW / 2 : width / 2;
    const zoomCenterY = height;

    // 計算縮放後的字符大小和位置偏移
    const scaledCharWidth = charWidth * currentScale;
    const scaledCharHeight = charHeight * currentScale;
    const scaledFontSize = fontSize * currentScale;

    ctx.font = `${scaledFontSize}px monospace`;
    ctx.textBaseline = 'top';

    const totalHeight = numRows * charHeight;
    const currentMaskStrength = maskStrengthRef.current;
    const currentHeroOpacity = heroOpacityRef.current;

    columns.current.forEach((column, colIndex) => {
      const baseX = colIndex * charWidth;

      column.chars.forEach((charObj, rowIndex) => {
        let baseY = rowIndex * charHeight - column.scrollY;
        baseY = ((baseY % totalHeight) + totalHeight) % totalHeight - charHeight;

        if (baseY > -charHeight && baseY < height) {
          // 計算這個字符是否在 SVG 輪廓內
          const inMask = isInMask(baseX + charWidth / 2, baseY + charHeight / 2);

          let charX = baseX;
          let charY = baseY;
          let alpha = 1;

          if (inMask) {
            // 輪廓內的代碼：隨著 SVG 顯形而淡出
            alpha = 1 - currentHeroOpacity;
          } else if (currentMaskStrength > 0) {
            // 輪廓外的代碼：打散效果
            const disperseProgress = Math.max(0, (currentMaskStrength - charObj.disperseThreshold) / (1 - charObj.disperseThreshold));

            if (disperseProgress > 0) {
              // 打散位移
              const distance = disperseProgress * charObj.disperseSpeed;
              charX = baseX + Math.cos(charObj.disperseAngle) * distance;
              charY = baseY + Math.sin(charObj.disperseAngle) * distance;

              // 透明度隨打散進度降低
              alpha = 1 - disperseProgress;
            }
          }

          // 應用縮放變換到繪製位置
          const drawX = zoomCenterX + (charX - zoomCenterX) * currentScale;
          const drawY = zoomCenterY + (charY - zoomCenterY) * currentScale;

          if (alpha > 0.01 && drawY > -scaledCharHeight && drawY < height + scaledCharHeight) {
            ctx.globalAlpha = alpha;
            ctx.fillStyle = charObj.color;
            ctx.fillText(charObj.char, drawX, drawY);
          }
        }
      });
    });

    ctx.globalAlpha = 1;

    // 阶段4+5：显示 SVG 图片（同樣應用縮放）
    if (heroOpacityRef.current > 0 && heroImageRef.current) {
      ctx.globalAlpha = heroOpacityRef.current;
      const scaledHeroW = heroW * currentScale;
      const scaledHeroH = heroH * currentScale;
      const scaledHeroX = zoomCenterX + (heroX - zoomCenterX) * currentScale;
      const scaledHeroY = zoomCenterY + (heroY - zoomCenterY) * currentScale;
      ctx.drawImage(heroImageRef.current, scaledHeroX, scaledHeroY, scaledHeroW, scaledHeroH);
      ctx.globalAlpha = 1;
    }
  };

  const updateScroll = () => {
    const { numRows } = gridInfo.current;
    const totalHeight = numRows * charHeight;
    const baseSpeed = (100 - scrollSpeed) / 10;

    columns.current.forEach((column) => {
      column.scrollY += column.speed * baseSpeed;
      if (column.scrollY >= totalHeight) {
        column.scrollY = column.scrollY % totalHeight;
      }
    });
  };

  const updateGlitch = () => {
    if (columns.current.length === 0) return;

    const totalChars = columns.current.reduce((sum, col) => sum + col.chars.length, 0);
    const updateCount = Math.max(1, Math.floor(totalChars * 0.02));

    for (let i = 0; i < updateCount; i++) {
      const colIndex = Math.floor(Math.random() * columns.current.length);
      const column = columns.current[colIndex];
      if (!column || column.chars.length === 0) continue;

      const charIndex = Math.floor(Math.random() * column.chars.length);
      const charObj = column.chars[charIndex];
      if (!charObj) continue;

      charObj.char = getRandomChar();
      charObj.targetColor = getRandomColor();
      // 重新隨機打散屬性
      charObj.disperseAngle = Math.random() * Math.PI * 2;
      charObj.disperseSpeed = 50 + Math.random() * 150;
      charObj.disperseThreshold = Math.random() * 0.5;

      if (!smooth) {
        charObj.color = charObj.targetColor;
        charObj.colorProgress = 1;
      } else {
        charObj.colorProgress = 0;
      }
    }
  };

  const handleSmoothTransitions = () => {
    columns.current.forEach((column) => {
      column.chars.forEach((charObj) => {
        if (charObj.colorProgress < 1) {
          charObj.colorProgress += 0.05;
          if (charObj.colorProgress > 1) charObj.colorProgress = 1;

          const startRgb = hexToRgb(charObj.color);
          const endRgb = hexToRgb(charObj.targetColor);
          if (startRgb && endRgb) {
            charObj.color = interpolateColor(startRgb, endRgb, charObj.colorProgress);
          }
        }
      });
    });
  };

  const animate = () => {
    const now = Date.now();

    // 只有图片加载完成后才开始计时
    if (heroImage && imageLoaded.current && heroMask.current) {
      if (startTime.current === null) {
        startTime.current = now;
      }
    } else if (!heroImage) {
      if (startTime.current === null) {
        startTime.current = now;
      }
    }

    const elapsed = startTime.current ? now - startTime.current : 0;

    // 阶段控制
    if (heroImage && imageLoaded.current && heroMask.current) {
      const { width } = gridInfo.current;
      const isMobile = width < 768;
      const maxZoom = isMobile ? 1.6 : 2; // 手機版縮放 1.2
      const zoomAmount = maxZoom - 1;

      const p1End = phase1Duration;
      const p2End = p1End + phase2Duration;
      const p3End = p2End + phase3Duration;
      const p4End = p3End + phase4Duration;

      if (elapsed < p1End) {
        // 阶段1：纯滚动
        if (phaseRef.current !== 1) console.log('Phase 1: scroll');
        phaseRef.current = 1;
        scaleRef.current = 1;
        maskStrengthRef.current = 0;
        heroOpacityRef.current = 0;
      } else if (elapsed < p2End) {
        // 阶段2：放大 + 滚动
        if (phaseRef.current !== 2) console.log('Phase 2: zoom');
        phaseRef.current = 2;
        const progress = easeOutCubic((elapsed - p1End) / phase2Duration);
        scaleRef.current = 1 + progress * zoomAmount;
        maskStrengthRef.current = 0;
        heroOpacityRef.current = 0;
      } else if (elapsed < p3End) {
        // 阶段3：打散到轮廓
        if (phaseRef.current !== 3) console.log('Phase 3: mask');
        phaseRef.current = 3;
        const progress = easeInOutCubic((elapsed - p2End) / phase3Duration);
        scaleRef.current = maxZoom;
        maskStrengthRef.current = progress;
        heroOpacityRef.current = 0;
      } else if (elapsed < p4End) {
        // 阶段4：轮廓内代码 -> SVG 显形
        if (phaseRef.current !== 4) console.log('Phase 4: reveal');
        phaseRef.current = 4;
        const progress = easeInOutCubic((elapsed - p3End) / phase4Duration);
        scaleRef.current = maxZoom;
        maskStrengthRef.current = 1;
        heroOpacityRef.current = progress;
      } else {
        // 阶段5：完成
        if (phaseRef.current !== 5) console.log('Phase 5: complete');
        phaseRef.current = 5;
        scaleRef.current = maxZoom;
        maskStrengthRef.current = 1;
        heroOpacityRef.current = 1;
      }
    } else if (heroImage && !imageLoaded.current) {
      phaseRef.current = 1;
      scaleRef.current = 1;
    }

    // 阶段 1-4 都继续滚动和更新
    if (phaseRef.current < 5) {
      updateScroll();

      if (now - lastGlitchTime.current >= glitchSpeed) {
        updateGlitch();
        lastGlitchTime.current = now;
      }

      if (smooth) {
        handleSmoothTransitions();
      }
    }

    drawFrame();

    animationRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    context.current = canvas.getContext('2d');
    resizeCanvas();
    loadHeroImage();
    animate();

    let resizeTimeout: ReturnType<typeof setTimeout>;
    const handleResize = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        imageLoaded.current = false;
        resizeCanvas();
        loadHeroImage();
      }, 100);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationRef.current!);
      window.removeEventListener('resize', handleResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (heroImage) {
      imageLoaded.current = false;
      loadHeroImage();
    }
  }, [heroImage, loadHeroImage]);

  return (
    <div className="relative w-full h-full bg-black overflow-hidden">
      <canvas ref={canvasRef} className="block w-full h-full" />

      {outerVignette && (
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle,_rgba(0,0,0,0)_60%,_rgba(0,0,0,1)_100%)]" />
      )}
      {centerVignette && (
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle,_rgba(0,0,0,0.8)_0%,_rgba(0,0,0,0)_60%)]" />
      )}
    </div>
  );
};

export default LetterGlitch;
