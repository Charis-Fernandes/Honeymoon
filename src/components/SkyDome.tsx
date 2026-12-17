import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';

interface SkyDomeProps {
  topColor: string;
  midColor: string;
  horizonColor: string;
  bottomColor?: string;
}

/**
 * Renders a smooth painterly gradient sky dome (and sets scene.background)
 * so no scene ever falls back to a dark/black WebGL clear color.
 */
export function SkyDome({
  topColor,
  midColor,
  horizonColor,
  bottomColor,
}: SkyDomeProps) {
  const { scene } = useThree();

  useEffect(() => {
    scene.background = new THREE.Color(horizonColor);
  }, [scene, horizonColor]);

  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color(topColor) },
      uMid: { value: new THREE.Color(midColor) },
      uHorizon: { value: new THREE.Color(horizonColor) },
      uBottom: { value: new THREE.Color(bottomColor ?? horizonColor) },
    }),
    [topColor, midColor, horizonColor, bottomColor]
  );

  return (
    <mesh scale={[90, 90, 90]}>
      <sphereGeometry args={[1, 32, 24]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={`
          varying vec3 vWorldPos;
          void main() {
            vWorldPos = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `}
        fragmentShader={`
          uniform vec3 uTop;
          uniform vec3 uMid;
          uniform vec3 uHorizon;
          uniform vec3 uBottom;
          varying vec3 vWorldPos;
          void main() {
            float h = normalize(vWorldPos).y;
            vec3 col;
            if (h >= 0.35) {
              col = mix(uMid, uTop, smoothstep(0.35, 0.92, h));
            } else if (h >= 0.0) {
              col = mix(uHorizon, uMid, smoothstep(0.0, 0.35, h));
            } else {
              col = mix(uHorizon, uBottom, smoothstep(0.0, -0.3, h));
            }
            gl_FragColor = vec4(col, 1.0);
          }
        `}
      />
    </mesh>
  );
}
