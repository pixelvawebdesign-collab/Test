"use client";

import { useRef } from "react";
import type { ReactNode } from "react";
import type { Group } from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Float, RoundedBox, Sparkles } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { SceneBoundary } from "./SceneBoundary";
import { SceneProvider, useScenePreset } from "./SceneProvider";
import { StudioLighting } from "./primitives/StudioLighting";
import { ReflectiveFloor } from "./primitives/ReflectiveFloor";
import { useNovaTokens } from "@/hooks/use-nova-tokens";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

function MotionFloat({
  children,
  reducedMotion,
  speed,
  rotationIntensity,
  floatIntensity,
}: {
  children: ReactNode;
  reducedMotion: boolean;
  speed: number;
  rotationIntensity: number;
  floatIntensity: number;
}) {
  if (reducedMotion) return <group>{children}</group>;
  return (
    <MotionFloat reducedMotion={reducedMotion} speed={speed} rotationIntensity={rotationIntensity} floatIntensity={floatIntensity}>
      {children}
    </MotionFloat>
  );
}

function Smartphone({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <group position={[-0.12, 0.02, 0.12]} rotation={[0.08, -0.22, -0.12]}>
      <MotionFloat reducedMotion={reducedMotion} speed={0.72} rotationIntensity={0.08} floatIntensity={0.16}>
        <RoundedBox args={[0.82, 1.58, 0.13]} radius={0.105} smoothness={5} castShadow>
          <meshPhysicalMaterial color="#9AA7B4" metalness={0.94} roughness={0.19} clearcoat={1} />
        </RoundedBox>
        <RoundedBox args={[0.77, 1.52, 0.045]} radius={0.09} smoothness={5} position={[0, 0, 0.073]}>
          <meshPhysicalMaterial color="#111D2A" metalness={0.34} roughness={0.12} clearcoat={1} />
        </RoundedBox>
        <RoundedBox args={[0.69, 1.35, 0.012]} radius={0.075} smoothness={5} position={[0, -0.025, 0.101]}>
          <meshStandardMaterial color="#173B58" emissive="#145078" emissiveIntensity={0.32} roughness={0.24} />
        </RoundedBox>
        <mesh position={[0, 0.63, 0.113]}>
          <capsuleGeometry args={[0.035, 0.12, 4, 12]} />
          <meshStandardMaterial color="#050A10" />
        </mesh>
        <group position={[-0.23, 0.54, -0.075]}>
          {[0, 1, 2].map((index) => (
            <mesh key={index} position={[0, -index * 0.105, 0]}>
              <cylinderGeometry args={[0.052, 0.052, 0.018, 32]} />
              <meshPhysicalMaterial color="#15202A" metalness={0.9} roughness={0.12} />
            </mesh>
          ))}
        </group>
      </MotionFloat>
    </group>
  );
}

function Smartwatch({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <group position={[-1.28, -0.48, -0.42]} rotation={[0.3, 0.3, -0.48]} scale={0.72}>
      <MotionFloat reducedMotion={reducedMotion} speed={0.62} rotationIntensity={0.12} floatIntensity={0.22}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.36, 0.12, 20, 64]} />
          <meshPhysicalMaterial color="#526779" metalness={0.82} roughness={0.24} clearcoat={0.7} />
        </mesh>
        <RoundedBox args={[0.62, 0.68, 0.16]} radius={0.14} smoothness={5}>
          <meshPhysicalMaterial color="#B5C4CE" metalness={0.92} roughness={0.16} />
        </RoundedBox>
        <RoundedBox args={[0.52, 0.57, 0.035]} radius={0.105} smoothness={5} position={[0, 0, 0.095]}>
          <meshStandardMaterial color="#102B43" emissive="#1C5C82" emissiveIntensity={0.42} />
        </RoundedBox>
      </MotionFloat>
    </group>
  );
}

