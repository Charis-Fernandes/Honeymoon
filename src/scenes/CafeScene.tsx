import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { CoupleAvatar } from '../components/CoupleAvatar';
import type { MovementInput } from '../components/ControlsHUD';
import { FreeLookCamera } from '../components/FreeLookCamera';
import { SkyDome } from '../components/SkyDome';

interface CafeSceneProps {
  inputRef: React.MutableRefObject<MovementInput>;
  isSeated: boolean;
  isCarrying: boolean;
  isHugging: boolean;
  onNearTableChange: (near: boolean) => void;
}

const TABLE_POS = new THREE.Vector3(0, 0, -2.5);

export function CafeScene({ inputRef, isSeated, isCarrying, isHugging, onNearTableChange }: CafeSceneProps) {
  const playerPosRef = useRef(new THREE.Vector3(0, 0, 3.2));
  const playerRotRef = useRef(Math.PI);
  const isMovingRef = useRef(false);
  const nearRef = useRef(false);

  const stringBulbs = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => {
        const x = -4 + i * 1.0;
        const y = 3.15 - Math.cos((i - 4) * 0.35) * 0.22;
        return [x, y, -2.2] as [number, number, number];
      }),
    []
  );

  useEffect(() => {
    playerPosRef.current.set(0, 0, 3.2);
    playerRotRef.current = Math.PI;
    onNearTableChange(false);
  }, [onNearTableChange]);

  useFrame((_, delta) => {
    if (isSeated) {
      isMovingRef.current = false;
      return;
    }

    const { dx, dz } = inputRef.current;
    const moving = !isHugging && (Math.abs(dx) > 0.05 || Math.abs(dz) > 0.05);
    isMovingRef.current = moving;

    if (moving) {
      const speed = 3.5 * delta;
      playerPosRef.current.x = THREE.MathUtils.clamp(playerPosRef.current.x + dx * speed, -4.4, 4.4);
      playerPosRef.current.z = THREE.MathUtils.clamp(playerPosRef.current.z + dz * speed, -4.2, 4.4);
      playerRotRef.current = Math.atan2(dx, dz);
    }

    const dist = playerPosRef.current.distanceTo(TABLE_POS);
    const isNear = dist < 2.5;
    if (isNear !== nearRef.current) {
      nearRef.current = isNear;
      onNearTableChange(isNear);
    }
  });

  return (
    <group>
      {/* Warm Golden-Hour / Afternoon Bosphorus Sky */}
      <SkyDome
        topColor="#72a8e8"
        midColor="#f5c6d6"
        horizonColor="#ffe0b5"
        bottomColor="#fcd5a5"
      />
      <fog attach="fog" args={['#fce0c5', 16, 42]} />

      <ambientLight intensity={0.9} color="#fff7ed" />
      <directionalLight position={[6, 10, 5]} intensity={1.15} color="#fff0c2" castShadow />
      <pointLight position={[0, 2.5, -2.5]} intensity={1.4} color="#fde68a" distance={10} />

      {/* Warm Cream-Sandstone Patio Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#f2e2ce" roughness={0.85} />
      </mesh>
      {/* Terracotta Mosaic Medallion */}
      <mesh position={[0, 0.01, -2.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[2.3, 32]} />
        <meshStandardMaterial color="#e7c3a8" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.015, -2.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <ringGeometry args={[2.15, 2.45, 32]} />
        <meshStandardMaterial color="#d97757" roughness={0.75} />
      </mesh>

      {/* Sparkling Afternoon Bosphorus Water */}
      <mesh position={[0, -0.4, -16]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[52, 22]} />
        <meshStandardMaterial color="#4ea8de" roughness={0.25} metalness={0.2} />
      </mesh>

      {/* Distant Warm Hillside Silhouette */}
      <mesh position={[-10, 0.8, -26]}>
        <coneGeometry args={[12, 4.5, 6]} />
        <meshStandardMaterial color="#c9a9b8" roughness={0.95} />
      </mesh>
      <mesh position={[12, 1.0, -28]}>
        <coneGeometry args={[14, 5.2, 6]} />
        <meshStandardMaterial color="#b89cb2" roughness={0.95} />
      </mesh>

      {/* Cream Stone Terrace Railing */}
      <mesh position={[0, 0.5, -5.2]} castShadow>
        <boxGeometry args={[11.2, 1.0, 0.35]} />
        <meshStandardMaterial color="#fff8ef" roughness={0.85} />
      </mesh>
      {/* Terracotta Flower Planters on Railing */}
      {[-3.6, 0, 3.6].map((px) => (
        <group key={px} position={[px, 1.12, -5.2]}>
          <mesh>
            <boxGeometry args={[1.1, 0.28, 0.38]} />
            <meshStandardMaterial color="#d97757" roughness={0.8} />
          </mesh>
          {[-0.3, 0, 0.3].map((fx, idx) => (
            <mesh key={idx} position={[fx, 0.22, 0]}>
              <sphereGeometry args={[0.14, 8, 8]} />
              <meshStandardMaterial color={idx === 1 ? '#fb7185' : '#f472b6'} roughness={0.7} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Wooden Pergola + Cute Striped Awning + Warm String Bulbs */}
      {[-4.2, 4.2].map((x) => (
        <mesh key={x} position={[x, 1.75, -2.2]} castShadow>
          <cylinderGeometry args={[0.09, 0.11, 3.5, 10]} />
          <meshStandardMaterial color="#8d5524" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 3.45, -2.2]}>
        <boxGeometry args={[8.8, 0.12, 0.12]} />
        <meshStandardMaterial color="#8d5524" roughness={0.85} />
      </mesh>

      {/* Striped Awning Slats */}
      {Array.from({ length: 11 }, (_, i) => (
        <mesh key={i} position={[-4 + i * 0.8, 3.52, -2.8]} rotation={[0.18, 0, 0]}>
          <boxGeometry args={[0.78, 0.06, 2.2]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#e07a5f' : '#fffaf0'} roughness={0.75} />
        </mesh>
      ))}

      {stringBulbs.map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <sphereGeometry args={[0.075, 10, 10]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive="#fde047"
            emissiveIntensity={1.6}
          />
        </mesh>
      ))}

      {/* Hero Café Table + Two Opposite Cushioned Chairs */}
      <group position={[0, 0, -2.5]}>
        {/* Table */}
        <mesh position={[0, 0.72, 0]} castShadow>
          <cylinderGeometry args={[0.8, 0.8, 0.08, 28]} />
          <meshStandardMaterial color="#b4653d" roughness={0.55} />
        </mesh>
        {/* Lace Table Runner */}
        <mesh position={[0, 0.765, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.52, 24]} />
          <meshStandardMaterial color="#fffaf0" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.36, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.15, 0.72, 12]} />
          <meshStandardMaterial color="#6d3b22" roughness={0.8} />
        </mesh>

        {/* Left & Right Chairs (Opposite each other) */}
        {[-1.08, 1.08].map((cx, idx) => (
          <group key={cx} position={[cx, 0, 0]} rotation={[0, idx === 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
            <mesh position={[0, 0.42, 0]} castShadow>
              <cylinderGeometry args={[0.3, 0.3, 0.08, 16]} />
              <meshStandardMaterial color="#8d5524" roughness={0.7} />
            </mesh>
            {/* Blush Cushion */}
            <mesh position={[0, 0.47, 0]}>
              <cylinderGeometry args={[0.26, 0.27, 0.05, 16]} />
              <meshStandardMaterial color="#fbcfe8" roughness={0.85} />
            </mesh>
            {/* Chair Back */}
            <mesh position={[0, 0.76, -0.24]} castShadow>
              <boxGeometry args={[0.42, 0.52, 0.06]} />
              <meshStandardMaterial color="#8d5524" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.21, 0]}>
              <cylinderGeometry args={[0.05, 0.05, 0.42, 8]} />
              <meshStandardMaterial color="#6d3b22" />
            </mesh>
          </group>
        ))}

        {/* Two Tulip-Shaped Turkish Tea Glasses (çay) placed opposite each other */}
        {[-0.3, 0.3].map((tx, idx) => (
          <group key={idx} position={[tx, 0.78, 0.14]}>
            <mesh>
              <cylinderGeometry args={[0.11, 0.09, 0.02, 16]} />
              <meshStandardMaterial color="#fffaf0" />
            </mesh>
            <mesh position={[0, 0.09, 0]}>
              <cylinderGeometry args={[0.058, 0.045, 0.16, 14]} />
              <meshStandardMaterial color="#dc2626" transparent opacity={0.9} roughness={0.15} />
            </mesh>
          </group>
        ))}

        {/* Plate of Pistachio Baklava in Center */}
        <group position={[0, 0.78, -0.14]}>
          <mesh>
            <cylinderGeometry args={[0.2, 0.17, 0.025, 18]} />
            <meshStandardMaterial color="#fffaf0" />
          </mesh>
          <mesh position={[-0.06, 0.035, 0]}>
            <boxGeometry args={[0.09, 0.055, 0.09]} />
            <meshStandardMaterial color="#e09f3e" />
          </mesh>
          <mesh position={[0.06, 0.035, 0.02]}>
            <boxGeometry args={[0.09, 0.055, 0.09]} />
            <meshStandardMaterial color="#84cc16" />
          </mesh>
          <mesh position={[0, 0.035, -0.06]}>
            <boxGeometry args={[0.09, 0.055, 0.09]} />
            <meshStandardMaterial color="#d97706" />
          </mesh>
        </group>
      </group>

      {/* Couple walks together, and sits OPPOSITE each other when seated! */}
      <CoupleAvatar
        playerPosRef={playerPosRef}
        playerRotRef={playerRotRef}
        isMovingRef={isMovingRef}
        mode={isSeated ? 'sit' : 'walk'}
        isCarrying={!isSeated && isCarrying}
        isHugging={!isSeated && isHugging}
        seatedPositions={{
          him: [-1.05, 0.24, -2.5],
          himRot: Math.PI / 2,
          her: [1.05, 0.24, -2.5],
          herRot: -Math.PI / 2,
        }}
      />
      <FreeLookCamera
        followRef={playerPosRef}
        fixedTarget={isSeated ? [0, 0.98, -2.5] : null}
        initialOffset={[0, 3.2, 5.8]}
      />
    </group>
  );
}
