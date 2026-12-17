import React, { useEffect, useRef, useState } from 'react';
import { EUROPEAN_WHEEL_NUMBERS, NUMBERS_INFO } from '../game/rouletteRules';
import { soundEngine } from '../utils/audio';

interface RouletteWheelProps {
  isSpinning: boolean;
  winningNumber: number | null;
  onSpinEnd: () => void;
  quickMode?: boolean;
  isCenterModal?: boolean;
  onCloseCenterModal?: () => void;
  stopRequested?: boolean;
  zoomScale?: number;
}

export const RouletteWheel: React.FC<RouletteWheelProps> = ({
  isSpinning,
  winningNumber,
  onSpinEnd,
  quickMode = false,
  isCenterModal = false,
  onCloseCenterModal,
  stopRequested = false,
  zoomScale = 1.0,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const stopRequestedRef = useRef<boolean>(false);
  stopRequestedRef.current = stopRequested;

  // Wheel angle state
  const wheelAngleRef = useRef<number>(0);
  const ballAngleRef = useRef<number>(0);
  const ballRadiusRef = useRef<number>(0);
  const isAnimatingRef = useRef<boolean>(false);
  const spinStartTimeRef = useRef<number>(0);
  const totalDurationRef = useRef<number>(4500);

  // Light animation tick
  const lightTickRef = useRef<number>(0);

  // Last bounce sound trigger time
  const lastBounceTimeRef = useRef<number>(0);

  // Target angles computed at spin start
  const targetBallAngleRef = useRef<number>(0);
  const initialBallAngleRef = useRef<number>(0);
  const initialWheelAngleRef = useRef<number>(0);
  const targetWheelAngleRef = useRef<number>(0);

  const [highlightNum, setHighlightNum] = useState<number | null>(null);

  // Palette of changing LED lights around the rim
  const LED_COLORS = [
    '#facc15', // Gold
    '#ef4444', // Ruby
    '#10b981', // Emerald
    '#38bdf8', // Diamond Cyan
    '#a855f7', // Amethyst
    '#f97316', // Amber
    '#ffffff', // Diamond White
  ];

  // Draw high-resolution classic European wheel matching reference design
  const drawWheel = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    wheelAngle: number,
    ballAngle: number,
    ballRadius: number,
    showBall: boolean,
    lightTick: number
  ) => {
    const cx = width / 2;
    const cy = height / 2;
    const maxR = Math.min(cx, cy) - 8;

    ctx.clearRect(0, 0, width, height);

    ctx.save();
    ctx.translate(cx, cy);

    // 1. Outer Sculpted Mahogany / Walnut Bowl & Ball Track
    const trackInnerR = maxR * 0.725;
    ctx.beginPath();
    ctx.arc(0, 0, maxR, 0, Math.PI * 2);
    const woodGrad = ctx.createRadialGradient(0, 0, trackInnerR * 0.96, 0, 0, maxR);
    woodGrad.addColorStop(0, '#231005');
    woodGrad.addColorStop(0.18, '#4a2510');
    woodGrad.addColorStop(0.52, '#6c3b1c');
    woodGrad.addColorStop(0.84, '#46220d');
    woodGrad.addColorStop(0.96, '#2a1205');
    woodGrad.addColorStop(1, '#140802');
    ctx.fillStyle = woodGrad;
    ctx.fill();

    // Subtle specular sheen along outer wooden bowl crest
    ctx.beginPath();
    ctx.arc(0, 0, maxR * 0.935, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(1.5, maxR * 0.008);
    ctx.strokeStyle = 'rgba(255, 224, 185, 0.12)';
    ctx.stroke();

    // Outer dark bevel rim
    ctx.beginPath();
    ctx.arc(0, 0, maxR - 1, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(2, maxR * 0.012);
    ctx.strokeStyle = '#120702';
    ctx.stroke();

    // Subtle inner track groove line where ball orbits
    ctx.beginPath();
    ctx.arc(0, 0, maxR * 0.815, 0, Math.PI * 2);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.stroke();

    // 2. 8 Silver / Chrome Diamond Ball Deflectors around the wooden track
    const defR = maxR * 0.835;
    const defHalfLen = maxR * 0.036;
    const defHalfWid = maxR * 0.014;
    for (let d = 0; d < 8; d++) {
      const defAngle = (d * Math.PI) / 4 + Math.PI / 8;
      const dx = Math.cos(defAngle) * defR;
      const dy = Math.sin(defAngle) * defR;

      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(defAngle + Math.PI / 2);

      // Shadow under deflector
      ctx.beginPath();
      ctx.moveTo(-defHalfLen, 1.5);
      ctx.lineTo(0, -defHalfWid + 1.5);
      ctx.lineTo(defHalfLen, 1.5);
      ctx.lineTo(0, defHalfWid + 1.5);
      ctx.closePath();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.fill();

      // Top bright chrome facet
      ctx.beginPath();
      ctx.moveTo(-defHalfLen, 0);
      ctx.lineTo(0, -defHalfWid);
      ctx.lineTo(defHalfLen, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fillStyle = '#f1f5f9';
      ctx.fill();

      // Bottom brushed steel facet
      ctx.beginPath();
      ctx.moveTo(-defHalfLen, 0);
      ctx.lineTo(defHalfLen, 0);
      ctx.lineTo(0, defHalfWid);
      ctx.closePath();
      ctx.fillStyle = '#94a3b8';
      ctx.fill();

      ctx.restore();
    }

    // 3. Rotating Wheel Head: Outer Number Ring + Inner Pocket Wells + Wooden Cone
    ctx.save();
    ctx.rotate(wheelAngle);

    const pocketOuterR = maxR * 0.72;
    const numberRingInnerR = maxR * 0.592;
    const pocketInnerR = maxR * 0.482;
    const numPockets = EUROPEAN_WHEEL_NUMBERS.length;
    const pocketArc = (Math.PI * 2) / numPockets;

    // Draw the 37 sectors (Outer Number Cell + Inner Pocket Well)
    for (let i = 0; i < numPockets; i++) {
      const num = EUROPEAN_WHEEL_NUMBERS[i];
      const startA = i * pocketArc - pocketArc / 2;
      const endA = startA + pocketArc;
      const info = NUMBERS_INFO[num];

      // 3a. Outer Number Cell
      ctx.beginPath();
      ctx.arc(0, 0, pocketOuterR, startA, endA);
      ctx.arc(0, 0, numberRingInnerR, endA, startA, true);
      ctx.closePath();

      if (info.color === 'green') {
        const gGrad = ctx.createRadialGradient(0, 0, numberRingInnerR, 0, 0, pocketOuterR);
        gGrad.addColorStop(0, '#16a34a');
        gGrad.addColorStop(1, '#0d7a36');
        ctx.fillStyle = gGrad;
      } else if (info.color === 'red') {
        const rGrad = ctx.createRadialGradient(0, 0, numberRingInnerR, 0, 0, pocketOuterR);
        rGrad.addColorStop(0, '#e11d2a');
        rGrad.addColorStop(1, '#b91c1c');
        ctx.fillStyle = rGrad;
      } else {
        const bGrad = ctx.createRadialGradient(0, 0, numberRingInnerR, 0, 0, pocketOuterR);
        bGrad.addColorStop(0, '#1f1f23');
        bGrad.addColorStop(1, '#09090b');
        ctx.fillStyle = bGrad;
      }
      ctx.fill();

      // 3b. Inner Pocket Well
      ctx.beginPath();
      ctx.arc(0, 0, numberRingInnerR, startA, endA);
      ctx.arc(0, 0, pocketInnerR, endA, startA, true);
      ctx.closePath();

      if (info.color === 'green') {
        const gpGrad = ctx.createRadialGradient(0, 0, pocketInnerR, 0, 0, numberRingInnerR);
        gpGrad.addColorStop(0, '#14532d');
        gpGrad.addColorStop(0.65, '#15803d');
        gpGrad.addColorStop(1, '#052e16');
        ctx.fillStyle = gpGrad;
      } else if (info.color === 'red') {
        const rpGrad = ctx.createRadialGradient(0, 0, pocketInnerR, 0, 0, numberRingInnerR);
        rpGrad.addColorStop(0, '#7f1d1d');
        rpGrad.addColorStop(0.65, '#b91c1c');
        rpGrad.addColorStop(1, '#450a0a');
        ctx.fillStyle = rpGrad;
      } else {
        const bpGrad = ctx.createRadialGradient(0, 0, pocketInnerR, 0, 0, numberRingInnerR);
        bpGrad.addColorStop(0, '#18181b');
        bpGrad.addColorStop(0.65, '#27272a');
        bpGrad.addColorStop(1, '#09090b');
        ctx.fillStyle = bpGrad;
      }
      ctx.fill();

      // Highlight winning number cell & pocket when stopped
      if (highlightNum === num && !isAnimatingRef.current) {
        ctx.save();
        const pulse = 0.28 + Math.sin(lightTick * 4) * 0.16;
        ctx.beginPath();
        ctx.arc(0, 0, pocketOuterR, startA, endA);
        ctx.arc(0, 0, pocketInnerR, endA, startA, true);
        ctx.closePath();
        ctx.fillStyle = `rgba(250, 204, 21, ${pulse})`;
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = Math.max(2, maxR * 0.012);
        ctx.stroke();
        ctx.restore();
      }

      // Gold radial fret divider across both number ring & pocket ring
      ctx.beginPath();
      ctx.moveTo(Math.cos(startA) * pocketInnerR, Math.sin(startA) * pocketInnerR);
      ctx.lineTo(Math.cos(startA) * pocketOuterR, Math.sin(startA) * pocketOuterR);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = Math.max(1.2, maxR * 0.0065);
      ctx.stroke();

      // 4. Crystal-Clear Crisp White Number in Outer Ring
      ctx.save();
      const midA = i * pocketArc;
      ctx.rotate(midA);
      const textR = (pocketOuterR + numberRingInnerR) / 2;
      ctx.translate(textR, 0);
      ctx.rotate(Math.PI / 2);

      const fontSize = Math.round(maxR * 0.072);
      ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", "Heebo", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Subtle dark outline for maximum legibility
      ctx.lineWidth = Math.max(1.5, fontSize * 0.13);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
      ctx.strokeText(num.toString(), 0, 0);

      ctx.fillStyle = '#ffffff';
      ctx.fillText(num.toString(), 0, 0);
      ctx.restore();
    }

    // Concentric Gold Bezel Rings (outer edge, between numbers & pockets, inner pocket edge)
    const goldRingRadii = [pocketOuterR, numberRingInnerR, pocketInnerR];
    goldRingRadii.forEach((r) => {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.lineWidth = Math.max(1.8, maxR * 0.009);
      ctx.strokeStyle = '#facc15';
      ctx.stroke();
    });

    // 5. Inner Polished Mahogany Wooden Cone
    const coneR = pocketInnerR - 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, coneR, 0, Math.PI * 2);
    const coneGrad = ctx.createRadialGradient(-coneR * 0.15, -coneR * 0.15, coneR * 0.08, 0, 0, coneR);
    coneGrad.addColorStop(0, '#854d27');
    coneGrad.addColorStop(0.45, '#6a3819');
    coneGrad.addColorStop(0.82, '#43200c');
    coneGrad.addColorStop(1, '#261105');
    ctx.fillStyle = coneGrad;
    ctx.fill();

    // Subtle radial wood seam lines + inner lathe ring (matching reference cone)
    ctx.save();
    ctx.strokeStyle = 'rgba(24, 10, 3, 0.35)';
    ctx.lineWidth = 1;
    for (let s = 0; s < 8; s++) {
      const sa = (s * Math.PI) / 4 + 0.35;
      ctx.beginPath();
      ctx.moveTo(Math.cos(sa) * (coneR * 0.25), Math.sin(sa) * (coneR * 0.25));
      ctx.lineTo(Math.cos(sa) * (coneR * 0.94), Math.sin(sa) * (coneR * 0.94));
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, coneR * 0.56, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.2)';
    ctx.stroke();
    ctx.restore();

    // 6. Classic Brushed-Silver 4-Arm Center Turret / Spindle
    const armLen = coneR * 0.52;
    const armWidth = Math.max(4, maxR * 0.032);
    const knobR = Math.max(4.5, maxR * 0.031);

    for (let a = 0; a < 4; a++) {
      const ang = (a * Math.PI) / 2;
      ctx.save();
      ctx.rotate(ang);

      // Arm shadow
      ctx.beginPath();
      ctx.roundRect(0, -armWidth / 2 + 2, armLen, armWidth, armWidth / 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.fill();

      // Metallic silver arm
      const armGrad = ctx.createLinearGradient(0, -armWidth / 2, 0, armWidth / 2);
      armGrad.addColorStop(0, '#f8fafc');
      armGrad.addColorStop(0.45, '#cbd5e1');
      armGrad.addColorStop(1, '#64748b');
      ctx.beginPath();
      ctx.roundRect(0, -armWidth / 2, armLen, armWidth, armWidth / 2);
      ctx.fillStyle = armGrad;
      ctx.fill();

      // Knob shadow
      ctx.beginPath();
      ctx.arc(armLen + 1.5, 2, knobR, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.fill();

      // Silver finial ball knob at end of arm
      const knobGrad = ctx.createRadialGradient(
        armLen - knobR * 0.3,
        -knobR * 0.3,
        knobR * 0.1,
        armLen,
        0,
        knobR
      );
      knobGrad.addColorStop(0, '#ffffff');
      knobGrad.addColorStop(0.45, '#e2e8f0');
      knobGrad.addColorStop(1, '#64748b');
      ctx.beginPath();
      ctx.arc(armLen, 0, knobR, 0, Math.PI * 2);
      ctx.fillStyle = knobGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.restore();
    }

    // Central Silver Hub & Inner Cap
    const hubR = Math.max(12, maxR * 0.115);
    ctx.beginPath();
    ctx.arc(1.5, 2, hubR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fill();

    const hubGrad = ctx.createRadialGradient(-hubR * 0.3, -hubR * 0.3, hubR * 0.1, 0, 0, hubR);
    hubGrad.addColorStop(0, '#ffffff');
    hubGrad.addColorStop(0.5, '#cbd5e1');
    hubGrad.addColorStop(1, '#64748b');
    ctx.beginPath();
    ctx.arc(0, 0, hubR, 0, Math.PI * 2);
    ctx.fillStyle = hubGrad;
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const capR = hubR * 0.48;
    const capGrad = ctx.createRadialGradient(-capR * 0.25, -capR * 0.25, 1, 0, 0, capR);
    capGrad.addColorStop(0, '#f8fafc');
    capGrad.addColorStop(1, '#cbd5e1');
    ctx.beginPath();
    ctx.arc(0, 0, capR, 0, Math.PI * 2);
    ctx.fillStyle = capGrad;
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore(); // restore wheel rotation

    // 7. Ivory Ball (if active or settled in inner pocket well)
    if (showBall && ballRadius > 0) {
      const bx = Math.cos(ballAngle) * ballRadius;
      const by = Math.sin(ballAngle) * ballRadius;
      const ballR = Math.max(6, maxR * 0.032);

      // Ball shadow
      ctx.beginPath();
      ctx.arc(bx + 2.5, by + 2.5, ballR, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fill();

      // Ivory Ball sphere with 3D highlight
      ctx.beginPath();
      ctx.arc(bx, by, ballR, 0, Math.PI * 2);
      const ballGrad = ctx.createRadialGradient(
        bx - ballR * 0.3,
        by - ballR * 0.3,
        ballR * 0.1,
        bx,
        by,
        ballR
      );
      ballGrad.addColorStop(0, '#ffffff');
      ballGrad.addColorStop(0.35, '#fafaf9');
      ballGrad.addColorStop(0.75, '#d6d3d1');
      ballGrad.addColorStop(1, '#78716c');
      ctx.fillStyle = ballGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    ctx.restore();
  };

  // Re-draw canvas on resize or mount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const maxR = Math.min(width, height) / 2 - 8;
    const pocketR = maxR * 0.537;

    drawWheel(
      ctx,
      width,
      height,
      wheelAngleRef.current,
      ballAngleRef.current,
      pocketR,
      winningNumber !== null,
      lightTickRef.current
    );
  }, [isCenterModal]);

  // Ambient lighting loop while idle
  useEffect(() => {
    let animId: number;
    const tick = () => {
      lightTickRef.current += 0.03;
      if (!isAnimatingRef.current && canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
          const w = canvasRef.current.width;
          const h = canvasRef.current.height;
          const maxR = Math.min(w, h) / 2 - 8;
          const pocketR = maxR * 0.537;
          drawWheel(
            ctx,
            w,
            h,
            wheelAngleRef.current,
            ballAngleRef.current,
            pocketR,
            winningNumber !== null,
            lightTickRef.current
          );
        }
      }
      animId = requestAnimationFrame(tick);
    };
    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [winningNumber]);

  // Trigger spin animation when isSpinning flips to true
  useEffect(() => {
    if (!isSpinning || winningNumber === null) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setHighlightNum(null);
    isAnimatingRef.current = true;
    spinStartTimeRef.current = performance.now();

    const duration = quickMode ? 1500 : 4200;
    totalDurationRef.current = duration;

    const pocketArc = (Math.PI * 2) / 37;
    const targetIdx = EUROPEAN_WHEEL_NUMBERS.indexOf(winningNumber);

    initialWheelAngleRef.current = wheelAngleRef.current % (Math.PI * 2);
    initialBallAngleRef.current = ballAngleRef.current % (Math.PI * 2);

    const wheelRotations = quickMode ? 1.5 : 3.5;
    targetWheelAngleRef.current =
      initialWheelAngleRef.current + wheelRotations * Math.PI * 2;

    const ballRotations = quickMode ? 4 : 8.5;
    const finalWheelAngle = targetWheelAngleRef.current;
    const targetCanvasAngle = finalWheelAngle + targetIdx * pocketArc;

    const baseTargetBallAngle =
      initialBallAngleRef.current - ballRotations * Math.PI * 2;
    const remainder =
      ((baseTargetBallAngle % (Math.PI * 2)) -
        (targetCanvasAngle % (Math.PI * 2)) +
        Math.PI * 4) %
      (Math.PI * 2);
    targetBallAngleRef.current = baseTargetBallAngle - remainder;

    const maxR = Math.min(canvas.width, canvas.height) / 2 - 8;
    const outerTrackR = maxR * 0.805;
    const pocketR = maxR * 0.537;

    soundEngine.startBallRoll();

    const animate = (currentTime: number) => {
      lightTickRef.current += 0.08;

      // Manual stop request handler: smoothly accelerate deceleration to land in ~300ms
      if (stopRequestedRef.current) {
        const curElapsed = currentTime - spinStartTimeRef.current;
        const curProg = curElapsed / duration;
        if (curProg < 0.94) {
          spinStartTimeRef.current -= 120;
        }
      }

      const elapsed = currentTime - spinStartTimeRef.current;
      const progress = Math.min(elapsed / duration, 1);

      // Wheel decelerates smoothly
      const wheelProgress = 1 - Math.pow(1 - progress, 2.5);
      const currentWheelAngle =
        initialWheelAngleRef.current +
        (targetWheelAngleRef.current - initialWheelAngleRef.current) * wheelProgress;
      wheelAngleRef.current = currentWheelAngle;

      // Ball decelerates
      const ballProgress = 1 - Math.pow(1 - progress, 3.2);
      const currentBallAngle =
        initialBallAngleRef.current +
        (targetBallAngleRef.current - initialBallAngleRef.current) * ballProgress;
      ballAngleRef.current = currentBallAngle;

      // Ball radial descent: outer track -> deflectors -> pocket drop
      let currentBallR = outerTrackR;
      if (progress > 0.58) {
        const dropProgress = Math.min((progress - 0.58) / 0.3, 1);
        const smoothDrop = Math.sin((dropProgress * Math.PI) / 2);
        currentBallR = outerTrackR - (outerTrackR - pocketR) * smoothDrop;

        if (progress > 0.82 && progress < 0.98) {
          const bouncePhase = (progress - 0.82) / 0.16;
          const bounceDecay = 1 - bouncePhase;
          const bounceOffset = Math.sin(bouncePhase * Math.PI * 6) * 5 * bounceDecay;
          currentBallR += bounceOffset;

          if (currentTime - lastBounceTimeRef.current > 70) {
            soundEngine.playBallFretBounce(bounceDecay);
            lastBounceTimeRef.current = currentTime;
          }
        }
      }
      ballRadiusRef.current = currentBallR;

      drawWheel(
        ctx,
        canvas.width,
        canvas.height,
        currentWheelAngle,
        currentBallAngle,
        currentBallR,
        true,
        lightTickRef.current
      );

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        isAnimatingRef.current = false;
        soundEngine.stopAllSpinSounds();
        soundEngine.playBallPocketDrop();
        setHighlightNum(winningNumber);

        drawWheel(
          ctx,
          canvas.width,
          canvas.height,
          targetWheelAngleRef.current,
          targetBallAngleRef.current,
          pocketR,
          true,
          lightTickRef.current
        );

        onSpinEnd();
      }
    };

    animFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
      soundEngine.stopBallRoll();
    };
  }, [isSpinning, winningNumber, quickMode]);

  const winInfo = winningNumber !== null ? NUMBERS_INFO[winningNumber] : null;
  const canvasPixelSize = isCenterModal ? 860 : 660;

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      {/* Visual Canvas Wheel (1.5x Radius: 360px docked, scaled in modal) */}
      <div
        style={{
          transform: `scale(${zoomScale})`,
          transformOrigin: 'center center',
          transition: 'transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className={`relative flex items-center justify-center rounded-full transition-all duration-500 ${
          isCenterModal
            ? 'p-2 shadow-[0_0_80px_rgba(234,179,8,0.35),0_25px_60px_rgba(0,0,0,0.95)] border-2 border-amber-500/60 bg-radial from-slate-900 via-slate-950 to-black'
            : 'p-1 shadow-[0_15px_40px_rgba(0,0,0,0.85),0_0_50px_rgba(212,175,55,0.12)] border border-amber-900/50 bg-radial from-slate-900 to-black'
        }`}
      >
        <canvas
          ref={canvasRef}
          width={canvasPixelSize}
          height={canvasPixelSize}
          className="max-w-full h-auto rounded-full cursor-default"
          style={{
            width: isCenterModal ? 'min(600px, 84vw, 60vh)' : 360,
            height: isCenterModal ? 'min(600px, 84vw, 60vh)' : 360,
          }}
          data-testid="roulette-wheel-canvas"
        />

        {/* Compact Center Hub Indicator (preserves visibility of the 4 silver turret arms) */}
        {winInfo && !isSpinning && (
          <div
            className={`absolute z-10 flex flex-col items-center justify-center rounded-full border-2 shadow-2xl transition-all duration-300 transform scale-100 ${
              isCenterModal ? 'w-16 h-16 border-2' : 'w-12 h-12'
            } ${
              winInfo.color === 'red'
                ? 'bg-red-700/95 border-red-300 text-white shadow-red-500/50'
                : winInfo.color === 'black'
                ? 'bg-zinc-900/95 border-zinc-400 text-white shadow-zinc-500/50'
                : 'bg-emerald-700/95 border-emerald-300 text-white shadow-emerald-500/50'
            }`}
          >
            <span
              className={`font-black font-mono leading-none tracking-tight ${
                isCenterModal ? 'text-2xl' : 'text-lg'
              }`}
            >
              {winInfo.number}
            </span>
            <span
              className={`font-semibold tracking-wider uppercase opacity-90 ${
                isCenterModal ? 'text-[9px] mt-0.5' : 'text-[8px]'
              }`}
            >
              {winInfo.color}
            </span>
          </div>
        )}
      </div>

      {/* Docked Status Footer (only shown in docked view) */}
      {!isCenterModal && (
        <div className="mt-3 flex items-center justify-center gap-2 text-xs">
          {isSpinning ? (
            <div className="flex items-center gap-2 text-amber-300 font-medium tracking-wide animate-pulse">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              <span>הרולטה מסתובבת...</span>
            </div>
          ) : winInfo ? (
            <div className="flex items-center gap-1.5 text-slate-300 text-[11px]">
              <span className="text-slate-400">תוצאה:</span>
              <span
                className={`px-1.5 py-0.5 rounded font-bold font-mono text-white ${
                  winInfo.color === 'red'
                    ? 'bg-red-600'
                    : winInfo.color === 'black'
                    ? 'bg-zinc-800 border border-zinc-600'
                    : 'bg-emerald-600'
                }`}
              >
                {winInfo.number}
              </span>
              <span>{winInfo.color === 'red' ? 'אדום' : winInfo.color === 'black' ? 'שחור' : 'אפס'}</span>
              {winInfo.number !== 0 && (
                <span>· {winInfo.isEven ? 'זוגי' : 'אי-זוגי'}</span>
              )}
            </div>
          ) : (
            <span className="text-slate-400 font-medium">סובב את הגלגל או בחר ז'יטונים</span>
          )}
        </div>
      )}
    </div>
  );
};
