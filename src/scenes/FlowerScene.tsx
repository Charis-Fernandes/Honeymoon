import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ChibiPerson, CoupleAvatar } from '../components/CoupleAvatar';
import type { MovementInput } from '../components/ControlsHUD';
import { FreeLookCamera } from '../components/FreeLookCamera';
import { SkyDome } from '../components/SkyDome';

export type FlowerSpot = 'isparta' | 'konya' | null;

interface FlowerSceneProps {
  inputRef: React.MutableRefObject<MovementInput>;
  isSwinging: boolean;
  isCarrying: boolean;
  isHugging: boolean;
  onNearSpotChange: (spot: FlowerSpot) => void;
}

const ISPARTA_CAFE_POS = new THREE.Vector3(-4.5, 0, -2.5);
const KONYA_SIGN_POS = new THREE.Vector3(4.5, 0, -2.5);

export function FlowerScene({ inputRef, isSwinging, isCarrying, isHugging, onNearSpotChange }: FlowerSceneProps) {
  const playerPosRef = useRef(new THREE.Vector3(0, 0, 5.2));
  const playerRotRef = useRef(Math.PI);
  const isMovingRef = useRef(false);
  const nearSpotRef = useRef<FlowerSpot>(null);
  const swingRef = useRef<THREE.Group>(null);
  const pusherRef = useRef<THREE.Group>(null);

  const lavBaseRef = useRef<THREE.InstancedMesh>(null);
  const lavStemRef = useRef<THREE.InstancedMesh>(null);
  const lavFloretRef = useRef<THREE.InstancedMesh>(null);

  const tulipStemRef = useRef<THREE.InstancedMesh>(null);
  const tulipLeafRef = useRef<THREE.InstancedMesh>(null);
  const tulipBloomRef = useRef<THREE.InstancedMesh>(null);

  // Sculpted cup-shaped Tulip petal geometry
  const tulipCupGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.065, 0.025),
      new THREE.Vector2(0.11, 0.09),
      new THREE.Vector2(0.115, 0.17),
      new THREE.Vector2(0.095, 0.24),
      new THREE.Vector2(0.07, 0.23),
      new THREE.Vector2(0.05, 0.12),
      new THREE.Vector2(0.0, 0.06),
    ];
    return new THREE.LatheGeometry(pts, 12);
  }, []);

  // Curved tulip leaf geometry
  const tulipLeafGeo = useMemo(() => {
    const geo = new THREE.ConeGeometry(0.055, 0.28, 5);
    geo.scale(0.45, 1, 1.2);
    return geo;
  }, []);

  // Lavender bushes arranged in rows (Isparta)
  const lavenderBushes = useMemo(() => {
    const pts: Array<{ x: number; z: number; scale: number; rot: number }> = [];
    for (let row = -8; row <= 4; row += 1.1) {
      for (let col = -8.4; col <= -1.7; col += 0.72) {
        // Leave clearing around Lavanta Garden Cafe & Swing
        if (Math.hypot(col - -4.5, row - -2.5) < 1.8) continue;
        pts.push({
          x: col + Math.sin(row * 3 + col) * 0.06,
          z: row + Math.cos(col * 3 + row) * 0.06,
          scale: 0.85 + Math.abs(Math.sin(row * col)) * 0.35,
          rot: (row + col) * 0.9,
        });
      }
    }
    return pts;
  }, []);

  // 4 stems per lavender bush, 3 floret beads per stem
  const totalLavStems = lavenderBushes.length * 4;
  const totalLavFlorets = lavenderBushes.length * 4 * 3;

  // Tulips arranged in rows (Konya)
  const tulipData = useMemo(() => {
    const palette = [
      new THREE.Color('#e11d48'), // Cherry red
      new THREE.Color('#fb7185'), // Coral rose
      new THREE.Color('#f472b6'), // Pastel pink
      new THREE.Color('#facc15'), // Sunny yellow
      new THREE.Color('#fff1f2'), // Cream blush
    ];
    const pts: Array<{ x: number; z: number; scale: number; color: THREE.Color }> = [];
    let idx = 0;
    for (let row = -8; row <= 4.2; row += 0.88) {
      for (let col = 1.65; col <= 8.5; col += 0.56) {
        if (Math.hypot(col - 4.5, row - -2.5) < 1.35) continue;
        const band = Math.floor((col - 1.65) / 1.4) % palette.length;
        pts.push({
          x: col + Math.sin(idx * 1.7) * 0.05,
          z: row + Math.cos(idx * 1.3) * 0.05,
          scale: 0.88 + (idx % 4) * 0.08,
          color: palette[band],
        });
        idx++;
      }
    }
    return pts;
  }, []);

  // Memoize InstancedMesh args so R3F never recreates the meshes on re-render (e.g. when toggling Swing Her)
  const lavBaseArgs = useMemo<[undefined, undefined, number]>(
    () => [undefined, undefined, lavenderBushes.length],
    [lavenderBushes.length]
  );
  const lavStemArgs = useMemo<[undefined, undefined, number]>(
    () => [undefined, undefined, totalLavStems],
    [totalLavStems]
  );
  const lavFloretArgs = useMemo<[undefined, undefined, number]>(
    () => [undefined, undefined, totalLavFlorets],
    [totalLavFlorets]
  );
  const tulipStemArgs = useMemo<[undefined, undefined, number]>(
    () => [undefined, undefined, tulipData.length],
    [tulipData.length]
  );
  const tulipLeafArgs = useMemo<[THREE.BufferGeometry, undefined, number]>(
    () => [tulipLeafGeo, undefined, tulipData.length * 2],
    [tulipLeafGeo, tulipData.length]
  );
  const tulipBloomArgs = useMemo<[THREE.BufferGeometry, undefined, number]>(
    () => [tulipCupGeo, undefined, tulipData.length],
    [tulipCupGeo, tulipData.length]
  );

  useEffect(() => {
    const dummy = new THREE.Object3D();
    const lavColors = [
      new THREE.Color('#a78bfa'),
      new THREE.Color('#c084fc'),
      new THREE.Color('#8b5cf6'),
      new THREE.Color('#b794f4'),
    ];

    if (lavBaseRef.current && lavStemRef.current && lavFloretRef.current) {
      let stemIdx = 0;
      let floretIdx = 0;

      lavenderBushes.forEach((b, i) => {
        // Lush green base cushion
        dummy.position.set(b.x, 0.09 * b.scale, b.z);
        dummy.rotation.set(0, b.rot, 0);
        dummy.scale.set(1.15 * b.scale, 0.6 * b.scale, 1.15 * b.scale);
        dummy.updateMatrix();
        lavBaseRef.current!.setMatrixAt(i, dummy.matrix);

        // 4 radiating stems + tiered lavender florets
        const stemOffsets = [
          [-0.08, -0.06, -0.18, 0.14],
          [0.08, -0.05, 0.18, 0.12],
          [-0.05, 0.08, -0.12, -0.16],
          [0.06, 0.07, 0.14, -0.18],
        ];

        stemOffsets.forEach(([ox, oz, rz, rx], sIdx) => {
          const sx = b.x + ox * b.scale;
          const sz = b.z + oz * b.scale;
          dummy.position.set(sx, 0.28 * b.scale, sz);
          dummy.rotation.set(rx, 0, rz);
          dummy.scale.set(b.scale, b.scale, b.scale);
          dummy.updateMatrix();
          lavStemRef.current!.setMatrixAt(stemIdx++, dummy.matrix);

          // 3 tiny overlapping flower buds per stem tip
          for (let f = 0; f < 3; f++) {
            const h = (0.38 + f * 0.075) * b.scale;
            dummy.position.set(
              sx - Math.sin(rz) * h * 0.35,
              h,
              sz + Math.sin(rx) * h * 0.35
            );
            dummy.rotation.set(rx, f * 0.7, rz);
            const fs = (1 - f * 0.15) * b.scale;
            dummy.scale.set(fs, fs * 1.35, fs);
            dummy.updateMatrix();
            lavFloretRef.current!.setMatrixAt(floretIdx, dummy.matrix);
            lavFloretRef.current!.setColorAt(
              floretIdx,
              lavColors[(i + sIdx + f) % lavColors.length]
            );
            floretIdx++;
          }
        });
      });

      lavBaseRef.current.instanceMatrix.needsUpdate = true;
      lavStemRef.current.instanceMatrix.needsUpdate = true;
      lavFloretRef.current.instanceMatrix.needsUpdate = true;
      if (lavFloretRef.current.instanceColor) {
        lavFloretRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (tulipStemRef.current && tulipLeafRef.current && tulipBloomRef.current) {
      tulipData.forEach((p, i) => {
        // Stem
        dummy.position.set(p.x, 0.18 * p.scale, p.z);
        dummy.rotation.set(0, i * 0.6, 0);
        dummy.scale.set(p.scale, p.scale, p.scale);
        dummy.updateMatrix();
        tulipStemRef.current!.setMatrixAt(i, dummy.matrix);

        // Two leaves per tulip
        dummy.position.set(p.x - 0.05 * p.scale, 0.14 * p.scale, p.z);
        dummy.rotation.set(0, i * 0.6, 0.48);
        dummy.scale.set(p.scale, p.scale, p.scale);
        dummy.updateMatrix();
        tulipLeafRef.current!.setMatrixAt(i * 2, dummy.matrix);

        dummy.position.set(p.x + 0.05 * p.scale, 0.14 * p.scale, p.z);
        dummy.rotation.set(0, i * 0.6, -0.48);
        dummy.scale.set(p.scale, p.scale, p.scale);
        dummy.updateMatrix();
        tulipLeafRef.current!.setMatrixAt(i * 2 + 1, dummy.matrix);

        // Cup-shaped Tulip Bloom
        dummy.position.set(p.x, 0.34 * p.scale, p.z);
        dummy.rotation.set(0, i * 0.4, 0);
        dummy.scale.set(p.scale, p.scale, p.scale);
        dummy.updateMatrix();
        tulipBloomRef.current!.setMatrixAt(i, dummy.matrix);
        tulipBloomRef.current!.setColorAt(i, p.color);
      });

      tulipStemRef.current.instanceMatrix.needsUpdate = true;
      tulipLeafRef.current.instanceMatrix.needsUpdate = true;
      tulipBloomRef.current.instanceMatrix.needsUpdate = true;
      if (tulipBloomRef.current.instanceColor) {
        tulipBloomRef.current.instanceColor.needsUpdate = true;
      }
    }
  }, [lavenderBushes, tulipData]);

  useEffect(() => {
    playerPosRef.current.set(0, 0, 5.2);
    playerRotRef.current = Math.PI;
    onNearSpotChange(null);
  }, [onNearSpotChange]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (swingRef.current) {
      swingRef.current.rotation.x = isSwinging
        ? Math.sin(t * 2.5) * 0.44
        : Math.sin(t * 1.4) * 0.1;
    }

    if (isSwinging) {
      isMovingRef.current = false;
      if (pusherRef.current) {
        pusherRef.current.position.z = -1.1 + Math.max(0, Math.sin(t * 2.5)) * 0.28;
      }
      return;
    }

    const { dx, dz } = inputRef.current;
    const moving = !isHugging && (Math.abs(dx) > 0.05 || Math.abs(dz) > 0.05);
    isMovingRef.current = moving;

    if (moving) {
      const speed = 3.8 * delta;
      playerPosRef.current.x = THREE.MathUtils.clamp(playerPosRef.current.x + dx * speed, -7.8, 7.8);
      playerPosRef.current.z = THREE.MathUtils.clamp(playerPosRef.current.z + dz * speed, -6.5, 6.2);
      playerRotRef.current = Math.atan2(dx, dz);
    }

    const distIsparta = playerPosRef.current.distanceTo(ISPARTA_CAFE_POS);
    const distKonya = playerPosRef.current.distanceTo(KONYA_SIGN_POS);

    let nextSpot: FlowerSpot = null;
    if (distIsparta < 2.5) nextSpot = 'isparta';
    else if (distKonya < 2.5) nextSpot = 'konya';

    if (nextSpot !== nearSpotRef.current) {
      nearSpotRef.current = nextSpot;
      onNearSpotChange(nextSpot);
    }
  });

  return (
    <group>
      {/* Crisp Sunny Spring Morning Sky */}
      <SkyDome
        topColor="#5ca8f5"
        midColor="#bce3ff"
        horizonColor="#fff6d6"
        bottomColor="#e6f5c8"
      />
      <fog attach="fog" args={['#eef6e8', 18, 48]} />

      <ambientLight intensity={0.95} color="#fffbeb" />
      <directionalLight position={[10, 14, 8]} intensity={1.25} color="#fff8d6" castShadow />

      {/* Fluffy White Morning Clouds */}
      {[
        [-10, 8, -22, 1.5],
        [4, 9.5, -26, 1.8],
        [14, 7.5, -20, 1.3],
      ].map(([cx, cy, cz, cs], i) => (
        <group key={i} position={[cx, cy, cz]} scale={cs}>
          <mesh>
            <sphereGeometry args={[1.1, 10, 10]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0.9, -0.15, 0]}>
            <sphereGeometry args={[0.8, 10, 10]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
          <mesh position={[-0.9, -0.2, 0]}>
            <sphereGeometry args={[0.75, 10, 10]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>
      ))}

      {/* Rolling Distant Meadow Hills */}
      <mesh position={[-12, 0.5, -20]}>
        <sphereGeometry args={[10, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshStandardMaterial color="#a7c957" roughness={0.95} />
      </mesh>
      <mesh position={[12, 0.5, -22]}>
        <sphereGeometry args={[11, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
        <meshStandardMaterial color="#90be6d" roughness={0.95} />
      </mesh>

      {/* Sunny Spring Meadow Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[32, 26]} />
        <meshStandardMaterial color="#7cb518" roughness={0.95} />
      </mesh>

      {/* Cream Cobblestone Walking Path */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[2.1, 16]} />
        <meshStandardMaterial color="#f6ebd8" roughness={0.9} />
      </mesh>

      {/* ISPARTA (Kuyucak) Real Multi-Stem Lavender Bushes */}
      <instancedMesh ref={lavBaseRef} args={lavBaseArgs} frustumCulled={false}>
        <sphereGeometry args={[0.24, 8, 6]} />
        <meshStandardMaterial color="#588157" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={lavStemRef} args={lavStemArgs} frustumCulled={false}>
        <cylinderGeometry args={[0.012, 0.016, 0.34, 5]} />
        <meshStandardMaterial color="#4f772d" roughness={0.85} />
      </instancedMesh>
      <instancedMesh ref={lavFloretRef} args={lavFloretArgs} frustumCulled={false}>
        <sphereGeometry args={[0.045, 7, 7]} />
        <meshStandardMaterial roughness={0.65} />
      </instancedMesh>

      {/* Cute White Wooden Swing & Lavanta Garden Cafe */}
      <group position={[-4.5, 0, -2.5]}>
        <mesh position={[-1.3, 1.15, 0]} castShadow>
          <boxGeometry args={[0.12, 2.3, 0.12]} />
          <meshStandardMaterial color="#fffaf0" />
        </mesh>
        <mesh position={[1.3, 1.15, 0]} castShadow>
          <boxGeometry args={[0.12, 2.3, 0.12]} />
          <meshStandardMaterial color="#fffaf0" />
        </mesh>
        {/* Striped Lavender & Cream Canopy */}
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} position={[-1.12 + i * 0.45, 2.3, 0]} castShadow>
            <boxGeometry args={[0.44, 0.1, 1.1]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#a78bfa' : '#fffaf0'} />
          </mesh>
        ))}
        {/* Swaying Wooden Swing */}
        <group ref={swingRef} position={[0, 2.2, 0]}>
          <mesh position={[-0.45, -0.78, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 1.55, 6]} />
            <meshStandardMaterial color="#d6b48a" />
          </mesh>
          <mesh position={[0.45, -0.78, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 1.55, 6]} />
            <meshStandardMaterial color="#d6b48a" />
          </mesh>
          <mesh position={[0, -1.55, 0]}>
            <boxGeometry args={[1.08, 0.08, 0.36]} />
            <meshStandardMaterial color="#b07d4f" />
          </mesh>

          {isSwinging && (
            <ChibiPerson variant="her" mode="sit" position={[0, -1.78, 0.02]} rotationY={0} />
          )}
        </group>

        {/* Him pushing her gently from behind */}
        {isSwinging && (
          <group ref={pusherRef} position={[0, 0, -1.1]}>
            <ChibiPerson variant="him" mode="carry" rotationY={0} />
          </group>
        )}
      </group>

      {/* KONYA (Çumra) Real Cup-Shaped Tulips */}
      <instancedMesh ref={tulipStemRef} args={tulipStemArgs} frustumCulled={false}>
        <cylinderGeometry args={[0.016, 0.022, 0.36, 5]} />
        <meshStandardMaterial color="#2d6a4f" roughness={0.85} />
      </instancedMesh>
      <instancedMesh
        ref={tulipLeafRef}
        args={tulipLeafArgs}
        frustumCulled={false}
      >
        <meshStandardMaterial color="#40916c" roughness={0.8} />
      </instancedMesh>
      <instancedMesh
        ref={tulipBloomRef}
        args={tulipBloomArgs}
        frustumCulled={false}
      >
        <meshStandardMaterial roughness={0.45} side={THREE.DoubleSide} />
      </instancedMesh>

      {/* Cute Konya Tulip Garden Archway Sign */}
      <group position={[4.5, 0, -2.5]}>
        <mesh position={[-0.75, 0.9, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.07, 1.8, 8]} />
          <meshStandardMaterial color="#fffaf0" />
        </mesh>
        <mesh position={[0.75, 0.9, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.07, 1.8, 8]} />
          <meshStandardMaterial color="#fffaf0" />
        </mesh>
        <mesh position={[0, 1.65, 0]} castShadow>
          <boxGeometry args={[1.8, 0.55, 0.12]} />
          <meshStandardMaterial color="#f9a8d4" />
        </mesh>
        <mesh position={[0, 1.65, 0.07]}>
          <boxGeometry args={[1.6, 0.38, 0.02]} />
          <meshStandardMaterial color="#fffaf0" />
        </mesh>
      </group>

      {!isSwinging && (
        <CoupleAvatar
          playerPosRef={playerPosRef}
          playerRotRef={playerRotRef}
          isMovingRef={isMovingRef}
          isCarrying={isCarrying}
          isHugging={isHugging}
        />
      )}
      <FreeLookCamera
        followRef={playerPosRef}
        fixedTarget={isSwinging ? [-4.5, 1.0, -2.5] : null}
        initialOffset={[0, 3.4, 6.0]}
      />
    </group>
  );
}
