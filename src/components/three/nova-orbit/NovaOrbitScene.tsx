"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { ContactShadows, Sparkles } from "@react-three/drei";
import { MathUtils } from "three";
import type { Group } from "three";
import { NovaOrbitArchitecture } from "./NovaOrbitArchitecture";
import { NovaOrbitCamera } from "./NovaOrbitCamera";
import { NovaOrbitLighting } from "./NovaOrbitLighting";
import type { NovaOrbitProfile } from "./nova-orbit.types";

export function NovaOrbitScene({
  profile,
  reducedMotion,
}: {
  profile: NovaOrbitProfile;
  reducedMotion: boolean;
}) {
  const architectureRef = useRef<Group>(null);

  useFrame(({ clock }, delta) => {
    const architecture = architectureRef.current;
    if (!architecture || reducedMotion || !profile.ambientMotion) return;

    architecture.rotation.y = MathUtils.damp(
      architecture.rotation.y,
      Math.sin(clock.elapsedTime * 0.1) * 0.028,
      1.4,
      delta,
    );
    architecture.rotation.z = MathUtils.damp(
      architecture.rotation.z,
      Math.sin(clock.elapsedTime * 0.075) * 0.012,
      1.2,
      delta,
    );
    architecture.position.y = Math.sin(clock.elapsedTime * 0.22) * 0.014;
  });

  return (
    <>
      <NovaOrbitLighting shadows={profile.shadows} />
      <NovaOrbitCamera profile={profile} reducedMotion={reducedMotion} />

      <group
        ref={architectureRef}
        scale={profile.sceneScale}
        position={[0, profile.tier === "mobile" ? 0.02 : 0, 0]}
      >
        <NovaOrbitArchitecture />
      </group>

      {profile.particles > 0 ? (
        <Sparkles
          count={profile.particles}
          scale={[4.9, 3.8, 3.8]}
          size={0.72}
          speed={reducedMotion ? 0 : 0.045}
          opacity={0.24}
          noise={0.22}
          color="#8494A4"
        />
      ) : null}

      {profile.shadows ? (
        <ContactShadows
          position={[0, -1.34, -0.12]}
          opacity={0.2}
          scale={6.4}
          blur={2.2}
          far={3.5}
          resolution={256}
          frames={1}
        />
      ) : null}

      {profile.bloom && !reducedMotion ? (
        <EffectComposer multisampling={0}>
          <Bloom
            intensity={0.13}
            luminanceThreshold={0.92}
            luminanceSmoothing={0.48}
          />
        </EffectComposer>
      ) : null}
    </>
  );
}
