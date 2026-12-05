import { Bot } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/*
 * TripoAgentAvatar
 * ----------------
 * Sleek, lightweight procedural 3D FinSight Finance Agent.
 * Zero network fetch, zero PMREM cubemap stall, instant studio lighting,
 * natural eye-blink, cursor-tracking head tilt, and smooth wave greeting.
 */
function TripoAgentAvatar({
  size = 96,
  waveTrigger = 0,
  interactive = true,
  className = "",
}) {
  const containerRef = useRef(null);
  const waveFnRef = useRef(null);
  const pointerTiltRef = useRef({ x: 0, y: 0 });
  const shouldReduceMotion = useReducedMotion();
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      setFallback(true);
      return undefined;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(size, size);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setClearColor(0x000000, 0);

    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    camera.position.set(0, 0.36, 2.35);
    camera.lookAt(0, 0.28, 0);

    // Fast 3-point studio lighting (no PMREM stall)
    const hemi = new THREE.HemisphereLight(0xf0fdfa, 0x0f172a, 1.35);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.85);
    keyLight.position.set(2.2, 3.2, 3.5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x99f6e4, 0.75);
    fillLight.position.set(-2.6, 1.2, 1.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rimLight.position.set(0, 2.0, -3.0);
    scene.add(rimLight);

    // Materials — satin ceramic shell, brushed slate-metal, dark glass visor, cyan-teal glow
    const shellMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.22,
      metalness: 0.08,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.32,
      metalness: 0.35,
    });
    const tealMat = new THREE.MeshStandardMaterial({
      color: 0x0d9488,
      roughness: 0.28,
      metalness: 0.18,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x091318,
      roughness: 0.08,
      metalness: 0.55,
    });
    const glowMat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });

    const disposables = [];
    const track = (geo) => {
      disposables.push(geo);
      return geo;
    };

    const robot = new THREE.Group();
    const floatGroup = new THREE.Group();
    robot.add(floatGroup);
    scene.add(robot);

    // Sleek tapered torso
    const torsoGeo = track(new THREE.CylinderGeometry(0.24, 0.17, 0.42, 32));
    const torso = new THREE.Mesh(torsoGeo, shellMat);
    torso.position.set(0, 0.08, 0);
    floatGroup.add(torso);

    // Rounded shoulder collar
    const collarGeo = track(new THREE.TorusGeometry(0.18, 0.035, 16, 32));
    const collar = new THREE.Mesh(collarGeo, trimMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.27, 0);
    floatGroup.add(collar);

    // Chest core badge
    const chestRingGeo = track(new THREE.TorusGeometry(0.068, 0.014, 14, 28));
    const chestRing = new THREE.Mesh(chestRingGeo, tealMat);
    chestRing.position.set(0, 0.11, 0.215);
    floatGroup.add(chestRing);

    const chestCoreGeo = track(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 24));
    const chestCore = new THREE.Mesh(chestCoreGeo, glowMat);
    chestCore.rotation.x = Math.PI / 2;
    chestCore.position.set(0, 0.11, 0.212);
    floatGroup.add(chestCore);

    // Sleek lower thruster/base
    const baseGeo = track(new THREE.CylinderGeometry(0.15, 0.1, 0.1, 28));
    const base = new THREE.Mesh(baseGeo, trimMat);
    base.position.set(0, -0.17, 0);
    floatGroup.add(base);

    const thrusterGeo = track(new THREE.CylinderGeometry(0.08, 0.05, 0.03, 24));
    const thruster = new THREE.Mesh(thrusterGeo, glowMat);
    thruster.position.set(0, -0.225, 0);
    floatGroup.add(thruster);

    // Head group (tracks cursor subtly)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.54, 0);
    floatGroup.add(headGroup);

    const headGeo = track(new RoundedBoxGeometry(0.58, 0.42, 0.42, 6, 0.14));
    const head = new THREE.Mesh(headGeo, shellMat);
    headGroup.add(head);

    // Dark glass visor
    const visorGeo = track(new RoundedBoxGeometry(0.46, 0.26, 0.08, 5, 0.08));
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(0, 0.0, 0.185);
    headGroup.add(visor);

    // Expressive glowing eyes
    const eyeGeo = track(new THREE.CapsuleGeometry(0.032, 0.05, 8, 16));
    const eyeL = new THREE.Mesh(eyeGeo, glowMat);
    eyeL.position.set(-0.105, 0.015, 0.225);
    headGroup.add(eyeL);

    const eyeR = new THREE.Mesh(eyeGeo, glowMat);
    eyeR.position.set(0.105, 0.015, 0.225);
    headGroup.add(eyeR);

    // Subtle smile arc
    const smileGeo = track(new THREE.TorusGeometry(0.04, 0.008, 8, 20, Math.PI));
    const smile = new THREE.Mesh(smileGeo, glowMat);
    smile.rotation.z = Math.PI;
    smile.position.set(0, -0.055, 0.225);
    headGroup.add(smile);

    // Sleek ear pods + subtle antenna
    const earGeo = track(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 24));
    const earL = new THREE.Mesh(earGeo, tealMat);
    earL.rotation.z = Math.PI / 2;
    earL.position.set(-0.305, 0, 0);
    headGroup.add(earL);

    const earR = new THREE.Mesh(earGeo, tealMat);
    earR.rotation.z = Math.PI / 2;
    earR.position.set(0.305, 0, 0);
    headGroup.add(earR);

    const stemGeo = track(new THREE.CylinderGeometry(0.01, 0.01, 0.09, 12));
    const stem = new THREE.Mesh(stemGeo, trimMat);
    stem.position.set(0, 0.255, 0);
    headGroup.add(stem);

    const tipGeo = track(new THREE.SphereGeometry(0.026, 16, 16));
    const tip = new THREE.Mesh(tipGeo, glowMat);
    tip.position.set(0, 0.305, 0);
    headGroup.add(tip);

    // Articulated Left Arm
    const shoulderGeo = track(new THREE.SphereGeometry(0.052, 16, 16));
    const armGeo = track(new THREE.CapsuleGeometry(0.042, 0.16, 8, 16));
    const handGeo = track(new THREE.SphereGeometry(0.048, 16, 16));

    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.27, 0.21, 0);
    floatGroup.add(leftArmPivot);

    const leftShoulder = new THREE.Mesh(shoulderGeo, tealMat);
    leftArmPivot.add(leftShoulder);

    const leftArm = new THREE.Mesh(armGeo, shellMat);
    leftArm.position.set(-0.03, -0.12, 0.02);
    leftArm.rotation.z = -0.14;
    leftArmPivot.add(leftArm);

    const leftHand = new THREE.Mesh(handGeo, trimMat);
    leftHand.position.set(-0.05, -0.24, 0.03);
    leftArmPivot.add(leftHand);

    // Articulated Right Arm (Waves!)
    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.27, 0.21, 0);
    floatGroup.add(rightArmPivot);

    const rightShoulder = new THREE.Mesh(shoulderGeo, tealMat);
    rightArmPivot.add(rightShoulder);

    const rightArm = new THREE.Mesh(armGeo, shellMat);
    rightArm.position.set(0.03, -0.12, 0.02);
    rightArm.rotation.z = 0.14;
    rightArmPivot.add(rightArm);

    const rightHand = new THREE.Mesh(handGeo, tealMat);
    rightHand.position.set(0.05, -0.24, 0.03);
    rightArmPivot.add(rightHand);

    // Animation state
    let waveElapsed = 0; // Start with an initial greeting wave!
    let isWaving = !shouldReduceMotion;
    const WAVE_DURATION = 1.9;

    waveFnRef.current = () => {
      if (!shouldReduceMotion) {
        waveElapsed = 0;
        isWaving = true;
      }
    };

    if (shouldReduceMotion) {
      renderer.render(scene, camera);
      return () => {
        disposables.forEach((d) => d.dispose());
        [shellMat, trimMat, tealMat, visorMat, glowMat].forEach((m) =>
          m.dispose()
        );
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      };
    }

    let animId = 0;
    let disposed = false;
    let elapsed = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      elapsed += dt;

      // Gentle hover bob
      floatGroup.position.y = Math.sin(elapsed * 2.2) * 0.035;

      // Subtle breathing on left arm
      leftArmPivot.rotation.z = Math.sin(elapsed * 2.2 + 0.5) * 0.04;

      // Natural eye blink every ~3.8s
      const blinkCycle = elapsed % 3.8;
      const eyeScaleY =
        blinkCycle > 3.62 && blinkCycle < 3.76
          ? Math.max(0.12, Math.abs(Math.cos(((blinkCycle - 3.62) / 0.14) * Math.PI)))
          : 1;
      eyeL.scale.y = eyeScaleY;
      eyeR.scale.y = eyeScaleY;

      // Waving arm animation
      if (isWaving) {
        waveElapsed += dt;
        const p = Math.min(waveElapsed / WAVE_DURATION, 1);
        const envelope = Math.sin(p * Math.PI);
        const flap = Math.sin(p * Math.PI * 4.5) * 0.25;
        rightArmPivot.rotation.z = envelope * (2.15 + flap);
        rightArmPivot.rotation.x = -envelope * 0.25;
        if (p >= 1) {
          isWaving = false;
          rightArmPivot.rotation.z = 0;
          rightArmPivot.rotation.x = 0;
        }
      } else {
        rightArmPivot.rotation.z = Math.sin(elapsed * 2.2 - 0.5) * 0.04;
      }

      // Smooth cursor-tracking head tilt
      if (interactive) {
        const targetY = pointerTiltRef.current.x * 0.32;
        const targetX = pointerTiltRef.current.y * 0.18;
        headGroup.rotation.y += (targetY - headGroup.rotation.y) * 0.1;
        headGroup.rotation.x += (targetX - headGroup.rotation.x) * 0.1;
      }

      renderer.render(scene, camera);
      animId = window.requestAnimationFrame(animate);
    };

    animate();

    return () => {
      disposed = true;
      waveFnRef.current = null;
      if (animId) window.cancelAnimationFrame(animId);
      disposables.forEach((d) => d.dispose());
      [shellMat, trimMat, tealMat, visorMat, glowMat].forEach((m) =>
        m.dispose()
      );
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [size, interactive, shouldReduceMotion]);

  useEffect(() => {
    if (waveTrigger > 0) {
      waveFnRef.current?.();
    }
  }, [waveTrigger]);

  const handlePointerMove = (event) => {
    if (!interactive || shouldReduceMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    pointerTiltRef.current = { x, y };
  };

  const handlePointerLeave = () => {
    pointerTiltRef.current = { x: 0, y: 0 };
  };

  if (fallback) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`flex items-center justify-center rounded-full bg-[image:var(--gradient-primary)] text-white shadow-[var(--shadow-lg)] ${className}`}
      >
        <Bot size={Math.round(size * 0.44)} strokeWidth={2} />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => waveFnRef.current?.()}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ width: size, height: size }}
      className={`select-none ${className}`}
      aria-hidden="true"
    />
  );
}

export default TripoAgentAvatar;
