import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';

interface ChibiPersonProps {
  variant: 'him' | 'her';
  mode?: 'walk' | 'sit' | 'carry' | 'carried' | 'hug';
  isMoving?: boolean;
  isMovingRef?: React.MutableRefObject<boolean>;
  position?: [number, number, number];
  rotationY?: number;
}

export function ChibiPerson({
  variant,
  mode = 'walk',
  isMoving = false,
  isMovingRef,
  position = [0, 0, 0],
  rotationY = 0,
}: ChibiPersonProps) {
  const rootRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);

  const isHer = variant === 'her';
  const shirtColor = isHer ? '#f9a8d4' : '#e07a5f';
  const collarColor = '#fffaf0';
  const pantsColor = isHer ? '#475569' : '#3d5a80';
  const hairColor = isHer ? '#4a2c1d' : '#2b211b';
  const skinColor = '#ffe4cc';

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const moving = isMovingRef ? isMovingRef.current : isMoving;

    if (rootRef.current) {
      if (mode === 'walk' && moving) {
        rootRef.current.position.y = position[1] + Math.abs(Math.sin(t * 9.5)) * 0.065;
      } else {
        rootRef.current.position.y = position[1] + Math.sin(t * 2.2 + (isHer ? 1 : 0)) * 0.015;
      }
    }

    if (headRef.current) {
      if (mode === 'hug') {
        headRef.current.rotation.z = isHer ? -0.14 : 0.14;
      } else {
        headRef.current.rotation.z = Math.sin(t * 1.9 + (isHer ? 0.8 : 0)) * 0.035;
      }
    }

    if (mode === 'sit') {
      if (leftLegRef.current) leftLegRef.current.rotation.x = -Math.PI / 2.2;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -Math.PI / 2.2;
      if (leftArmRef.current) leftArmRef.current.rotation.set(-0.45, 0, 0);
      if (rightArmRef.current) rightArmRef.current.rotation.set(-0.45, 0, 0);
      return;
    }

    if (mode === 'carried') {
      // Legs tucked up & arms wrapped around his neck while facing him
      if (leftLegRef.current) leftLegRef.current.rotation.x = -Math.PI / 2.1;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -Math.PI / 2.1;
      if (leftArmRef.current) leftArmRef.current.rotation.set(-1.5, 0, 0.22);
      if (rightArmRef.current) rightArmRef.current.rotation.set(-1.5, 0, -0.22);
      return;
    }

    if (mode === 'hug') {
      if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, 0, 0.25);
      if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, 0, 0.25);
      // Wrap arms gently around each other
      const armPitch = isHer ? -1.45 : -1.25;
      if (leftArmRef.current) leftArmRef.current.rotation.set(armPitch, 0, 0.35);
      if (rightArmRef.current) rightArmRef.current.rotation.set(armPitch, 0, -0.35);
      return;
    }

    const swing = moving ? Math.sin(t * 9.5) * 0.55 : 0;
    if (leftLegRef.current) leftLegRef.current.rotation.x = THREE.MathUtils.lerp(leftLegRef.current.rotation.x, swing, 0.22);
    if (rightLegRef.current) rightLegRef.current.rotation.x = THREE.MathUtils.lerp(rightLegRef.current.rotation.x, -swing, 0.22);

    if (mode === 'carry') {
      if (leftArmRef.current) leftArmRef.current.rotation.set(-1.15, 0, -0.18);
      if (rightArmRef.current) rightArmRef.current.rotation.set(-1.15, 0, 0.18);
      return;
    }

    if (leftArmRef.current) {
      leftArmRef.current.rotation.z = 0;
      leftArmRef.current.rotation.x = THREE.MathUtils.lerp(leftArmRef.current.rotation.x, -swing * 0.7, 0.22);
    }
    if (rightArmRef.current) {
      rightArmRef.current.rotation.z = 0;
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, swing * 0.7, 0.22);
    }
  });

  return (
    <group ref={rootRef} position={position} rotation={[0, rotationY, 0]} scale={isHer ? 0.94 : 1}>
      {/* Legs */}
      <group ref={leftLegRef} position={[-0.11, 0.34, 0]}>
        <mesh position={[0, -0.17, 0]} castShadow>
          <capsuleGeometry args={[0.072, 0.18, 8, 12]} />
          <meshStandardMaterial color={pantsColor} roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.32, 0.04]} castShadow>
          <capsuleGeometry args={[0.065, 0.07, 6, 10]} />
          <meshStandardMaterial color="#fffaf0" roughness={0.6} />
        </mesh>
      </group>

      <group ref={rightLegRef} position={[0.11, 0.34, 0]}>
        <mesh position={[0, -0.17, 0]} castShadow>
          <capsuleGeometry args={[0.072, 0.18, 8, 12]} />
          <meshStandardMaterial color={pantsColor} roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.32, 0.04]} castShadow>
          <capsuleGeometry args={[0.065, 0.07, 6, 10]} />
          <meshStandardMaterial color="#fffaf0" roughness={0.6} />
        </mesh>
      </group>

      {/* Torso */}
      <mesh position={[0, 0.63, 0]} castShadow>
        <capsuleGeometry args={[0.21, 0.25, 10, 16]} />
        <meshStandardMaterial color={shirtColor} roughness={0.75} />
      </mesh>
      {/* Cute Peter-Pan / Crew Collar */}
      <mesh position={[0, 0.83, 0.04]} rotation={[0.2, 0, 0]}>
        <torusGeometry args={[0.13, 0.032, 8, 16]} />
        <meshStandardMaterial color={collarColor} roughness={0.6} />
      </mesh>

      {/* Dress Pleats / Sweater Trim */}
      {isHer ? (
        <mesh position={[0, 0.43, 0]} castShadow>
          <coneGeometry args={[0.29, 0.27, 18]} />
          <meshStandardMaterial color="#fff1f2" roughness={0.75} />
        </mesh>
      ) : (
        <mesh position={[0, 0.45, 0]} castShadow>
          <cylinderGeometry args={[0.215, 0.22, 0.08, 16]} />
          <meshStandardMaterial color="#f4a261" roughness={0.8} />
        </mesh>
      )}

      {/* Arms */}
      <group ref={leftArmRef} position={[-0.26, 0.75, 0]}>
        <mesh position={[0, -0.13, 0]} castShadow>
          <capsuleGeometry args={[0.062, 0.18, 8, 12]} />
          <meshStandardMaterial color={shirtColor} roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.27, 0]}>
          <sphereGeometry args={[0.062, 12, 12]} />
          <meshStandardMaterial color={skinColor} roughness={0.6} />
        </mesh>
      </group>

      <group ref={rightArmRef} position={[0.26, 0.75, 0]}>
        <mesh position={[0, -0.13, 0]} castShadow>
          <capsuleGeometry args={[0.062, 0.18, 8, 12]} />
          <meshStandardMaterial color={shirtColor} roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.27, 0]}>
          <sphereGeometry args={[0.062, 12, 12]} />
          <meshStandardMaterial color={skinColor} roughness={0.6} />
        </mesh>
      </group>

      {/* Head */}
      <group ref={headRef} position={[0, 1.12, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.29, 24, 24]} />
          <meshStandardMaterial color={skinColor} roughness={0.65} />
        </mesh>

        {/* Cute Ears */}
        <mesh position={[-0.27, -0.02, 0]}>
          <sphereGeometry args={[0.06, 10, 10]} />
          <meshStandardMaterial color={skinColor} roughness={0.65} />
        </mesh>
        <mesh position={[0.27, -0.02, 0]}>
          <sphereGeometry args={[0.06, 10, 10]} />
          <meshStandardMaterial color={skinColor} roughness={0.65} />
        </mesh>

        {/* Glossy Eyes + Sparkle */}
        {[-0.095, 0.095].map((ex, idx) => (
          <group key={idx} position={[ex, 0.01, 0.255]}>
            <mesh>
              <sphereGeometry args={[0.04, 12, 12]} />
              <meshStandardMaterial color="#1f2740" roughness={0.2} />
            </mesh>
            <mesh position={[0.013, 0.015, 0.032]}>
              <sphereGeometry args={[0.014, 8, 8]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
          </group>
        ))}

        {/* Rosy Blush Ovals */}
        <mesh position={[-0.17, -0.06, 0.22]} scale={[1.3, 0.85, 0.6]}>
          <sphereGeometry args={[0.038, 10, 10]} />
          <meshStandardMaterial color="#fb7185" transparent opacity={0.55} />
        </mesh>
        <mesh position={[0.17, -0.06, 0.22]} scale={[1.3, 0.85, 0.6]}>
          <sphereGeometry args={[0.038, 10, 10]} />
          <meshStandardMaterial color="#fb7185" transparent opacity={0.55} />
        </mesh>

        {/* Cute Tiny Smile */}
        <mesh position={[0, -0.075, 0.27]} rotation={[0.2, 0, Math.PI]}>
          <torusGeometry args={[0.032, 0.008, 8, 14, Math.PI]} />
          <meshBasicMaterial color="#9f4d4d" />
        </mesh>

        {/* Hair Cap */}
        <mesh position={[0, 0.07, -0.03]} castShadow>
          <sphereGeometry args={[0.305, 20, 20, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
          <meshStandardMaterial color={hairColor} roughness={0.85} />
        </mesh>

        {/* Soft Bangs */}
        <mesh position={[-0.1, 0.17, 0.21]} rotation={[0.3, 0.2, 0.2]}>
          <sphereGeometry args={[0.1, 10, 10]} />
          <meshStandardMaterial color={hairColor} roughness={0.85} />
        </mesh>
        <mesh position={[0.1, 0.17, 0.21]} rotation={[0.3, -0.2, -0.2]}>
          <sphereGeometry args={[0.1, 10, 10]} />
          <meshStandardMaterial color={hairColor} roughness={0.85} />
        </mesh>

        {isHer ? (
          <>
            {/* Flowing Back Hair */}
            <mesh position={[0, -0.15, -0.16]} castShadow>
              <capsuleGeometry args={[0.24, 0.3, 10, 14]} />
              <meshStandardMaterial color={hairColor} roughness={0.85} />
            </mesh>
            {/* Side hair locks */}
            <mesh position={[-0.22, -0.08, 0.06]} rotation={[0, 0, 0.15]}>
              <capsuleGeometry args={[0.065, 0.16, 8, 10]} />
              <meshStandardMaterial color={hairColor} roughness={0.85} />
            </mesh>
            <mesh position={[0.22, -0.08, 0.06]} rotation={[0, 0, -0.15]}>
              <capsuleGeometry args={[0.065, 0.16, 8, 10]} />
              <meshStandardMaterial color={hairColor} roughness={0.85} />
            </mesh>
            {/* Cute Pastel Bow */}
            <group position={[0.18, 0.23, 0.08]} rotation={[0.2, 0.2, -0.35]}>
              <mesh position={[-0.045, 0, 0]}>
                <coneGeometry args={[0.045, 0.08, 6]} />
                <meshStandardMaterial color="#f43f5e" roughness={0.4} />
              </mesh>
              <mesh position={[0.045, 0, 0]} rotation={[0, 0, Math.PI]}>
                <coneGeometry args={[0.045, 0.08, 6]} />
                <meshStandardMaterial color="#f43f5e" roughness={0.4} />
              </mesh>
              <mesh>
                <sphereGeometry args={[0.025, 8, 8]} />
                <meshStandardMaterial color="#ffe4e6" />
              </mesh>
            </group>
          </>
        ) : (
          /* Cute fluffy hair tuft */
          <mesh position={[0.04, 0.27, 0.11]} rotation={[0.2, 0, -0.2]}>
            <sphereGeometry args={[0.11, 10, 10]} />
            <meshStandardMaterial color={hairColor} roughness={0.85} />
          </mesh>
        )}
      </group>
    </group>
  );
}

interface CoupleAvatarProps {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  playerRotRef: React.MutableRefObject<number>;
  isMovingRef: React.MutableRefObject<boolean>;
  mode?: 'walk' | 'sit';
  isCarrying?: boolean;
  isHugging?: boolean;
  seatedPositions?: {
    him: [number, number, number];
    himRot: number;
    her: [number, number, number];
    herRot: number;
  };
}

export function CoupleAvatar({
  playerPosRef,
  playerRotRef,
  isMovingRef,
  mode = 'walk',
  isCarrying = false,
  isHugging = false,
  seatedPositions,
}: CoupleAvatarProps) {
  const himGroupRef = useRef<THREE.Group>(null);
  const herGroupRef = useRef<THREE.Group>(null);
  const hugHeartsRef = useRef<THREE.Group>(null);
  const herPos = useRef(new THREE.Vector3(0.68, 0, 3.2));

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    if (mode === 'sit' && seatedPositions) {
      if (himGroupRef.current) {
        himGroupRef.current.position.set(...seatedPositions.him);
        himGroupRef.current.rotation.set(0, seatedPositions.himRot, 0);
      }
      if (herGroupRef.current) {
        herGroupRef.current.position.set(...seatedPositions.her);
        herGroupRef.current.rotation.set(0, seatedPositions.herRot, 0);
      }
      return;
    }

    const p = playerPosRef.current;
    const rot = playerRotRef.current;

    if (himGroupRef.current) {
      himGroupRef.current.position.copy(p);
      himGroupRef.current.rotation.set(0, rot, 0);
    }

    if (herGroupRef.current) {
      if (isCarrying) {
        // Locked directly in front of him (zero lerp lag = no clipping!) facing toward him
        const bob = isMovingRef.current ? Math.abs(Math.sin(t * 9.5)) * 0.05 : Math.sin(t * 2.2) * 0.015;
        herPos.current.set(
          p.x + Math.sin(rot) * 0.48,
          p.y + 0.24 + bob,
          p.z + Math.cos(rot) * 0.48
        );
        herGroupRef.current.position.copy(herPos.current);
        herGroupRef.current.rotation.set(0, rot + Math.PI, 0);
        return;
      }

      if (isHugging) {
        // Face-to-face close embrace right in front of him
        const targetX = p.x + Math.sin(rot) * 0.44;
        const targetZ = p.z + Math.cos(rot) * 0.44;
        herPos.current.x = THREE.MathUtils.lerp(herPos.current.x, targetX, 0.25);
        herPos.current.y = THREE.MathUtils.lerp(herPos.current.y, p.y, 0.25);
        herPos.current.z = THREE.MathUtils.lerp(herPos.current.z, targetZ, 0.25);
        herGroupRef.current.position.copy(herPos.current);
        herGroupRef.current.rotation.set(0, rot + Math.PI, 0);

        if (hugHeartsRef.current) {
          hugHeartsRef.current.position.set(
            p.x + Math.sin(rot) * 0.22,
            p.y + 1.65 + Math.sin(t * 3) * 0.08,
            p.z + Math.cos(rot) * 0.22
          );
          hugHeartsRef.current.rotation.y = t * 1.2;
        }
        return;
      }

      const offsetAngle = rot + Math.PI / 2;
      const targetX = p.x + Math.sin(offsetAngle) * 0.66;
      const targetZ = p.z + Math.cos(offsetAngle) * 0.66;
      herPos.current.x = THREE.MathUtils.lerp(herPos.current.x, targetX, 0.14);
      herPos.current.y = THREE.MathUtils.lerp(herPos.current.y, p.y, 0.14);
      herPos.current.z = THREE.MathUtils.lerp(herPos.current.z, targetZ, 0.14);
      herGroupRef.current.position.copy(herPos.current);
      herGroupRef.current.rotation.set(
        0,
        THREE.MathUtils.lerp(herGroupRef.current.rotation.y, rot, 0.14),
        0
      );
    }
  });

  const himMode = mode === 'sit' ? 'sit' : isCarrying ? 'carry' : isHugging ? 'hug' : 'walk';
  const herMode = mode === 'sit' ? 'sit' : isCarrying ? 'carried' : isHugging ? 'hug' : 'walk';

  return (
    <group>
      <group ref={himGroupRef}>
        <ChibiPerson variant="him" mode={himMode} isMovingRef={isMovingRef} />
      </group>
      <group ref={herGroupRef}>
        <ChibiPerson variant="her" mode={herMode} isMovingRef={isMovingRef} />
      </group>

      {isHugging && (
        <group ref={hugHeartsRef}>
          {[
            [-0.18, 0.05, 0],
            [0, 0.22, 0.08],
            [0.18, 0.08, -0.05],
          ].map(([hx, hy, hz], i) => (
            <mesh key={i} position={[hx, hy, hz]} scale={0.75}>
              <octahedronGeometry args={[0.09, 0]} />
              <meshStandardMaterial color="#f43f5e" emissive="#fb7185" emissiveIntensity={0.8} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
