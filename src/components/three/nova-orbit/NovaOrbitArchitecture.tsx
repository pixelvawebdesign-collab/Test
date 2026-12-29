"use client";

import { useLayoutEffect, useRef } from "react";
import { RoundedBox } from "@react-three/drei";
import type { InstancedMesh } from "three";
import { Object3D } from "three";

function FrameFasteners() {
  const fastenersRef = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const mesh = fastenersRef.current;
    if (!mesh) return;

    const dummy = new Object3D();
    const positions: [number, number, number][] = [];

    for (let index = 0; index < 6; index += 1) {
      const y = -1.05 + index * 0.38;
      positions.push([-1.52, y, -0.47], [1.48, y - 0.15, -0.58]);
    }

    positions.forEach(([x, y, z], index) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(Math.PI / 2, 0, index % 2 === 0 ? 0 : Math.PI / 2);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);

  return (
    <instancedMesh ref={fastenersRef} args={[undefined, undefined, 12]}>
      <cylinderGeometry args={[0.026, 0.026, 0.018, 10]} />
      <meshStandardMaterial
        color="#8494A4"
        metalness={0.92}
        roughness={0.24}
      />
    </instancedMesh>
  );
}

export function NovaOrbitArchitecture() {
  return (
    <group>
      {/* Offset gateway: the unequal uprights and interrupted bridge define the NOVA silhouette. */}
      <group position={[0, 0.02, -0.62]}>
        <RoundedBox
          args={[0.17, 2.95, 0.22]}
          radius={0.045}
          smoothness={3}
          position={[-1.52, 0.02, 0]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial
            color="#202C38"
            metalness={0.9}
            roughness={0.3}
            clearcoat={0.24}
          />
        </RoundedBox>
        <RoundedBox
          args={[0.15, 2.52, 0.2]}
          radius={0.04}
          smoothness={3}
          position={[1.48, -0.16, -0.1]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial
            color="#263543"
            metalness={0.88}
            roughness={0.33}
          />
        </RoundedBox>
        <RoundedBox
          args={[3.24, 0.14, 0.24]}
          radius={0.045}
          smoothness={3}
          position={[-0.02, 1.48, 0]}
          rotation={[0, 0, -0.035]}
          castShadow
        >
          <meshPhysicalMaterial
            color="#344656"
            metalness={0.92}
            roughness={0.26}
            clearcoat={0.36}
          />
        </RoundedBox>
        <RoundedBox
          args={[1.04, 0.085, 0.16]}
          radius={0.025}
          smoothness={3}
          position={[1.04, 0.58, 0.2]}
          rotation={[0, 0, -0.24]}
        >
          <meshPhysicalMaterial
            color="#8494A4"
            metalness={0.94}
            roughness={0.22}
          />
        </RoundedBox>
        <mesh position={[-1.41, 1.26, 0.124]}>
          <boxGeometry args={[0.09, 0.012, 0.012]} />
          <meshStandardMaterial
            color="#43D9E8"
            emissive="#43D9E8"
            emissiveIntensity={0.32}
          />
        </mesh>
        <mesh position={[1.47, 0.91, 0.018]}>
          <boxGeometry args={[0.08, 0.42, 0.014]} />
          <meshStandardMaterial
            color="#43D9E8"
            emissive="#43D9E8"
            emissiveIntensity={0.12}
          />
        </mesh>
      </group>

      {/* Offset orbital planes. Their different inclinations avoid a stack of identical circles. */}
      <mesh
        position={[0.06, 0.06, -0.54]}
        rotation={[0.98, 0.12, -0.38]}
        scale={[1.2, 0.82, 1]}
      >
        <torusGeometry args={[1.82, 0.016, 10, 128]} />
        <meshPhysicalMaterial
          color="#8494A4"
          metalness={0.96}
          roughness={0.24}
          clearcoat={0.3}
        />
      </mesh>
      <mesh
        position={[-0.08, 0.12, 0.04]}
        rotation={[0.48, -0.24, 0.58]}
        scale={[1.02, 0.92, 1]}
      >
        <torusGeometry args={[1.62, 0.021, 10, 128, 4.95]} />
        <meshPhysicalMaterial
          color="#526779"
          metalness={0.9}
          roughness={0.3}
        />
      </mesh>
      <mesh
        position={[0.08, 0.1, 0.2]}
        rotation={[1.68, 0.14, -0.64]}
        scale={[1.18, 0.74, 1]}
      >
        <torusGeometry args={[1.56, 0.01, 8, 128, 3.9]} />
        <meshStandardMaterial
          color="#43D9E8"
          metalness={0.84}
          roughness={0.28}
          emissive="#43D9E8"
          emissiveIntensity={0.16}
        />
      </mesh>

      {/* Precision plinth and concentric machining seams. */}
      <mesh position={[0, -1.28, -0.16]} castShadow receiveShadow>
        <cylinderGeometry args={[1.46, 1.54, 0.18, 80]} />
        <meshPhysicalMaterial
          color="#111923"
          metalness={0.82}
          roughness={0.34}
          clearcoat={0.18}
        />
      </mesh>
      <mesh position={[0, -1.175, -0.16]}>
        <torusGeometry args={[1.31, 0.018, 8, 112]} />
        <meshStandardMaterial
          color="#43D9E8"
          metalness={0.76}
          roughness={0.3}
          emissive="#43D9E8"
          emissiveIntensity={0.22}
        />
      </mesh>
      <mesh position={[0, -1.17, -0.16]}>
        <cylinderGeometry args={[0.92, 0.94, 0.024, 72]} />
        <meshStandardMaterial
          color="#202C38"
          metalness={0.86}
          roughness={0.38}
        />
      </mesh>
      <mesh position={[0, -1.15, -0.16]}>
        <torusGeometry args={[0.74, 0.008, 6, 96]} />
        <meshStandardMaterial
          color="#8494A4"
          metalness={0.9}
          roughness={0.3}
        />
      </mesh>

      {/* The diagonal alignment spine is a small but repeatable NOVA signature. */}
      <RoundedBox
        args={[0.065, 2.12, 0.075]}
        radius={0.02}
        smoothness={2}
        position={[-0.18, 0.04, 0.58]}
        rotation={[0.12, 0, -0.28]}
      >
        <meshPhysicalMaterial
          color="#526779"
          metalness={0.94}
          roughness={0.25}
        />
      </RoundedBox>
      <mesh position={[-0.58, 0.73, 0.57]} rotation={[0, 0, -0.28]}>
        <boxGeometry args={[0.24, 0.018, 0.018]} />
        <meshStandardMaterial
          color="#43D9E8"
          emissive="#43D9E8"
          emissiveIntensity={0.3}
        />
      </mesh>

      {/* Repeated machined joints are batched into one draw call. */}
      <FrameFasteners />

      <mesh position={[1.12, 0.82, 0.28]}>
        <sphereGeometry args={[0.045, 16, 12]} />
        <meshStandardMaterial
          color="#E9EEF2"
          metalness={0.88}
          roughness={0.2}
        />
      </mesh>
      <mesh position={[-1.78, -0.8, -0.2]}>
        <sphereGeometry args={[0.035, 14, 10]} />
        <meshStandardMaterial
          color="#43D9E8"
          emissive="#43D9E8"
          emissiveIntensity={0.42}
        />
      </mesh>
    </group>
  );
}
