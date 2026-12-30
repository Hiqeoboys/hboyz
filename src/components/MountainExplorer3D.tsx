'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Line, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import gsap from 'gsap';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import {
  RINJANI_DEM_META,
  RINJANI_GRID_128,
  RINJANI_PIN_ANCHORS,
} from '@/data/rinjani-terrain';
import { MOUNTAIN_FEATURE_PINS, type MountainFeaturePin } from '@/data/hiqeo-content';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { PRISM } from '@/config/palette';
import { cn } from '@/lib/utils';

interface HeightField {
  size: number;
  data: Float32Array;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function createInitialHeightField(): HeightField {
  const size = RINJANI_DEM_META.gridSize;
  const data = new Float32Array(size * size);
  for (let i = 0; i < data.length; i++) {
    data[i] = (RINJANI_GRID_128[i] ?? 0) / 1000.0;
  }
  return { size, data };
}

function sampleRawNorm(field: HeightField, x: number, z: number): number {
  const half = RINJANI_DEM_META.planeSize * 0.5;
  const u = clamp((x + half) / RINJANI_DEM_META.planeSize, 0, 1);
  const v = clamp((z + half) / RINJANI_DEM_META.planeSize, 0, 1);

  const fx = u * (field.size - 1);
  const fz = v * (field.size - 1);
  const x0 = Math.floor(fx);
  const z0 = Math.floor(fz);
  const x1 = Math.min(field.size - 1, x0 + 1);
  const z1 = Math.min(field.size - 1, z0 + 1);
  const tx = fx - x0;
  const tz = fz - z0;

  const h00 = field.data[z0 * field.size + x0];
  const h10 = field.data[z0 * field.size + x1];
  const h01 = field.data[z1 * field.size + x0];
  const h11 = field.data[z1 * field.size + x1];

  const top = h00 + (h10 - h00) * tx;
  const bottom = h01 + (h11 - h01) * tx;
  return top + (bottom - top) * tz;
}

function computeEdgeMask(x: number, z: number): number {
  const r = Math.hypot(x, z);
  return smoothstep(6.75, 4.45, r);
}

function sampleWorldElevation(field: HeightField, x: number, z: number): {
  y: number;
  normElev: number;
  edgeMask: number;
} {
  const raw = sampleRawNorm(field, x, z);
  const edgeMask = computeEdgeMask(x, z);
  const normElev = raw * edgeMask;
  const y = normElev * RINJANI_DEM_META.heightScale;
  return { y, normElev, edgeMask };
}

const VERTEX_SHADER = `
  attribute float aElevation;
  varying float vElevation;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    vElevation = aElevation;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const FRAGMENT_SHADER = `
  uniform vec3 uActivePinPos;
  uniform float uActivePinElev;
  uniform vec2 uTerrainCenterXZ;

