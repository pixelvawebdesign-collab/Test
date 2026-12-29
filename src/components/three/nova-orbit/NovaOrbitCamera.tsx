"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, Vector2 } from "three";
import type { NovaOrbitProfile } from "./nova-orbit.types";

export function NovaOrbitCamera({
  profile,
  reducedMotion,
}: {
  profile: NovaOrbitProfile;
  reducedMotion: boolean;
}) {
  const { camera, gl } = useThree();
  const pointer = useRef(new Vector2());

  useEffect(() => {
    if (!profile.pointerParallax || reducedMotion) return;

    const reset = () => pointer.current.set(0, 0);
    const handlePointerMove = (event: PointerEvent) => {
      const bounds = gl.domElement.getBoundingClientRect();
      const inside =
        event.clientX >= bounds.left &&
        event.clientX <= bounds.right &&
        event.clientY >= bounds.top &&
        event.clientY <= bounds.bottom;

      if (!inside || bounds.width <= 0 || bounds.height <= 0) {
        reset();
        return;
      }

      pointer.current.set(
        MathUtils.clamp(((event.clientX - bounds.left) / bounds.width - 0.5) * 2, -1, 1),
        MathUtils.clamp((0.5 - (event.clientY - bounds.top) / bounds.height) * 2, -1, 1),
      );
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("blur", reset);
    document.addEventListener("pointerleave", reset);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("blur", reset);
      document.removeEventListener("pointerleave", reset);
      reset();
    };
  }, [gl, profile.pointerParallax, reducedMotion]);

  useFrame(({ clock }, delta) => {
    if (reducedMotion) {
      camera.position.set(
        0,
        profile.cameraPosition[1],
        profile.cameraPosition[2],
      );
      camera.lookAt(0, 0.04, 0);
      return;
    }

    const parallaxEnabled = profile.pointerParallax;
    const targetX = parallaxEnabled ? pointer.current.x * 0.18 : 0;
    const targetY =
      profile.cameraPosition[1] +
      (parallaxEnabled ? pointer.current.y * 0.11 : 0) +
      (profile.ambientMotion
        ? Math.sin(clock.elapsedTime * 0.12) * 0.018
        : 0);

    camera.position.x = MathUtils.damp(camera.position.x, targetX, 2.2, delta);
    camera.position.y = MathUtils.damp(camera.position.y, targetY, 2.2, delta);
    camera.position.z = MathUtils.damp(
      camera.position.z,
      profile.cameraPosition[2],
      2.2,
      delta,
    );
    camera.lookAt(0, 0.04, 0);
  });

  return null;
}
