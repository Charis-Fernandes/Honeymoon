import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { ChibiPerson, CoupleAvatar } from '../components/CoupleAvatar';
import type { MovementInput } from '../components/ControlsHUD';
import { FreeLookCamera } from '../components/FreeLookCamera';
import { SkyDome } from '../components/SkyDome';

interface BalloonSceneProps {
  inputRef: React.MutableRefObject<MovementInput>;
  inBasket: boolean;
  isCarrying: boolean;
  isHugging: boolean;
  onNearBasketChange: (near: boolean) => void;
  onAltitudeUpdate: (meters: number) => void;
  onReachedSummit: () => void;
}

const BASKET_POS = new THREE.Vector3(0, 0, -3.5);

/**
 * Builds a smooth, puffy 16-gore hot air balloon envelope geometry.
 */
function createBalloonEnvelopeGeometry() {
  const pts: THREE.Vector2[] = [];
  const heightSteps = 28;

  for (let i = 0; i <= heightSteps; i++) {
    const t = i / heightSteps; // 0 = throat, 1 = crown
    // Smooth classic hot air balloon silhouette
    const y = THREE.MathUtils.lerp(2.65, 7.05, t);
    let r: number;
    if (t < 0.62) {
      const k = t / 0.62;
      // Smooth S-curve from narrow throat (0.46) to widest equator (2.38)
      const ease = k * k * (3 - 2 * k);
      r = THREE.MathUtils.lerp(0.46, 2.38, Math.pow(ease, 0.72));
    } else {
      const k = (t - 0.62) / 0.38;
      r = Math.cos(k * (Math.PI / 2)) * 2.38;
    }
    pts.push(new THREE.Vector2(Math.max(0.01, r), y));
  }

  const radialSegments = 48;
  const geo = new THREE.LatheGeometry(pts, radialSegments);

  // Add subtle puffy fabric gore ribs along the circumference
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.5) {
      const theta = Math.atan2(z, x);
      const tNorm = THREE.MathUtils.clamp((y - 2.65) / 4.4, 0, 1);
      const ribDepth = 1 + 0.028 * Math.abs(Math.sin(theta * 8)) * Math.sin(tNorm * Math.PI);
      pos.setX(i, x * ribDepth);
      pos.setZ(i, z * ribDepth);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a crisp striped CanvasTexture + matching lower-throat glow emissiveMap.
 */
function createBalloonTextures(stripeA: string, stripeB: string, bandColor: string) {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 512;
  colorCanvas.height = 256;
  const cCtx = colorCanvas.getContext('2d')!;

  const stripes = 16;
  const sw = colorCanvas.width / stripes;
  for (let i = 0; i < stripes; i++) {
    cCtx.fillStyle = i % 2 === 0 ? stripeA : stripeB;
    cCtx.fillRect(i * sw, 0, Math.ceil(sw), colorCanvas.height);
  }

  // Subtle decorative equator band & crown cap
  cCtx.fillStyle = bandColor;
  cCtx.fillRect(0, 118, colorCanvas.width, 18);
  cCtx.fillStyle = stripeA;
  cCtx.fillRect(0, 0, colorCanvas.width, 20);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;

  // Emissive glow ONLY at the lower throat near the burner
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 64;
  glowCanvas.height = 256;
  const gCtx = glowCanvas.getContext('2d')!;
  const grad = gCtx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#000000');
  grad.addColorStop(0.58, '#000000');
  grad.addColorStop(0.82, '#c2631a');
  grad.addColorStop(1.0, '#ffae42');
  gCtx.fillStyle = grad;
  gCtx.fillRect(0, 0, 64, 256);

  const emissiveMap = new THREE.CanvasTexture(glowCanvas);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { map, emissiveMap };
}

export function BalloonScene({
  inputRef,
  inBasket,
  isCarrying,
  isHugging,
  onNearBasketChange,
  onAltitudeUpdate,
  onReachedSummit,
}: BalloonSceneProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const playerPosRef = useRef(new THREE.Vector3(0, 0, 4.5));
  const playerRotRef = useRef(Math.PI);
  const isMovingRef = useRef(false);
  const nearRef = useRef(false);

  const heroBalloonRef = useRef<THREE.Group>(null);
  const flameRef = useRef<THREE.Mesh>(null);
  const distantBalloonsRef = useRef<THREE.Group>(null);
  const altitudeRef = useRef(0);
  const lastReportedAlt = useRef(0);
  const summitReachedRef = useRef(false);

  const balloonGeo = useMemo(() => createBalloonEnvelopeGeometry(), []);
  const heroTextures = useMemo(
    () => createBalloonTextures('#2f538c', '#fff4e0', '#e07a5f'),
    []
  );
  const skyBalloonTextures = useMemo(
    () => [
      createBalloonTextures('#2f538c', '#fff4e0', '#f4a261'),
      createBalloonTextures('#d96b70', '#fff5ea', '#f6bd60'),
      createBalloonTextures('#457b9d', '#fef3c7', '#e76f51'),
      createBalloonTextures('#7c67a6', '#fce7f3', '#f4a261'),
    ],
    []
  );

  // Soft sandstone & pastel Göreme valley formations (no ugly sharp cones)
  const valleyFormations = useMemo(
    () => [
      { x: -9, z: -9, w: 2.2, h: 4.0, color: '#c9b2a6' },
      { x: -13, z: -3, w: 2.8, h: 5.2, color: '#b59d93' },
      { x: 10, z: -8, w: 2.4, h: 4.5, color: '#d4beb2' },
      { x: 13, z: 2, w: 2.0, h: 3.6, color: '#bfa89e' },
      { x: -6, z: -15, w: 3.2, h: 5.8, color: '#a8948e' },
      { x: 7, z: -16, w: 3.0, h: 5.4, color: '#c2aba0' },
      { x: 0, z: -20, w: 4.2, h: 6.2, color: '#b29d96' },
      { x: -18, z: -16, w: 4.5, h: 6.6, color: '#9a8b8c' },
      { x: 19, z: -14, w: 4.0, h: 5.9, color: '#a69696' },
    ],
    []
  );

  // Distant blue mountain ridges matching SS5
  const mountainRidges = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const angle = (i / 14) * Math.PI * 2;
        const dist = 48 + (i % 3) * 6;
        return {
          x: Math.cos(angle) * dist,
          z: Math.sin(angle) * dist,
          r: 18 + (i % 4) * 5,
          h: 11 + (i % 3) * 4,
          color: i % 2 === 0 ? '#406099' : '#5373ab',
        };
      }),
    []
  );

  const distantBalloons = useMemo(
    () => [
      { x: -15, y: 12, z: -24, geoIdx: 0, scale: 1.05 },
      { x: 13, y: 14, z: -22, geoIdx: 1, scale: 0.95 },
      { x: 9, y: 8, z: -17, geoIdx: 2, scale: 0.85 },
      { x: -10, y: 6, z: -28, geoIdx: 0, scale: 0.72 },
      { x: 1, y: 11, z: -30, geoIdx: 3, scale: 0.68 },
      { x: 19, y: 10, z: -29, geoIdx: 0, scale: 0.78 },
      { x: -21, y: 16, z: -34, geoIdx: 1, scale: 0.9 },
      { x: -5, y: 19, z: -36, geoIdx: 2, scale: 0.82 },
      { x: 22, y: 4, z: -24, geoIdx: 3, scale: 0.48 },
      { x: -24, y: 8, z: -18, geoIdx: 0, scale: 0.76 },
    ],
    []
  );

  useEffect(() => {
    playerPosRef.current.set(0, 0, 4.5);
    playerRotRef.current = Math.PI;
    altitudeRef.current = 0;
    lastReportedAlt.current = 0;
    summitReachedRef.current = false;
    onNearBasketChange(false);
  }, [onNearBasketChange]);

  // Set initial Ride Camera position & target once when hopping into the basket
  useEffect(() => {
    if (!inBasket) return;
    camera.position.set(0, 4.2, 5.8);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 2.2, -3.5);
      controlsRef.current.update();
    }
  }, [inBasket, camera]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    if (distantBalloonsRef.current) {
      distantBalloonsRef.current.children.forEach((b, idx) => {
        b.position.y += Math.sin(t * 0.75 + idx) * 0.004;
      });
    }

    if (inBasket) {
      if (flameRef.current) {
        const flicker = 0.85 + Math.sin(t * 28) * 0.22;
        flameRef.current.scale.set(1, flicker, 1);
      }

      if (altitudeRef.current < 700) {
        const prevWorldY = (altitudeRef.current / 700) * 16;
        altitudeRef.current = Math.min(700, altitudeRef.current + dt * 58);
        const nextWorldY = (altitudeRef.current / 700) * 16;
        const dy = nextWorldY - prevWorldY;

        if (heroBalloonRef.current) {
          heroBalloonRef.current.position.y = nextWorldY;
        }
        camera.position.y += dy;
        if (controlsRef.current) {
          controlsRef.current.target.y += dy;
        }

        const rounded = Math.round(altitudeRef.current);
        if (rounded - lastReportedAlt.current >= 50 || rounded === 700) {
          lastReportedAlt.current = rounded;
          onAltitudeUpdate(rounded);
        }
      } else if (!summitReachedRef.current) {
        summitReachedRef.current = true;
        onReachedSummit();
      }
      return;
    }

    const { dx, dz } = inputRef.current;
    const moving = !isHugging && (Math.abs(dx) > 0.05 || Math.abs(dz) > 0.05);
    isMovingRef.current = moving;

    if (moving) {
      const speed = 3.6 * delta;
      playerPosRef.current.x = THREE.MathUtils.clamp(playerPosRef.current.x + dx * speed, -6.5, 6.5);
      playerPosRef.current.z = THREE.MathUtils.clamp(playerPosRef.current.z + dz * speed, -5.5, 6.0);
      playerRotRef.current = Math.atan2(dx, dz);
    }

    const dist = playerPosRef.current.distanceTo(BASKET_POS);
    const isNear = dist < 2.5;
    if (isNear !== nearRef.current) {
      nearRef.current = isNear;
      onNearBasketChange(isNear);
    }
  });

  return (
    <group>
      {/* SS5 Pastel Sunrise Sky: Periwinkle Blue -> Lavender Pink -> Peach Gold */}
      <SkyDome
        topColor="#5b84d7"
        midColor="#dda3c7"
        horizonColor="#f9c8a2"
        bottomColor="#4164a1"
      />
      <fog attach="fog" args={['#b8c2dc', 28, 76]} />

      <ambientLight intensity={0.88} color="#ffe8d6" />
      <directionalLight position={[14, 12, -20]} intensity={1.15} color="#ffd8a8" castShadow />

      {/* Valley Ground (Cool Dawn Green & Warm Limestone Paths) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[95, 95]} />
        <meshStandardMaterial color="#587b6f" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.015, -1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[6.5, 28]} />
        <meshStandardMaterial color="#d8bfa8" roughness={0.9} />
      </mesh>

      {/* Distant Soft Rolling Blue Mountain Ridges */}
      {mountainRidges.map((m, i) => (
        <mesh key={i} position={[m.x, -1.2, m.z]} scale={[1.4, 0.55, 1.1]}>
          <sphereGeometry args={[m.r, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
          <meshStandardMaterial color={m.color} roughness={0.95} />
        </mesh>
      ))}

      {/* Sculpted Göreme Fairy Chimneys & Tuff Ridges */}
      {valleyFormations.map((vf, idx) => (
        <group key={idx} position={[vf.x, 0, vf.z]}>
          <mesh position={[0, vf.h * 0.35, 0]} castShadow>
            <cylinderGeometry args={[vf.w * 0.38, vf.w, vf.h * 0.75, 9]} />
            <meshStandardMaterial color={vf.color} roughness={0.92} />
          </mesh>
          <mesh position={[0, vf.h * 0.75, 0]} castShadow>
            <dodecahedronGeometry args={[vf.w * 0.42, 0]} />
            <meshStandardMaterial color="#9e8780" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Distant Crisp Striped Balloons */}
      <group ref={distantBalloonsRef}>
        {distantBalloons.map((b, idx) => {
          const tex = skyBalloonTextures[b.geoIdx];
          return (
            <group key={idx} position={[b.x, b.y, b.z]} scale={b.scale}>
              <mesh geometry={balloonGeo}>
                <meshStandardMaterial
                  map={tex.map}
                  emissive="#ff9f43"
                  emissiveMap={tex.emissiveMap}
                  emissiveIntensity={0.85}
                  roughness={0.5}
                />
              </mesh>
              {/* Suspension cables */}
              {[
                [-0.3, -0.3],
                [0.3, -0.3],
                [-0.3, 0.3],
                [0.3, 0.3],
              ].map(([rx, rz], rIdx) => (
                <mesh key={rIdx} position={[rx * 0.6, 2.25, rz * 0.6]}>
                  <cylinderGeometry args={[0.015, 0.015, 0.85, 5]} />
                  <meshStandardMaterial color="#f3d9b1" />
                </mesh>
              ))}
              <mesh position={[0, 1.82, 0]}>
                <boxGeometry args={[0.56, 0.44, 0.56]} />
                <meshStandardMaterial color="#8b5e34" />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* Hero Striped Hot Air Balloon */}
      <group ref={heroBalloonRef} position={[0, 0, -3.5]}>
        {/* Wicker Basket */}
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[1.5, 0.9, 1.3]} />
          <meshStandardMaterial color="#a47148" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.92, 0]}>
          <boxGeometry args={[1.58, 0.1, 1.38]} />
          <meshStandardMaterial color="#8b5e34" roughness={0.85} />
        </mesh>

        {/* Basket Ropes */}
        {[
          [-0.65, -0.55],
          [0.65, -0.55],
          [-0.65, 0.55],
          [0.65, 0.55],
        ].map(([rx, rz], i) => (
          <mesh key={i} position={[rx, 1.8, rz]}>
            <cylinderGeometry args={[0.02, 0.02, 1.9, 6]} />
            <meshStandardMaterial color="#f3d9b1" />
          </mesh>
        ))}

        {/* Overhead Burner + Flickering Orange Flame Cone */}
        <mesh position={[0, 2.55, 0]}>
          <cylinderGeometry args={[0.2, 0.25, 0.18, 10]} />
          <meshStandardMaterial color="#475569" metalness={0.5} />
        </mesh>
        {inBasket && (
          <>
            <mesh ref={flameRef} position={[0, 2.95, 0]}>
              <coneGeometry args={[0.26, 0.75, 10]} />
              <meshBasicMaterial color="#fb923c" />
            </mesh>
            <pointLight position={[0, 2.9, 0]} intensity={2.8} color="#ffb347" distance={10} />
          </>
        )}

        {/* Classic Crisp Striped Balloon Envelope */}
        <mesh geometry={balloonGeo} castShadow>
          <meshStandardMaterial
            map={heroTextures.map}
            emissive="#ff9f43"
            emissiveMap={heroTextures.emissiveMap}
            emissiveIntensity={inBasket ? 1.1 : 0.45}
            roughness={0.48}
          />
        </mesh>

        {/* Avatars inside basket during Ride Mode */}
        {inBasket && (
          <group position={[0, 0.18, 0]}>
            <ChibiPerson variant="him" mode="walk" position={[-0.32, 0, 0]} rotationY={Math.PI} />
            <ChibiPerson variant="her" mode="walk" position={[0.32, 0, 0]} rotationY={Math.PI} />
          </group>
        )}
      </group>

      {/* Free Orbit Ride Camera Mode when inside the basket, FreeLookCamera on ground */}
      {inBasket ? (
        <OrbitControls
          ref={controlsRef}
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
          minDistance={3.8}
          maxDistance={14}
        />
      ) : (
        <>
          <CoupleAvatar
            playerPosRef={playerPosRef}
            playerRotRef={playerRotRef}
            isMovingRef={isMovingRef}
            isCarrying={isCarrying}
            isHugging={isHugging}
          />
          <FreeLookCamera
            followRef={playerPosRef}
            initialOffset={[0, 3.2, 6.2]}
          />
        </>
      )}
    </group>
  );
}
