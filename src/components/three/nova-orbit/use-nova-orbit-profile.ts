"use client";

import { useEffect, useState } from "react";
import {
  createNovaOrbitProfile,
  DEFAULT_NOVA_ORBIT_PROFILE,
} from "./nova-orbit.config";

type NavigatorWithMemory = Navigator & {
  deviceMemory?: number;
};

export function useNovaOrbitProfile() {
  const [profile, setProfile] = useState(DEFAULT_NOVA_ORBIT_PROFILE);

  useEffect(() => {
    const update = () => {
      const currentNavigator = navigator as NavigatorWithMemory;
      const webglAvailable =
        typeof WebGLRenderingContext !== "undefined" ||
        typeof WebGL2RenderingContext !== "undefined";

      const nextProfile = createNovaOrbitProfile({
        viewportWidth: window.innerWidth,
        devicePixelRatio: window.devicePixelRatio || 1,
        hardwareConcurrency: currentNavigator.hardwareConcurrency || 4,
        deviceMemory: currentNavigator.deviceMemory,
        webglAvailable,
      });

      setProfile((current) => {
        if (
          current.tier === nextProfile.tier &&
          current.render3D === nextProfile.render3D
        ) {
          return current;
        }
        return nextProfile;
      });
    };

    update();
    window.addEventListener("resize", update, { passive: true });

    return () => window.removeEventListener("resize", update);
  }, []);

  return profile;
}

export function useNovaOrbitPageVisibility() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const update = () => setVisible(document.visibilityState === "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  return visible;
}