  varying float vElevation;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  void main() {
    vec3 norm = normalize(vWorldNormal);

    // Directional sculptural obsidian hillshade
    vec3 keyLight = normalize(vec3(0.55, 0.72, -0.42));
    vec3 rimLight = normalize(vec3(-0.68, 0.38, 0.58));

    float keyDiff = max(dot(norm, keyLight), 0.0);
    float rimDiff = max(dot(norm, rimLight), 0.0);

    vec3 valleyObsidian = vec3(0.031, 0.043, 0.071);   // background
    vec3 ridgeSlate     = vec3(0.145, 0.176, 0.247);   // secondary
    vec3 canvasBg       = vec3(0.031, 0.043, 0.071);   // background

    float shadeMix = clamp(keyDiff * 0.85 + rimDiff * 0.25 + vElevation * 0.22, 0.0, 1.0);
    vec3 terrainBase = mix(valleyObsidian, ridgeSlate, shadeMix);

    // Anti-aliased topographic contours via fwidth
    float minorFreq = 28.0;
    float minorVal = vElevation * minorFreq;
    float minorFw = max(fwidth(minorVal), 0.0005);
    float minorDist = abs(fract(minorVal - 0.5) - 0.5) / minorFw;
    float minorLine = 1.0 - smoothstep(0.0, 1.35, minorDist);

    float majorVal = minorVal / 5.0;
    float majorFw = max(fwidth(majorVal), 0.0005);
    float majorDist = abs(fract(majorVal - 0.5) - 0.5) / majorFw;
    float majorLine = 1.0 - smoothstep(0.0, 1.55, majorDist);

    vec3 contourTone = vec3(0.608, 0.651, 0.722); // textSecondary
    vec3 accentTone  = vec3(0.957, 0.945, 0.918); // primary

    // Localized primary lidar glint near the active pin and its elevation band
    float distToPinXZ = length(vWorldPos.xz - uActivePinPos.xz);
    float pinProx = exp(-distToPinXZ * distToPinXZ * 0.35);
    float elevProx = exp(-pow((vElevation - uActivePinElev) * 10.0, 2.0));
    float accentWeight = clamp(pinProx * 0.85 + elevProx * 0.32 * exp(-distToPinXZ * 0.28), 0.0, 1.0);

    float contourAlpha = max(minorLine * 0.20, majorLine * 0.52);
    contourAlpha *= smoothstep(0.03, 0.12, vElevation);

    contourAlpha *= 1.0 + 0.6 * accentWeight;
    vec3 lineColor = mix(contourTone, accentTone, accentWeight);
    vec3 litTerrain = mix(terrainBase, lineColor, clamp(contourAlpha, 0.0, 0.88));

    // Radial edge fade cleanly into #080B12
    float radialDist = length(vWorldPos.xz - uTerrainCenterXZ);
    float edgeFade = smoothstep(6.75, 4.45, radialDist);

    vec3 finalRgb = mix(canvasBg, litTerrain, edgeFade);
    gl_FragColor = vec4(finalRgb, edgeFade);
  }
`;

interface PinWorldInfo {
  feature: MountainFeaturePin;
  localX: number;
  localY: number;
  localZ: number;
  normElev: number;
}

interface TerrainSceneProps {
  field: HeightField;
  activeIndex: number;
  pinDomRefs: React.MutableRefObject<Array<HTMLDivElement | null>>;
  isDesktop: boolean;
  reducedMotion: boolean;
}

function TerrainScene({
  field,
  activeIndex,
  pinDomRefs,
  isDesktop,
  reducedMotion,
}: TerrainSceneProps) {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [userInteracting, setUserInteracting] = useState(false);

  const projVec = useMemo(() => new THREE.Vector3(), []);
  const camWorldVec = useMemo(() => new THREE.Vector3(), []);
  const camDirVec = useMemo(() => new THREE.Vector3(), []);
  const toPinVec = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    if (isDesktop && size.width >= 1024) {
      camera.setViewOffset(
        size.width,
        size.height,
        Math.round(size.width * 0.14),
        -Math.round(size.height * 0.04),
        size.width,
        size.height
      );
    } else {
      camera.clearViewOffset();
    }
    camera.updateProjectionMatrix();
    return () => {
      camera.clearViewOffset();
      camera.updateProjectionMatrix();
    };
  }, [camera, size.width, size.height, isDesktop]);

  const geometry = useMemo(() => {
    const segs = 220;
    const geom = new THREE.PlaneGeometry(
      RINJANI_DEM_META.planeSize,
      RINJANI_DEM_META.planeSize,
      segs,
      segs
    );
    geom.rotateX(-Math.PI / 2);

    const pos = geom.attributes.position as THREE.BufferAttribute;
    const elevAttr = new Float32Array(pos.count);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const sampled = sampleWorldElevation(field, x, z);
      pos.setY(i, sampled.y);
      elevAttr[i] = sampled.normElev;
    }

    pos.needsUpdate = true;
    geom.setAttribute('aElevation', new THREE.BufferAttribute(elevAttr, 1));
    geom.computeVertexNormals();
    return geom;
  }, [field]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  const pinWorldData = useMemo<PinWorldInfo[]>(() => {
    return MOUNTAIN_FEATURE_PINS.map((feature, idx) => {
      const anchor = RINJANI_PIN_ANCHORS[idx] ?? RINJANI_PIN_ANCHORS[0];
      const sampled = sampleWorldElevation(field, anchor.x, anchor.z);
      return {
        feature,
        localX: anchor.x,
        localY: sampled.y,
        localZ: anchor.z,
        normElev: sampled.normElev,
      };
    });
  }, [field]);

  const activePin = pinWorldData[activeIndex] ?? pinWorldData[0];
  const pinWorldDataRef = useRef<PinWorldInfo[]>(pinWorldData);
  pinWorldDataRef.current = pinWorldData;
  const activeIndexRef = useRef<number>(activeIndex);
  activeIndexRef.current = activeIndex;

  const shaderMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      uniforms: {
        uActivePinPos: { value: new THREE.Vector3() },
        uActivePinElev: { value: 0.5 },
        uTerrainCenterXZ: { value: new THREE.Vector2(0, 0) },
      },
    });
  }, []);

  useEffect(() => {
    return () => {
      shaderMaterial.dispose();
    };
  }, [shaderMaterial]);

  useEffect(() => {
    shaderMaterial.uniforms.uActivePinPos.value.set(
      activePin.localX,
      activePin.localY,
      activePin.localZ
    );
    shaderMaterial.uniforms.uActivePinElev.value = activePin.normElev;
    shaderMaterial.uniforms.uTerrainCenterXZ.value.set(0, 0);
  }, [activePin, shaderMaterial]);

  const hasMountedCameraRef = useRef(false);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (!hasMountedCameraRef.current) {
      hasMountedCameraRef.current = true;
      camera.position.set(1.0, 6.2, 12.1);
      controls.target.set(0.3, 1.35, -0.1);
      controls.update();
      return;
    }

    const focusPin = pinWorldDataRef.current[activeIndex] ?? pinWorldDataRef.current[0];
    if (!focusPin) return;

    const targetVec = new THREE.Vector3(
      0.2 + focusPin.localX * 0.16,
      1.15 + focusPin.localY * 0.16,
      -0.1 + focusPin.localZ * 0.16
    );
    const offset = focusPin.feature.cameraOffset;
    const camDest = new THREE.Vector3(
      targetVec.x + offset[0],
      Math.max(4.8, targetVec.y + offset[1]),
      targetVec.z + offset[2]
    );

    if (reducedMotion) {
      camera.position.copy(camDest);
      controls.target.copy(targetVec);
      controls.update();
      return;
    }

    gsap.killTweensOf(camera.position);
    gsap.killTweensOf(controls.target);

    gsap.to(camera.position, {
      x: camDest.x,
      y: camDest.y,
      z: camDest.z,
      duration: 1.05,
      ease: 'power3.out',
      onUpdate: () => controls.update(),
    });
    gsap.to(controls.target, {
      x: targetVec.x,
      y: targetVec.y,
      z: targetVec.z,
      duration: 1.05,
      ease: 'power3.out',
      onUpdate: () => controls.update(),
    });
  }, [activeIndex, camera, reducedMotion]);

  useFrame(({ size: frameSize }) => {
    if (controlsRef.current) {
      controlsRef.current.update();
    }

    camera.updateMatrixWorld();
    camera.getWorldPosition(camWorldVec);
    camera.getWorldDirection(camDirVec);

    const halfW = frameSize.width * 0.5;
    const halfH = frameSize.height * 0.5;
    const pins = pinWorldDataRef.current;
    const currentActiveIdx = activeIndexRef.current;

    for (let i = 0; i < pins.length; i++) {
      const el = pinDomRefs.current[i];
      if (!el) continue;

      const pin = pins[i];
      const stemHeight = i === currentActiveIdx ? 0.85 : 0.65;
      projVec.set(pin.localX, pin.localY + stemHeight, pin.localZ);

      toPinVec.subVectors(projVec, camWorldVec);
      const behind =
        toPinVec.dot(camDirVec) <= 0 || frameSize.width < 10 || frameSize.height < 10;

      if (behind) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        continue;
      }

      projVec.project(camera);
      const sx = projVec.x * halfW + halfW;
      const sy = -projVec.y * halfH + halfH;

      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, calc(-100% + 20px))`;
      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
    }
  });

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.07}
        minPolarAngle={0.35}
        maxPolarAngle={1.2}
        autoRotate={!reducedMotion && !userInteracting}
        autoRotateSpeed={0.28}
        onStart={() => setUserInteracting(true)}
        onEnd={() => setUserInteracting(false)}
      />

      <group>
        <mesh geometry={geometry} material={shaderMaterial} />

        {pinWorldData.map((pin, idx) => {
          const isActive = idx === activeIndex;
          const stemHeight = isActive ? 0.85 : 0.65;
          const stemColor = isActive ? PRISM.primary : PRISM.textSecondary;

          return (
            <group key={pin.feature.id} position={[pin.localX, pin.localY, pin.localZ]}>
              {/* Surface ground anchor disc */}
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
                <ringGeometry args={[isActive ? 0.06 : 0.04, isActive ? 0.12 : 0.08, 24]} />
                <meshBasicMaterial
                  color={stemColor}
                  transparent
                  opacity={isActive ? 0.95 : 0.65}
                  side={THREE.DoubleSide}
                />
              </mesh>

              {/* Vertical stem rising straight from real DEM surface */}
              <Line
                points={[
                  [0, 0, 0],
                  [0, stemHeight, 0],
                ]}
                color={stemColor}
                lineWidth={isActive ? 1.8 : 1.1}
                transparent
                opacity={isActive ? 0.95 : 0.55}
              />
            </group>
          );
        })}
      </group>
    </>
  );
}

