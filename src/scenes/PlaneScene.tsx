import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { ChibiPerson } from '../components/CoupleAvatar';
import { SkyDome } from '../components/SkyDome';
import { tripData } from '../config/tripData';

interface PlaneSceneProps {
  onDistanceUpdate: (km: number) => void;
  onTriggerMemory: (memoryIndex: number) => void;
  onFlightComplete: () => void;
  paused: boolean;
  windowView: boolean;
}

const SEATS_CAM_POS = new THREE.Vector3(1.25, 1.38, -2.05);
const SEATS_LOOK_AT = new THREE.Vector3(-0.62, 1.02, 0.18);

const WINDOW_CAM_POS = new THREE.Vector3(-1.42, 1.38, -0.1);
const WINDOW_LOOK_AT = new THREE.Vector3(-12, 1.0, -0.2);

export function PlaneScene({
  onDistanceUpdate,
  onTriggerMemory,
  onFlightComplete,
  paused,
  windowView,
}: PlaneSceneProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const cabinRef = useRef<THREE.Group>(null);
  const cloudsRef = useRef<THREE.Group>(null);

  const kmRef = useRef(tripData.flight.distanceKm);
  const triggeredRef = useRef<Set<number>>(new Set());
  const completedRef = useRef(false);
  const lastReportedKm = useRef(tripData.flight.distanceKm);

  const cloudData = useMemo(
    () =>
      Array.from({ length: 20 }, (_, i) => ({
        x: -10 - (i % 4) * 4.5,
        y: -2.5 + (i % 3) * 1.4,
        z: (i - 10) * 4.2,
        scale: 1.4 + (i % 3) * 0.65,
      })),
    []
  );

  useEffect(() => {
    const pos = windowView ? WINDOW_CAM_POS : SEATS_CAM_POS;
    const look = windowView ? WINDOW_LOOK_AT : SEATS_LOOK_AT;
    camera.position.copy(pos);
    if (controlsRef.current) {
      controlsRef.current.target.copy(look);
      controlsRef.current.update();
    }
  }, [camera, windowView]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    if (cabinRef.current) {
      cabinRef.current.position.y = Math.sin(t * 1.5) * 0.015;
      cabinRef.current.rotation.z = Math.sin(t * 0.9) * 0.005;
    }

    if (cloudsRef.current) {
      cloudsRef.current.children.forEach((child, idx) => {
        child.position.z += dt * (3.2 + (idx % 3) * 0.7);
        if (child.position.z > 42) {
          child.position.z = -42;
        }
      });
    }

    if (paused || completedRef.current) return;

    kmRef.current = Math.max(0, kmRef.current - dt * 285);

    if (Math.abs(lastReportedKm.current - kmRef.current) >= 12 || kmRef.current === 0) {
      lastReportedKm.current = Math.round(kmRef.current);
      onDistanceUpdate(lastReportedKm.current);
    }

    tripData.planeMemories.forEach((mem, idx) => {
      if (
        mem.triggerKm !== undefined &&
        kmRef.current <= mem.triggerKm &&
        !triggeredRef.current.has(idx)
      ) {
        triggeredRef.current.add(idx);
        onTriggerMemory(idx);
      }
    });

    if (kmRef.current <= 0 && !completedRef.current) {
      completedRef.current = true;
      onFlightComplete();
    }
  });

  return (
    <group>
      {/* Bright Morning Sky */}
      <SkyDome
        topColor="#5ca8f5"
        midColor="#bce3ff"
        horizonColor="#fff2d6"
        bottomColor="#fde8c8"
      />
      <fog attach="fog" args={['#e2f1ff', 18, 60]} />

      <ambientLight intensity={0.95} color="#fff7ed" />
      <directionalLight position={[-8, 6, -2]} intensity={1.2} color="#fff3d1" />
      <pointLight position={[0.4, 2.3, -1.2]} intensity={1.5} color="#ffedd5" distance={9} />

      {/* Fluffy Sunlit Morning Clouds Outside the Left Window */}
      <group ref={cloudsRef}>
        {cloudData.map((c, i) => (
          <group key={i} position={[c.x, c.y, c.z]} scale={c.scale}>
            <mesh>
              <sphereGeometry args={[0.95, 12, 12]} />
              <meshStandardMaterial color="#ffffff" roughness={0.95} />
            </mesh>
            <mesh position={[0.7, -0.15, 0.25]}>
              <sphereGeometry args={[0.72, 12, 12]} />
              <meshStandardMaterial color="#fffaf0" roughness={0.95} />
            </mesh>
            <mesh position={[-0.65, -0.2, -0.2]}>
              <sphereGeometry args={[0.68, 12, 12]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.95} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Airplane Wing Visible Outside the Window */}
      <group position={[-5.2, 0.4, 0.8]} rotation={[0.04, 0.18, -0.04]}>
        <mesh>
          <boxGeometry args={[7.2, 0.12, 1.8]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.4} metalness={0.2} />
        </mesh>
        {/* Cute Rose-Coral Winglet Tip */}
        <mesh position={[-3.6, 0.28, -0.15]} rotation={[0, 0, 0.35]}>
          <boxGeometry args={[0.14, 0.65, 1.2]} />
          <meshStandardMaterial color="#e07a5f" roughness={0.5} />
        </mesh>
      </group>

      {/* Enclosed Cozy Airplane Cabin Interior */}
      <group ref={cabinRef}>
        {/* Cabin Floor + Aisle Carpet */}
        <mesh position={[0, -0.05, 0]} receiveShadow>
          <boxGeometry args={[6.5, 0.1, 10]} />
          <meshStandardMaterial color="#e6ccb2" roughness={0.9} />
        </mesh>
        <mesh position={[0.75, 0.01, 0]}>
          <boxGeometry args={[1.1, 0.02, 10]} />
          <meshStandardMaterial color="#c44b55" roughness={0.85} />
        </mesh>

        {/* Enclosed Left Cabin Wall with Oval Window Opening */}
        <mesh position={[-1.65, 1.5, -2.9]}>
          <boxGeometry args={[0.25, 3.4, 4.2]} />
          <meshStandardMaterial color="#fff8ef" roughness={0.75} />
        </mesh>
        <mesh position={[-1.65, 1.5, 2.8]}>
          <boxGeometry args={[0.25, 3.4, 4.4]} />
          <meshStandardMaterial color="#fff8ef" roughness={0.75} />
        </mesh>
        <mesh position={[-1.65, 0.32, -0.1]}>
          <boxGeometry args={[0.25, 0.8, 1.5]} />
          <meshStandardMaterial color="#fff8ef" roughness={0.75} />
        </mesh>
        <mesh position={[-1.65, 2.68, -0.1]}>
          <boxGeometry args={[0.25, 1.1, 1.5]} />
          <meshStandardMaterial color="#fff8ef" roughness={0.75} />
        </mesh>

        {/* Right & Front/Back Cabin Bulkheads so no void edges appear */}
        <mesh position={[2.6, 1.5, 0]}>
          <boxGeometry args={[0.25, 3.4, 10]} />
          <meshStandardMaterial color="#fff8ef" roughness={0.8} />
        </mesh>
        <mesh position={[0.5, 1.5, 4.5]}>
          <boxGeometry args={[5.5, 3.4, 0.25]} />
          <meshStandardMaterial color="#f5ebe0" roughness={0.8} />
        </mesh>
        <mesh position={[0.5, 1.5, -4.5]}>
          <boxGeometry args={[5.5, 3.4, 0.25]} />
          <meshStandardMaterial color="#f5ebe0" roughness={0.8} />
        </mesh>
        {/* Ceiling */}
        <mesh position={[0.5, 3.1, 0]}>
          <boxGeometry args={[5.5, 0.2, 10]} />
          <meshStandardMaterial color="#fffaf0" roughness={0.85} />
        </mesh>

        {/* Oval Window Frame */}
        <mesh position={[-1.52, 1.38, -0.1]} rotation={[0, Math.PI / 2, 0]} scale={[1, 1.3, 1]}>
          <torusGeometry args={[0.62, 0.09, 14, 32]} />
          <meshStandardMaterial color="#f3e5d8" roughness={0.5} />
        </mesh>

        {/* Overhead bin */}
        <mesh position={[-1.05, 2.65, 0]}>
          <boxGeometry args={[1.2, 0.65, 9]} />
          <meshStandardMaterial color="#f5ebe0" roughness={0.75} />
        </mesh>

        {/* Two Side-by-Side Window Seats (14A & 14B) facing forward (-Z) */}
        {[-0.88, -0.18].map((seatX, idx) => (
          <group key={idx} position={[seatX, 0, 0.15]}>
            {/* Seat Cushion */}
            <mesh position={[0, 0.35, 0]} castShadow>
              <boxGeometry args={[0.62, 0.16, 0.62]} />
              <meshStandardMaterial color="#5b7c8e" roughness={0.8} />
            </mesh>
            {/* Seat Back (at +Z so they face forward toward -Z & camera!) */}
            <mesh position={[0, 0.85, 0.28]} rotation={[-0.1, 0, 0]} castShadow>
              <boxGeometry args={[0.6, 0.95, 0.14]} />
              <meshStandardMaterial color="#4a6b7c" roughness={0.8} />
            </mesh>
            {/* Cute Blush Pillow */}
            <mesh position={[0, 1.22, 0.2]}>
              <boxGeometry args={[0.38, 0.2, 0.08]} />
              <meshStandardMaterial color="#f9a8d4" roughness={0.65} />
            </mesh>
          </group>
        ))}

        {/* Couple Seated Side by Side Facing Forward (hidden when looking out window) */}
        {!windowView && (
          <>
            <ChibiPerson
              variant="her"
              mode="sit"
              position={[-0.88, 0.22, 0.04]}
              rotationY={Math.PI * 0.92}
            />
            <ChibiPerson
              variant="him"
              mode="sit"
              position={[-0.18, 0.22, 0.04]}
              rotationY={Math.PI * 0.98}
            />
          </>
        )}
      </group>

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={windowView ? 0.5 : 1.6}
        maxDistance={windowView ? 12 : 3.5}
      />
    </group>
  );
}
