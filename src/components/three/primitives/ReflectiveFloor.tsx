"use client";

import { MeshReflectorMaterial } from "@react-three/drei";
import { useNovaTokens } from "@/hooks/use-nova-tokens";

export function ReflectiveFloor() {
  const tokens = useNovaTokens();

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, -1.12, 0]}
      receiveShadow
    >
      <planeGeometry args={[18, 18]} />
      <MeshReflectorMaterial
        blur={[180, 70]}
        resolution={256}
        mixBlur={1}
        mixStrength={13}
        roughness={0.86}
        depthScale={0.8}
        minDepthThreshold={0.35}
        maxDepthThreshold={1.1}
        color={tokens.background}
        metalness={0.35}
        mirror={0.22}
      />
    </mesh>
  );
}
