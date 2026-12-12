'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Line, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import gsap from 'gsap';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { GeoJsonProperties, Geometry } from 'geojson';
import type { GpxCatalogItem } from '@/data/gpx-catalog';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';

const GLOBE_RADIUS = 2.0;
const INDONESIA_CENTER = { lat: -2.4, lng: 114.5 };
const INDONESIA_ISO_NUMERIC = '360';

export interface GlobeCameraCommand {
  nonce: number;
  type: 'zoomIn' | 'zoomOut' | 'reset';
}

export interface OfflineGlobe3DProps {
  routes: readonly GpxCatalogItem[];
  selectedRoute: GpxCatalogItem;
  onSelectRoute: (route: GpxCatalogItem) => void;
  focusSequence: number;
  cameraCommand: GlobeCameraCommand | null;
  hideLabels?: boolean;
  onOpenListFallback?: () => void;
}

/**
 * Converts geographic coordinates (lat/lng in degrees) to Three.js SphereGeometry Cartesian coordinates.
 * Matches SphereGeometry UV mapping: u=(lng+180)/360, v=(90-lat)/180.
 */
export function latLngToVector3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = ((lng + 180) * Math.PI) / 180;
  const theta = ((90 - lat) * Math.PI) / 180;
  return new THREE.Vector3(
    -radius * Math.sin(theta) * Math.cos(phi),
    radius * Math.cos(theta),
    radius * Math.sin(theta) * Math.sin(phi),
  );
}

interface CountryFeature {
  id?: string | number;
  geometry: Geometry;
  properties: GeoJsonProperties;
}

function extractPolygonRings(geometry: Geometry): number[][][][] {
  if (geometry.type === 'Polygon') {
    return [geometry.coordinates];
  }
  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates;
  }
  return [];
}

