import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

interface FreeLookCameraProps {
  /** Dynamic position to follow (e.g. playerPosRef) */
  followRef?: React.MutableRefObject<THREE.Vector3>;
  /** Optional vertical offset above followRef */
  targetYOffset?: number;
  /** Optional fixed target override (e.g. when seated at cafe or swinging) */
  fixedTarget?: [number, number, number] | null;
  /** Initial camera offset from target on mount */
  initialOffset?: [number, number, number];
  minDistance?: number;
  maxDistance?: number;
  maxPolarAngle?: number;
}

export function FreeLookCamera({
  followRef,
  targetYOffset = 1.0,
  fixedTarget = null,
  initialOffset = [0, 3.6, 6.2],
  minDistance = 2.8,
  maxDistance = 16,
  maxPolarAngle = Math.PI * 0.47,
}: FreeLookCameraProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const prevFollow = useRef<THREE.Vector3 | null>(null);
  const fixedVec = useRef(new THREE.Vector3());

  useEffect(() => {
    const base = fixedTarget
      ? new THREE.Vector3(...fixedTarget)
      : followRef
        ? new THREE.Vector3(
            followRef.current.x,
            followRef.current.y + targetYOffset,
            followRef.current.z
          )
        : new THREE.Vector3(0, targetYOffset, 0);

    camera.position.set(
      base.x + initialOffset[0],
      base.y + initialOffset[1],
      base.z + initialOffset[2]
    );

    if (controlsRef.current) {
      controlsRef.current.target.copy(base);
      controlsRef.current.update();
    }

    if (followRef) {
      prevFollow.current = followRef.current.clone();
    }
    // Only run on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (fixedTarget) {
      fixedVec.current.set(...fixedTarget);
      const delta = fixedVec.current.clone().sub(controls.target).multiplyScalar(0.08);
      controls.target.add(delta);
      camera.position.add(delta);
      if (followRef) {
        prevFollow.current = followRef.current.clone();
      }
      return;
    }

    if (followRef) {
      if (!prevFollow.current) {
        prevFollow.current = followRef.current.clone();
      }
      const dx = followRef.current.x - prevFollow.current.x;
      const dy = followRef.current.y - prevFollow.current.y;
      const dz = followRef.current.z - prevFollow.current.z;

      if (Math.abs(dx) > 1e-5 || Math.abs(dy) > 1e-5 || Math.abs(dz) > 1e-5) {
        controls.target.x += dx;
        controls.target.y += dy;
        controls.target.z += dz;
        camera.position.x += dx;
        camera.position.y += dy;
        camera.position.z += dz;
        prevFollow.current.copy(followRef.current);
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minDistance={minDistance}
      maxDistance={maxDistance}
      maxPolarAngle={maxPolarAngle}
    />
  );
}
