import { Bot } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/*
 * TripoAgentAvatar
 * ----------------
 * Interactive 3D finance agent avatar powered by `/tripo-robot.glb`.
 * Plays the Idle bobbing animation and triggers the Wave clip on load,
 * hover, or whenever `waveTrigger` increments.
 */
function TripoAgentAvatar({
  size = 84,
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
    let scene;
    let camera;
    let pmrem;
    let envTarget;
    let mixer;
    let animId = 0;
    let disposed = false;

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
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);

    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";

    scene = new THREE.Scene();
    pmrem = new THREE.PMREMGenerator(renderer);
    envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;

    camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);
    camera.position.set(0, 0.44, 2.22);
    camera.lookAt(0, 0.36, 0);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(2, 3, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x5eead4, 0.65);
    rimLight.position.set(-2.5, 1.5, -2);
    scene.add(rimLight);

    const loader = new GLTFLoader();
    let robotRoot = null;

    loader.load(
      "/tripo-robot.glb",
      (gltf) => {
        if (disposed) return;

        robotRoot = gltf.scene;
        robotRoot.position.set(0, 0.02, 0);
        scene.add(robotRoot);

        mixer = new THREE.AnimationMixer(robotRoot);
        const idleClip =
          THREE.AnimationClip.findByName(gltf.animations, "Idle") ||
          gltf.animations[0];
        const waveClip = THREE.AnimationClip.findByName(
          gltf.animations,
          "Wave"
        );

        let waveAction = null;
        if (idleClip && !shouldReduceMotion) {
          mixer.clipAction(idleClip).play();
        }
        if (waveClip && !shouldReduceMotion) {
          waveAction = mixer.clipAction(waveClip);
          waveAction.setLoop(THREE.LoopOnce, 1);
          waveAction.clampWhenFinished = false;
          waveAction.reset().play();
        }

        waveFnRef.current = () => {
          if (waveAction && !shouldReduceMotion) {
            waveAction.reset().play();
          }
        };

        if (shouldReduceMotion) {
          mixer.update(0);
          renderer.render(scene, camera);
          return;
        }

        const clock = new THREE.Clock();
        const renderLoop = () => {
          if (disposed) return;
          const delta = Math.min(clock.getDelta(), 0.05);
          mixer?.update(delta);

          if (robotRoot && interactive) {
            const targetRotY = pointerTiltRef.current.x * 0.28;
            const targetRotX = pointerTiltRef.current.y * 0.14;
            robotRoot.rotation.y += (targetRotY - robotRoot.rotation.y) * 0.1;
            robotRoot.rotation.x += (targetRotX - robotRoot.rotation.x) * 0.1;
          }

          renderer.render(scene, camera);
          animId = window.requestAnimationFrame(renderLoop);
        };
        renderLoop();
      },
      undefined,
      () => {
        if (!disposed) {
          setFallback(true);
        }
      }
    );

    return () => {
      disposed = true;
      waveFnRef.current = null;
      if (animId) window.cancelAnimationFrame(animId);
      mixer?.stopAllAction();
      envTarget?.dispose();
      pmrem?.dispose();
      if (robotRoot) {
        robotRoot.traverse((obj) => {
          if (obj.isMesh) {
            obj.geometry?.dispose?.();
            if (Array.isArray(obj.material)) {
              obj.material.forEach((m) => m.dispose?.());
            } else {
              obj.material?.dispose?.();
            }
          }
        });
      }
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