function buildLandTextureAndLines(
  features: CountryFeature[],
  highRes: boolean,
): {
  texture: THREE.CanvasTexture;
  worldLinesGeom: THREE.BufferGeometry;
  indonesiaLinesGeom: THREE.BufferGeometry;
} {
  const width = highRes ? 4096 : 2048;
  const height = highRes ? 2048 : 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const worldSegments: number[] = [];
  const indonesiaSegments: number[] = [];

  if (ctx) {
    // Deep obsidian ocean base with subtle equatorial bathymetry sheen
    const oceanGrad = ctx.createLinearGradient(0, 0, 0, height);
    oceanGrad.addColorStop(0, '#060A11');
    oceanGrad.addColorStop(0.5, '#09101C');
    oceanGrad.addColorStop(1, '#060A11');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, width, height);

    const projectX = (lng: number) => ((lng + 180) / 360) * width;
    const projectY = (lat: number) => ((90 - lat) / 180) * height;

    const drawFeaturePolygons = (feat: CountryFeature, isIndonesia: boolean) => {
      const polygons = extractPolygonRings(feat.geometry);
      ctx.beginPath();
      for (const poly of polygons) {
        for (const ring of poly) {
          if (ring.length < 2) continue;
          for (let i = 0; i < ring.length; i++) {
            const [lng, lat] = ring[i];
            const px = projectX(lng);
            const py = projectY(lat);
            if (i === 0) {
              ctx.moveTo(px, py);
            } else {
              const prevLng = ring[i - 1][0];
              if (Math.abs(lng - prevLng) > 180) {
                ctx.moveTo(px, py);
              } else {
                ctx.lineTo(px, py);
              }
            }
          }
          ctx.closePath();
        }
      }
      ctx.fillStyle = isIndonesia ? '#182840' : '#0F1726';
      ctx.fill();
      ctx.lineWidth = isIndonesia ? 1.4 : 0.8;
      ctx.strokeStyle = isIndonesia ? 'rgba(94, 234, 212, 0.36)' : 'rgba(148, 163, 184, 0.14)';
      ctx.stroke();
    };

    // Draw world countries first, then Indonesia on top for crisp island prominence
    const nonIndonesia: CountryFeature[] = [];
    const indonesiaList: CountryFeature[] = [];
    for (const feat of features) {
      if (String(feat.id) === INDONESIA_ISO_NUMERIC) {
        indonesiaList.push(feat);
      } else {
        nonIndonesia.push(feat);
      }
    }

    for (const feat of nonIndonesia) {
      drawFeaturePolygons(feat, false);
    }
    for (const feat of indonesiaList) {
      drawFeaturePolygons(feat, true);
    }

    // Build crisp 3D coastline vectors so zooming into Indonesia remains razor-sharp
    const lineRadius = GLOBE_RADIUS * 1.0022;
    const appendSegments = (feat: CountryFeature, target: number[]) => {
      const polygons = extractPolygonRings(feat.geometry);
      for (const poly of polygons) {
        for (const ring of poly) {
          for (let i = 0; i < ring.length - 1; i++) {
            const [lng1, lat1] = ring[i];
            const [lng2, lat2] = ring[i + 1];
            if (Math.abs(lng2 - lng1) > 180) continue;
            const a = latLngToVector3(lat1, lng1, lineRadius);
            const b = latLngToVector3(lat2, lng2, lineRadius);
            target.push(a.x, a.y, a.z, b.x, b.y, b.z);
          }
        }
      }
    };

    for (const feat of nonIndonesia) {
      appendSegments(feat, worldSegments);
    }
    for (const feat of indonesiaList) {
      appendSegments(feat, indonesiaSegments);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  const worldLinesGeom = new THREE.BufferGeometry();
  worldLinesGeom.setAttribute('position', new THREE.Float32BufferAttribute(worldSegments, 3));

  const indonesiaLinesGeom = new THREE.BufferGeometry();
  indonesiaLinesGeom.setAttribute('position', new THREE.Float32BufferAttribute(indonesiaSegments, 3));

  return { texture, worldLinesGeom, indonesiaLinesGeom };
}

function buildGraticuleGeometry(): {
  minorGeom: THREE.BufferGeometry;
  equatorGeom: THREE.BufferGeometry;
} {
  const r = GLOBE_RADIUS * 1.0012;
  const minorPts: number[] = [];
  const eqPts: number[] = [];

  for (let lat = -75; lat <= 75; lat += 15) {
    const target = lat === 0 ? eqPts : minorPts;
    for (let lng = -180; lng < 180; lng += 4) {
      const a = latLngToVector3(lat, lng, r);
      const b = latLngToVector3(lat, lng + 4, r);
      target.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }

  for (let lng = -180; lng < 180; lng += 15) {
    for (let lat = -84; lat < 84; lat += 4) {
      const a = latLngToVector3(lat, lng, r);
      const b = latLngToVector3(lat + 4, lng, r);
      minorPts.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }

  const minorGeom = new THREE.BufferGeometry();
  minorGeom.setAttribute('position', new THREE.Float32BufferAttribute(minorPts, 3));

  const equatorGeom = new THREE.BufferGeometry();
  equatorGeom.setAttribute('position', new THREE.Float32BufferAttribute(eqPts, 3));

  return { minorGeom, equatorGeom };
}

const ATMOSPHERE_VERTEX = `
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const ATMOSPHERE_FRAGMENT = `
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;

  void main() {
    // BackSide shell: rim intensity peaks smoothly along silhouette limb
    float ndv = dot(normalize(vNormalWorld), normalize(vViewDir));
    float rim = pow(clamp(0.62 + ndv, 0.0, 1.0), 3.4);
    vec3 glowColor = mix(vec3(0.08, 0.17, 0.28), vec3(0.176, 0.831, 0.749), 0.35);
    gl_FragColor = vec4(glowColor, rim * 0.42);
  }
`;

interface PinProjection {
  route: GpxCatalogItem;
  pos: THREE.Vector3;
  normal: THREE.Vector3;
}

interface GlobeSceneProps {
  features: CountryFeature[];
  routes: readonly GpxCatalogItem[];
  selectedRoute: GpxCatalogItem;
  onSelectRoute: (route: GpxCatalogItem) => void;
  focusSequence: number;
  cameraCommand: GlobeCameraCommand | null;
  reducedMotion: boolean;
  isDesktop: boolean;
  hoverTooltipRef: React.RefObject<HTMLDivElement | null>;
  activeLabelRef: React.RefObject<HTMLDivElement | null>;
}

const intFmt = new Intl.NumberFormat('id-ID');

function GlobeScene({
  features,
  routes,
  selectedRoute,
  onSelectRoute,
  focusSequence,
  cameraCommand,
  reducedMotion,
  isDesktop,
  hoverTooltipRef,
  activeLabelRef,
}: GlobeSceneProps) {
  const { camera, size, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const pulseRingRef = useRef<THREE.Mesh | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const projVec = useMemo(() => new THREE.Vector3(), []);
  const camPosVec = useMemo(() => new THREE.Vector3(), []);
  const camDirVec = useMemo(() => new THREE.Vector3(), []);
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);

  const overviewDist = isDesktop ? 4.6 : 5.15;
  const focusDist = isDesktop ? 3.1 : 3.55;

  // Center globe safely below floating navbar without cropping on mobile
  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const offsetY = isDesktop ? -Math.round(size.height * 0.025) : -Math.round(size.height * 0.015);
    camera.setViewOffset(size.width, size.height, 0, offsetY, size.width, size.height);
    camera.updateProjectionMatrix();
    return () => {
      camera.clearViewOffset();
      camera.updateProjectionMatrix();
    };
  }, [camera, size.width, size.height, isDesktop]);

  // Build world + Indonesia raster texture & sharp vector coastline segments
  const geoResources = useMemo(
    () => buildLandTextureAndLines(features, isDesktop),
    [features, isDesktop],
  );

  useEffect(() => {
    return () => {
      geoResources.texture.dispose();
      geoResources.worldLinesGeom.dispose();
      geoResources.indonesiaLinesGeom.dispose();
    };
  }, [geoResources]);

  const graticule = useMemo(() => buildGraticuleGeometry(), []);
  useEffect(() => {
    return () => {
      graticule.minorGeom.dispose();
      graticule.equatorGeom.dispose();
    };
  }, [graticule]);

  const atmosphereMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: ATMOSPHERE_VERTEX,
        fragmentShader: ATMOSPHERE_FRAGMENT,
        transparent: true,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    [],
  );

  useEffect(() => {
    return () => atmosphereMaterial.dispose();
  }, [atmosphereMaterial]);

  // Precompute 3D surface positions for all filtered routes
  const pinData = useMemo<PinProjection[]>(() => {
    return routes.map((route) => {
      const pos = latLngToVector3(route.lat, route.lng, GLOBE_RADIUS * 1.006);
      const normal = pos.clone().normalize();
      return { route, pos, normal };
    });
  }, [routes]);

  // Selected trail polyline points for @react-three/drei Line
  const selectedTrailPoints = useMemo<[number, number, number][]>(() => {
    const pts = selectedRoute.trailCoords.map(([lat, lng]) => {
      const v = latLngToVector3(lat, lng, GLOBE_RADIUS * 1.008);
      return [v.x, v.y, v.z] as [number, number, number];
    });
    if (pts.length === 1) {
      pts.push(pts[0]);
    }
    return pts;
  }, [selectedRoute]);

  const flyTweenRef = useRef<gsap.core.Tween | null>(null);

  const activePinPos = useMemo(
    () => latLngToVector3(selectedRoute.lat, selectedRoute.lng, GLOBE_RADIUS * 1.006),
    [selectedRoute.lat, selectedRoute.lng],
  );

  const activeStartPos = useMemo(
    () => latLngToVector3(selectedRoute.startLat, selectedRoute.startLng, GLOBE_RADIUS * 1.006),
    [selectedRoute.startLat, selectedRoute.startLng],
  );

  const activeQuaternion = useMemo(() => {
    const normal = activePinPos.clone().normalize();
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
  }, [activePinPos]);

  const flyCameraTo = useMemo(() => {
    const tweenState = { t: 0 };
    return (targetLat: number, targetLng: number, targetDist: number, instant: boolean) => {
      const controls = controlsRef.current;
      const endDir = latLngToVector3(targetLat, targetLng, 1).normalize();
      const endPos = endDir.clone().multiplyScalar(targetDist);

      gsap.killTweensOf(tweenState);
      flyTweenRef.current?.kill();

      if (instant || reducedMotion) {
        camera.position.copy(endPos);
        if (controls) {
          controls.target.set(0, 0, 0);
          controls.update();
        }
        return;
      }

      const startPos = camera.position.clone();
      const startDist = startPos.length();
      const startDir = startPos.clone().normalize();
      const startQuat = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        startDir,
      );
      const endQuat = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        endDir,
      );
      const slerpQuat = new THREE.Quaternion();
      const dirVec = new THREE.Vector3();

      tweenState.t = 0;
      flyTweenRef.current = gsap.to(tweenState, {
        t: 1,
        duration: 0.9,
        ease: 'power3.out',
        onUpdate: () => {
          slerpQuat.slerpQuaternions(startQuat, endQuat, tweenState.t);
          dirVec.set(0, 0, 1).applyQuaternion(slerpQuat).normalize();
          const d = THREE.MathUtils.lerp(startDist, targetDist, tweenState.t);
          camera.position.copy(dirVec.multiplyScalar(d));
          if (controls) {
            controls.target.set(0, 0, 0);
            controls.update();
          }
        },
      });
    };
  }, [camera, reducedMotion]);

  // Initial mount: face Indonesia cleanly
  const mountedRef = useRef(false);
  useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;
    flyCameraTo(INDONESIA_CENTER.lat, INDONESIA_CENTER.lng, overviewDist, true);
  }, [flyCameraTo, overviewDist]);

  // Fly smoothly to newly chosen mountain whenever user clicks / steps
  const lastFocusSeqRef = useRef(focusSequence);
  useEffect(() => {
    if (focusSequence === lastFocusSeqRef.current) return;
    lastFocusSeqRef.current = focusSequence;
    flyCameraTo(selectedRoute.lat, selectedRoute.lng, focusDist, false);
  }, [focusSequence, selectedRoute.lat, selectedRoute.lng, focusDist, flyCameraTo]);

  // Respond to external Zoom +/- and Reset controls
  const lastCmdNonceRef = useRef<number>(0);
  useEffect(() => {
    if (!cameraCommand || cameraCommand.nonce === lastCmdNonceRef.current) return;
    lastCmdNonceRef.current = cameraCommand.nonce;

    if (cameraCommand.type === 'reset') {
      flyCameraTo(INDONESIA_CENTER.lat, INDONESIA_CENTER.lng, overviewDist, false);
      return;
    }

    const currentDist = camera.position.length();
    const nextDist =
      cameraCommand.type === 'zoomIn'
        ? Math.max(2.36, currentDist * 0.8)
        : Math.min(6.4, currentDist * 1.24);
    const dir = camera.position.clone().normalize();
    const targetPos = dir.multiplyScalar(nextDist);

    if (reducedMotion) {
      camera.position.copy(targetPos);
      controlsRef.current?.update();
      return;
    }

    gsap.killTweensOf(camera.position);
    gsap.to(camera.position, {
      x: targetPos.x,
      y: targetPos.y,
      z: targetPos.z,
      duration: 0.4,
      ease: 'power2.out',
      onUpdate: () => controlsRef.current?.update(),
    });
  }, [cameraCommand, camera, overviewDist, flyCameraTo, reducedMotion]);

  // Screen-space picking & tooltip/active-pin projection without React state thrashing
  const pinDataRef = useRef<PinProjection[]>(pinData);
  pinDataRef.current = pinData;
  const hoveredIdRef = useRef<string | null>(hoveredId);
  hoveredIdRef.current = hoveredId;
  const selectedIdRef = useRef<string>(selectedRoute.id);
  selectedIdRef.current = selectedRoute.id;

  useEffect(() => {
    const dom = gl.domElement;

    const findNearestPin = (clientX: number, clientY: number, maxRadiusPx: number): GpxCatalogItem | null => {
      const rect = dom.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return null;
      const px = clientX - rect.left;
      const py = clientY - rect.top;

      camera.updateMatrixWorld();
      camera.getWorldPosition(camPosVec);
      camDirVec.copy(camPosVec).normalize();

      const halfW = rect.width * 0.5;
      const halfH = rect.height * 0.5;
      let bestRoute: GpxCatalogItem | null = null;
      let bestDistSq = maxRadiusPx * maxRadiusPx;

      for (const item of pinDataRef.current) {
        if (item.normal.dot(camDirVec) <= 0.14) continue;
        projVec.copy(item.pos).project(camera);
        const sx = projVec.x * halfW + halfW;
        const sy = -projVec.y * halfH + halfH;
        const dx = sx - px;
        const dy = sy - py;
        const dSq = dx * dx + dy * dy;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestRoute = item.route;
        }
      }
      return bestRoute;
    };

    const onPointerDown = (event: PointerEvent) => {
      pointerDownPosRef.current = { x: event.clientX, y: event.clientY };
    };

    const onPointerMove = (event: PointerEvent) => {
      const match = findNearestPin(event.clientX, event.clientY, 20);
      dom.style.cursor = match ? 'pointer' : 'grab';
      setHoveredId((prev) => (prev === (match?.id ?? null) ? prev : (match?.id ?? null)));
    };

    const onPointerUp = (event: PointerEvent) => {
      const down = pointerDownPosRef.current;
      pointerDownPosRef.current = null;
      if (!down) return;
      const travel = Math.hypot(event.clientX - down.x, event.clientY - down.y);
      if (travel > 7) return;
      const picked = findNearestPin(event.clientX, event.clientY, 26);
      if (picked) {
        onSelectRoute(picked);
      }
    };

    const onPointerLeave = () => {
      setHoveredId(null);
      dom.style.cursor = 'grab';
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointerleave', onPointerLeave);
    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [gl.domElement, camera, camPosVec, camDirVec, projVec, onSelectRoute]);

  useFrame(({ clock, size: frameSize }) => {
    controlsRef.current?.update();

    if (pulseRingRef.current && !reducedMotion) {
      const cycle = (clock.getElapsedTime() * 0.7) % 1;
      const scale = 1 + cycle * 1.45;
      pulseRingRef.current.scale.set(scale, scale, 1);
      const mat = pulseRingRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - cycle) * 0.72;
    }

    camera.updateMatrixWorld();
    camera.getWorldPosition(camPosVec);
    camDirVec.copy(camPosVec).normalize();

    const halfW = frameSize.width * 0.5;
    const halfH = frameSize.height * 0.5;

    // Update active pin label position
    const activeEl = activeLabelRef.current;
    if (activeEl) {
      const activeItem = pinDataRef.current.find((p) => p.route.id === selectedIdRef.current);
      if (activeItem && activeItem.normal.dot(camDirVec) > 0.14) {
        projVec.copy(activeItem.pos).project(camera);
        const sx = projVec.x * halfW + halfW;
        const sy = -projVec.y * halfH + halfH;
        activeEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, calc(-100% - 14px))`;
        activeEl.style.opacity = '1';
      } else {
        activeEl.style.opacity = '0';
      }
    }

    // Update hovered tooltip position
    const tipEl = hoverTooltipRef.current;
    if (tipEl) {
      const hId = hoveredIdRef.current;
      const hoverItem = hId && hId !== selectedIdRef.current
        ? pinDataRef.current.find((p) => p.route.id === hId)
        : null;
      if (hoverItem && hoverItem.normal.dot(camDirVec) > 0.14) {
        projVec.copy(hoverItem.pos).project(camera);
        const sx = projVec.x * halfW + halfW;
        const sy = -projVec.y * halfH + halfH;
        tipEl.textContent = `Gunung ${hoverItem.route.mountain} · ${intFmt.format(hoverItem.route.maxEleM)} mdpl`;
        tipEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, calc(-100% - 12px))`;
        tipEl.style.opacity = '1';
      } else {
        tipEl.style.opacity = '0';
      }
    }
  });

  return (
    <>
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableZoom
        enableRotate
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.55}
        zoomSpeed={0.7}
        minDistance={2.36}
        maxDistance={6.4}
        onStart={() => {
          flyTweenRef.current?.kill();
          gsap.killTweensOf(camera.position);
        }}
      />

      {/* Base Earth Sphere with 50m Landmass + Indonesia Relief Tint */}
      <mesh>
        <sphereGeometry args={[GLOBE_RADIUS, 72, 72]} />
        <meshBasicMaterial map={geoResources.texture} />
      </mesh>

      {/* Subtle 15-degree Graticule + Equator */}
      <lineSegments geometry={graticule.minorGeom}>
        <lineBasicMaterial color="#64748B" transparent opacity={0.11} />
      </lineSegments>
      <lineSegments geometry={graticule.equatorGeom}>
        <lineBasicMaterial color="#94A3B8" transparent opacity={0.2} />
      </lineSegments>

      {/* Crisp World Coastlines + Highlighted Indonesian Archipelago Coastlines */}
      <lineSegments geometry={geoResources.worldLinesGeom}>
        <lineBasicMaterial color="#64748B" transparent opacity={0.34} />
      </lineSegments>
      <lineSegments geometry={geoResources.indonesiaLinesGeom}>
        <lineBasicMaterial color="#5EEAD4" transparent opacity={0.62} />
      </lineSegments>

      {/* Subtle Atmospheric Rim Shell */}
      <mesh material={atmosphereMaterial}>
        <sphereGeometry args={[GLOBE_RADIUS * 1.055, 64, 64]} />
      </mesh>

      {/* Selected Trail Real GPX Polyline on Globe Surface */}
      <Line
        points={selectedTrailPoints}
        color="#2DD4BF"
        lineWidth={2.4}
        transparent
        opacity={0.95}
      />

      {/* Trailhead marker for active trail */}
      <mesh position={activeStartPos}>
        <sphereGeometry args={[0.0085, 10, 10]} />
        <meshBasicMaterial color="#EEF2F7" />
      </mesh>

      {/* All Filtered Mountain Pins */}
      {pinData.map((pin) => {
        const isSelected = pin.route.id === selectedRoute.id;
        const isHovered = pin.route.id === hoveredId;
        const isPeak3000 = pin.route.maxEleM >= 3000;
        const pinColor = isSelected
          ? '#2DD4BF'
          : isHovered
            ? '#F4F1EA'
            : isPeak3000
              ? '#5EEAD4'
              : '#94A3B8';
        const dotRadius = isSelected ? 0.016 : isHovered ? 0.014 : 0.0095;

        return (
          <mesh key={pin.route.id} position={pin.pos}>
            <sphereGeometry args={[dotRadius, 12, 12]} />
            <meshBasicMaterial color={pinColor} />
          </mesh>
        );
      })}

      {/* Active Selected Peak Beacon Stem & Subtle Tangent Pulse Ring */}
      <group position={activePinPos} quaternion={activeQuaternion}>
        <mesh position={[0, 0.036, 0]}>
          <cylinderGeometry args={[0.003, 0.003, 0.072, 8]} />
          <meshBasicMaterial color="#2DD4BF" />
        </mesh>
        <mesh position={[0, 0.074, 0]}>
          <sphereGeometry args={[0.014, 12, 12]} />
          <meshBasicMaterial color="#EEF2F7" />
        </mesh>
        <mesh ref={pulseRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
          <ringGeometry args={[0.026, 0.036, 32]} />
          <meshBasicMaterial color="#2DD4BF" transparent opacity={0.65} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </>
  );
}

export default function OfflineGlobe3D({
  routes,
  selectedRoute,
  onSelectRoute,
  focusSequence,
  cameraCommand,
  hideLabels = false,
  onOpenListFallback,
}: OfflineGlobe3DProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [features, setFeatures] = useState<CountryFeature[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isDesktop, setIsDesktop] = useState<boolean>(true);
  const hoverTooltipRef = useRef<HTMLDivElement | null>(null);
  const activeLabelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const check = () => setIsDesktop(window.innerWidth >= 1024);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/geo/countries-50m.json')
      .then((res) => {
        if (!res.ok) throw new Error('Gagal memuat data peta dunia');
        return res.json() as Promise<Topology<{ countries: GeometryCollection }>>;
      })
      .then((topology) => {
        if (cancelled) return;
        const geo = feature(topology, topology.objects.countries);
        setFeatures(geo.features as CountryFeature[]);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError('Peta globe 3D tidak dapat dimuat saat ini.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loadError) {
    return (
      <div className="w-full h-full flex items-center justify-center px-6 text-center bg-[#060910]">
        <div className="max-w-sm space-y-3">
          <p className="text-sm font-medium text-frost">{loadError}</p>
          <p className="text-xs text-slateMuted">
            Anda tetap dapat memilih seluruh jalur gunung Indonesia melalui daftar rute.
          </p>
          {onOpenListFallback && (
            <button
              type="button"
              onClick={onOpenListFallback}
              className="min-h-[44px] px-5 rounded-full bg-alabaster text-ctaInk text-xs font-bold"
            >
              Buka Daftar Rute
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!features) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#060910]">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-9 h-9 rounded-full border-2 border-alpineTeal/25 border-t-alpineTeal animate-spin" />
          <p className="text-xs text-slateMuted">Menyiapkan proyeksi globe Nusantara...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-[#060910] select-none">
      {/* Subtle radial obsidian vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(45,212,191,0.055),transparent_62%)]"
      />

      <Canvas
        dpr={[1, 1.75]}
        camera={{ fov: 38, near: 0.1, far: 40, position: [0, 0, 4.35] }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.setClearColor('#060910', 1);
        }}
        className="w-full h-full touch-none"
      >
        <GlobeScene
          features={features}
          routes={routes}
          selectedRoute={selectedRoute}
          onSelectRoute={onSelectRoute}
          focusSequence={focusSequence}
          cameraCommand={cameraCommand}
          reducedMotion={reducedMotion}
          isDesktop={isDesktop}
          hoverTooltipRef={hoverTooltipRef}
          activeLabelRef={activeLabelRef}
        />
      </Canvas>

      {/* Active Selected Pin Label */}
      {!hideLabels && (
        <div
          ref={activeLabelRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 z-10 opacity-0 transition-opacity duration-150 will-change-transform"
        >
          <div className="rounded-full bg-[#0B101B]/95 border border-alpineTeal/65 px-2.5 py-1 text-[11px] font-semibold text-frost whitespace-nowrap shadow-lg tabular-nums">
            {selectedRoute.mountain} <span className="text-alpineTeal font-mono">{intFmt.format(selectedRoute.maxEleM)} m</span>
          </div>
        </div>
      )}

      {/* Hover Tooltip Pill */}
      <div
        ref={hoverTooltipRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-20 opacity-0 transition-opacity duration-100 will-change-transform rounded-lg bg-[#0B101B]/95 border border-white/20 px-2.5 py-1 text-[11px] font-medium text-frost whitespace-nowrap shadow-lg tabular-nums"
      />
    </div>
  );
}