function Earbuds({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <group position={[1.28, 0.5, -0.34]} rotation={[0.1, -0.3, 0.28]} scale={0.76}>
      <MotionFloat reducedMotion={reducedMotion} speed={0.82} rotationIntensity={0.12} floatIntensity={0.24}>
        <RoundedBox args={[0.72, 0.48, 0.3]} radius={0.14} smoothness={5} castShadow>
          <meshPhysicalMaterial color="#DCE5E9" metalness={0.46} roughness={0.2} clearcoat={1} />
        </RoundedBox>
        <mesh position={[0, 0.04, 0.154]}>
          <boxGeometry args={[0.48, 0.018, 0.008]} />
          <meshStandardMaterial color="#AABCC8" metalness={0.6} />
        </mesh>
        {[-0.2, 0.2].map((x) => (
          <group key={x} position={[x, -0.38, 0.02]} rotation={[0, 0, x * 0.5]}>
            <mesh>
              <sphereGeometry args={[0.105, 24, 20]} />
              <meshPhysicalMaterial color="#F1F5F7" roughness={0.2} metalness={0.18} />
            </mesh>
            <mesh position={[0, -0.13, 0]}>
              <capsuleGeometry args={[0.045, 0.18, 4, 12]} />
              <meshPhysicalMaterial color="#D7E0E5" roughness={0.24} />
            </mesh>
          </group>
        ))}
      </MotionFloat>
    </group>
  );
}

function PortableAccessory({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <group position={[0.98, -0.92, 0.18]} rotation={[0.18, -0.34, 0.48]} scale={0.62}>
      <MotionFloat reducedMotion={reducedMotion} speed={0.7} rotationIntensity={0.1} floatIntensity={0.18}>
        <RoundedBox args={[0.68, 0.94, 0.16]} radius={0.12} smoothness={5} castShadow>
          <meshPhysicalMaterial color="#34495B" metalness={0.78} roughness={0.23} clearcoat={0.8} />
        </RoundedBox>
        <mesh position={[0, 0.18, 0.085]}>
          <circleGeometry args={[0.13, 40]} />
          <meshStandardMaterial color="#79D8D0" emissive="#2C9FAD" emissiveIntensity={0.38} />
        </mesh>
        <mesh position={[0, -0.24, 0.085]}>
          <boxGeometry args={[0.26, 0.035, 0.012]} />
          <meshStandardMaterial color="#A8E8D8" metalness={0.5} />
        </mesh>
      </MotionFloat>
    </group>
  );
}

function OrbitalStructure({ reducedMotion }: { reducedMotion: boolean }) {
  const orbitRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (!orbitRef.current || reducedMotion) return;
    orbitRef.current.rotation.z = Math.sin(clock.elapsedTime * 0.16) * 0.045;
    orbitRef.current.rotation.y = Math.sin(clock.elapsedTime * 0.12) * 0.08;
  });

  return (
    <group ref={orbitRef}>
      {/* Architectural frame: a restrained orbital gateway around the product ecosystem. */}
      <group position={[0, 0.02, -0.58]}>
        <RoundedBox args={[0.095, 2.38, 0.12]} radius={0.035} smoothness={4} position={[-1.78, 0, 0]}>
          <meshPhysicalMaterial color="#526A7A" metalness={0.92} roughness={0.24} />
        </RoundedBox>
        <RoundedBox args={[0.095, 2.38, 0.12]} radius={0.035} smoothness={4} position={[1.78, 0, 0]}>
          <meshPhysicalMaterial color="#526A7A" metalness={0.92} roughness={0.24} />
        </RoundedBox>
        <RoundedBox args={[3.72, 0.075, 0.12]} radius={0.03} smoothness={4} position={[0, 1.2, 0]}>
          <meshPhysicalMaterial color="#8ABBCB" metalness={0.94} roughness={0.2} clearcoat={0.8} />
        </RoundedBox>
        <mesh position={[0, -1.16, 0]}>
          <cylinderGeometry args={[1.46, 1.52, 0.1, 96]} />
          <meshPhysicalMaterial color="#182633" metalness={0.82} roughness={0.3} />
        </mesh>
        <mesh position={[0, -1.105, 0]}>
          <torusGeometry args={[1.34, 0.018, 8, 96]} />
          <meshStandardMaterial color="#43D9E8" emissive="#43D9E8" emissiveIntensity={0.28} />
        </mesh>
        <mesh position={[0, -1.095, -0.02]}>
          <cylinderGeometry args={[0.88, 0.88, 0.012, 96]} />
          <meshStandardMaterial color="#263A49" metalness={0.75} roughness={0.32} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 1.78, 1.02, 0.08]}>
            <sphereGeometry args={[0.045, 18, 14]} />
            <meshStandardMaterial color="#43D9E8" emissive="#43D9E8" emissiveIntensity={0.72} />
          </mesh>
        ))}
      </group>
      <mesh rotation={[0.18, 0.05, 0.22]} position={[0, 0.02, -0.72]} scale={[0.96, 1.34, 1]}>
        <torusGeometry args={[1, 0.014, 8, 144]} />
        <meshPhysicalMaterial color="#6D899A" metalness={0.9} roughness={0.26} />
      </mesh>
      <mesh rotation={[1.08, 0.18, -0.42]} scale={[1.82, 0.78, 1]}>
        <torusGeometry args={[1, 0.012, 10, 160]} />
        <meshPhysicalMaterial color="#8ABBCB" metalness={0.94} roughness={0.2} clearcoat={1} />
      </mesh>
      <mesh rotation={[0.42, 0.9, 0.62]} scale={[1.55, 0.92, 1]}>
        <torusGeometry args={[1, 0.009, 8, 144]} />
        <meshPhysicalMaterial color="#D5E4E9" metalness={0.9} roughness={0.18} />
      </mesh>
      <mesh rotation={[1.4, -0.5, 0.9]} scale={[1.95, 0.64, 1]}>
        <torusGeometry args={[1, 0.006, 8, 144]} />
        <meshBasicMaterial color="#438ED8" transparent opacity={0.62} />
      </mesh>
      <mesh position={[-1.58, 0.72, 0.08]}>
        <sphereGeometry args={[0.045, 20, 16]} />
        <meshStandardMaterial color="#A8E8D8" emissive="#4AB8C6" emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[1.62, -0.58, -0.12]}>
        <sphereGeometry args={[0.035, 20, 16]} />
        <meshStandardMaterial color="#78AFFF" emissive="#2563EB" emissiveIntensity={0.9} />
      </mesh>
    </group>
  );
}