export default function MountainExplorer3D() {
  const reducedMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [heightField, setHeightField] = useState<HeightField>(() => createInitialHeightField());
  const [isDesktop, setIsDesktop] = useState(true);
  const pinDomRefs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const checkViewport = () => {
      setIsDesktop(window.innerWidth >= 1024);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  // Upgrade 128x128 initial grid seamlessly to full 512x512 AWS Terrarium PNG resolution
  useEffect(() => {
    let cancelled = false;
    const img = new window.Image();
    img.src = '/terrain/rinjani-dem.png';
    img.onload = () => {
      if (cancelled) return;
      const size = img.width || 512;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, size, size);
      const rgba = ctx.getImageData(0, 0, size, size).data;
      const floats = new Float32Array(size * size);
      for (let i = 0; i < floats.length; i++) {
        floats[i] = rgba[i * 4] / 255.0;
      }
      setHeightField({ size, data: floats });
    };
    return () => {
      cancelled = true;
    };
  }, []);

  const activeFeature = MOUNTAIN_FEATURE_PINS[activeIndex];
  const nextIndex = (activeIndex + 1) % MOUNTAIN_FEATURE_PINS.length;
  const nextFeature = MOUNTAIN_FEATURE_PINS[nextIndex];
  const activeAnchor = RINJANI_PIN_ANCHORS[activeIndex];

  const handleSelect = (idx: number) => {
    setActiveIndex((idx + MOUNTAIN_FEATURE_PINS.length) % MOUNTAIN_FEATURE_PINS.length);
  };

  return (
    <section
      id="fitur-utama"
      aria-label="Eksplorasi Fitur 3D Gunung Rinjani"
      className="relative w-full min-h-screen bg-obsidian overflow-hidden flex flex-col lg:block"
    >
      {/* Top-left section cue */}
      <div className="px-6 pt-20 pb-2 lg:p-0 lg:absolute lg:left-16 lg:top-[38px] z-20 flex items-center justify-between lg:block">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-slateMuted">
          FITUR UTAMA · DEM RINJANI 3.726 MDPL
        </span>
      </div>

      {/* 3D Topographic Rinjani Canvas + Projected Pin Overlay */}
      <div className="relative z-10 isolate w-full h-[52vh] min-h-[360px] lg:h-screen lg:min-h-[700px] lg:inset-0">
        <Canvas
          dpr={[1, 2]}
          camera={{ fov: 38, near: 0.1, far: 120, position: [1.0, 6.2, 12.1] }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          className="w-full h-full touch-pan-y"
        >
          <TerrainScene
            field={heightField}
            activeIndex={activeIndex}
            pinDomRefs={pinDomRefs}
            isDesktop={isDesktop}
            reducedMotion={reducedMotion}
          />
        </Canvas>

        {/* Direct React pin buttons projected from exact 3D stem tips (active z-[25] > inactive z-[12], isolated below aside z-30 & navbar z-50) */}
        <div
          aria-label="Penanda fitur pada model 3D Gunung Rinjani"
          className="absolute inset-0 z-20 pointer-events-none overflow-hidden"
        >
          {MOUNTAIN_FEATURE_PINS.map((pin, idx) => {
            const isActive = idx === activeIndex;
            return (
              <div
                key={pin.id}
                ref={(el) => {
                  pinDomRefs.current[idx] = el;
                }}
                className={cn(
                  'absolute top-0 left-0 opacity-0 pointer-events-none will-change-transform',
                  isActive ? 'z-[25]' : 'z-[12]'
                )}
              >
                <button
                  type="button"
                  aria-label={`${pin.id} ${pin.shortTitle}`}
                  aria-pressed={isActive}
                  onClick={() => handleSelect(idx)}
                  className={cn(
                    'group flex flex-col items-center min-w-[44px] min-h-[44px] rounded-2xl p-1 transition-[opacity,transform] duration-200 hover:scale-105',
                    !isActive && 'opacity-80 hover:opacity-100 focus-visible:opacity-100'
                  )}
                >
                  <span
                    className={cn(
                      'mb-1.5 px-2.5 py-1 rounded-full font-mono text-[10px] tracking-[0.04em] whitespace-nowrap border transition-colors',
                      isActive
                        ? 'bg-obsidian/95 border-alabaster/70 text-frost shadow-lg'
                        : 'bg-obsidian/90 border-white/15 text-slateMuted group-hover:text-frost group-hover:border-white/35'
                    )}
                  >
                    {pin.id} · {pin.shortTitle}
                  </span>

                  <span
                    className={cn(
                      'w-8 h-8 rounded-full flex items-center justify-center border transition-all',
                      isActive
                        ? 'bg-surface border-2 border-alabaster text-alabaster shadow-[0_0_16px_rgba(244,241,234,0.45)]'
                        : 'bg-obsidian/95 border-white/25 text-slateMuted group-hover:text-frost group-hover:border-white/50'
                    )}
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Floating Prismatic Liquid Glass Feature Detail Panel (Blur Surface #2) */}
      <aside
        aria-live="polite"
        className="relative mx-4 mb-8 mt-2 lg:m-0 lg:absolute lg:right-12 lg:top-1/2 lg:-translate-y-1/2 w-[calc(100%-2rem)] lg:w-[380px] rounded-[20px] p-5 md:p-6 z-30 liquid-glass-panel flex flex-col gap-5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[13px] font-bold tracking-[0.08em] text-slateMuted">
            {activeFeature.indexLabel}
          </span>
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-slateMuted">
            {activeFeature.category}
          </span>
        </div>

        <div className="space-y-2.5">
          <h2 className="font-sans font-extrabold text-[24px] md:text-[26px] leading-[1.15] tracking-[-0.025em] text-frost">
            {activeFeature.title}
          </h2>
          <p className="text-sm leading-relaxed text-slateMuted">
            {activeFeature.description}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 bg-obsidian/75 border border-white/10 rounded-xl p-3">
          {activeFeature.specs.map((spec) => (
            <div key={spec.label} className="flex flex-col gap-1 min-w-0">
              <span className="font-mono text-[10px] leading-snug uppercase tracking-[0.05em] text-slateMuted">
                {spec.label}
              </span>
              <span
                className={cn(
                  'font-mono text-[12.5px] sm:text-[13px] leading-tight font-bold whitespace-nowrap',
                  spec.highlight ? 'text-alabaster' : 'text-frost'
                )}
              >
                {spec.value}
              </span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between text-[11px] font-mono text-slateMuted">
          <span>TITIK SAMPLING RINJANI</span>
          <span className="text-frost">{activeAnchor.elevationM} mdpl</span>
        </div>

        {/* Subtle Elevation Contour Sparkline */}
        <div className="w-full h-9 flex items-center" aria-hidden="true">
          <svg className="w-full h-9" viewBox="0 0 340 40" fill="none" preserveAspectRatio="none">
            <path
              d={activeFeature.sparklinePath}
              stroke={PRISM.primary}
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M0 36 L340 36"
              stroke={PRISM.textSecondary}
              strokeOpacity="0.2"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          </svg>
        </div>

        {/* Bottom Stepper Controls */}
        <div className="flex flex-col gap-2.5 pt-1">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5" role="group" aria-label="Pilih fitur 3D">
              {MOUNTAIN_FEATURE_PINS.map((pin, idx) => {
                const selected = idx === activeIndex;
                return (
                  <button
                    key={pin.id}
                    type="button"
                    aria-label={`Pilih fitur ${pin.id}: ${pin.shortTitle}`}
                    aria-pressed={selected}
                    onClick={() => handleSelect(idx)}
                    className="p-1 -m-1 min-w-[20px] min-h-[28px] flex items-center justify-center"
                  >
                    <span
                      className={cn(
                        'block h-1.5 rounded-full transition-all duration-300',
                        selected ? 'w-5 bg-alabaster' : 'w-1.5 bg-slateMuted/40 hover:bg-slateMuted'
                      )}
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                aria-label="Fitur sebelumnya"
                onClick={() => handleSelect(activeIndex - 1)}
                className="w-11 h-11 rounded-full bg-obsidian/80 border border-white/20 hover:border-alabaster text-frost flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Fitur berikutnya"
                onClick={() => handleSelect(activeIndex + 1)}
                className="w-11 h-11 rounded-full bg-obsidian/80 border border-white/20 hover:border-alabaster text-frost flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <span className="font-mono text-[11px] leading-snug tracking-[0.03em] text-slateMuted">
            Berikutnya: {nextFeature.id} · {nextFeature.shortTitle}
          </span>
        </div>
      </aside>
    </section>
  );
}