function HeroObjects({ reducedMotion }: { reducedMotion: boolean }) {
  const group = useRef<Group>(null);

  useFrame(({ pointer, clock }) => {
    if (!group.current || reducedMotion) return;
    group.current.rotation.y += (pointer.x * 0.18 - group.current.rotation.y) * 0.02;
    group.current.rotation.x += (-pointer.y * 0.1 - group.current.rotation.x) * 0.02;
    group.current.rotation.z += Math.sin(clock.elapsedTime * 0.14) * 0.006;
    group.current.position.y = Math.sin(clock.elapsedTime * 0.3) * 0.05;
  });

  return (
    <group ref={group}>
      <AmbientGlow />
      <OrbitalStructure reducedMotion={reducedMotion} />
      <Smartphone reducedMotion={reducedMotion} />
      <Smartwatch reducedMotion={reducedMotion} />
      <Earbuds reducedMotion={reducedMotion} />
      <PortableAccessory reducedMotion={reducedMotion} />
    </group>
  );
}

function AmbientGlow() {
  return (
    <mesh position={[0, -0.7, -2.4]} scale={[2.4, 2.4, 2.4]}>
      <sphereGeometry args={[1, 64, 64]} />
      <meshBasicMaterial color="#2563EB" transparent opacity={0.05} depthWrite={false} />
    </mesh>
  );
}


function HeroCanvas() {
  const preset = useScenePreset();
  const tokens = useNovaTokens();
  const reducedMotion = usePrefersReducedMotion();

  return (
    <Canvas
      camera={{ position: preset.camera.position, fov: preset.camera.fov }}
      dpr={preset.dpr}
      frameloop={reducedMotion ? "demand" : "always"}
      shadows={preset.shadows}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0, background: "transparent" }}
    >
      <StudioLighting mode="cinematic" />
      <HeroObjects reducedMotion={reducedMotion} />
      <Sparkles
        count={Math.min(28, tokens.particleCount)}
        scale={[5.8, 3.8, 4.5]}
        size={1.05}
        speed={reducedMotion ? 0 : 0.1}
        color={tokens.highlight}
        opacity={0.48}
      />
      <ReflectiveFloor />
      <ContactShadows position={[0, -1.15, 0]} opacity={0.28} scale={7} blur={2.6} far={3.5} />
      {!reducedMotion ? (
        <EffectComposer multisampling={0}>
          <Bloom intensity={0.18} luminanceThreshold={0.78} luminanceSmoothing={0.82} />
        </EffectComposer>
      ) : null}
    </Canvas>
  );
}

export default function HeroScene() {
  const fallback = (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        background: "radial-gradient(ellipse at 50% 45%, rgba(80,154,180,.17), transparent 62%)",
      }}
    />
  );

  return (
    <SceneBoundary fallback={fallback}>
      <SceneProvider name="hero">
        <HeroCanvas />
      </SceneProvider>
    </SceneBoundary>
  );
}
