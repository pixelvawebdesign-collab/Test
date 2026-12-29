import { describe, expect, it } from "vitest";
import { createNovaOrbitProfile } from "./nova-orbit.config";

const capableDesktop = {
  viewportWidth: 1440,
  devicePixelRatio: 1,
  hardwareConcurrency: 8,
  deviceMemory: 8,
  webglAvailable: true,
};

describe("createNovaOrbitProfile", () => {
  it("uses the cinematic profile on a capable desktop", () => {
    const profile = createNovaOrbitProfile(capableDesktop);

    expect(profile.tier).toBe("cinematic");
    expect(profile.render3D).toBe(true);
    expect(profile.shadows).toBe(true);
    expect(profile.bloom).toBe(true);
    expect(profile.dpr).toBeLessThanOrEqual(1.5);
  });

  it("creates a dedicated mobile composition without expensive effects", () => {
    const profile = createNovaOrbitProfile({
      ...capableDesktop,
      viewportWidth: 390,
      devicePixelRatio: 3,
    });

    expect(profile.tier).toBe("mobile");
    expect(profile.render3D).toBe(true);
    expect(profile.shadows).toBe(false);
    expect(profile.bloom).toBe(false);
    expect(profile.pointerParallax).toBe(false);
    expect(profile.sceneScale).toBeLessThan(1);
  });

  it("reduces effects on standard desktops and tablets", () => {
    const profile = createNovaOrbitProfile({
      ...capableDesktop,
      viewportWidth: 1024,
      devicePixelRatio: 2,
    });

    expect(profile.tier).toBe("balanced");
    expect(profile.render3D).toBe(true);
    expect(profile.shadows).toBe(false);
    expect(profile.bloom).toBe(false);
  });

  it("uses the static signature artwork when WebGL is unavailable", () => {
    const profile = createNovaOrbitProfile({
      ...capableDesktop,
      webglAvailable: false,
    });

    expect(profile.tier).toBe("static");
    expect(profile.render3D).toBe(false);
    expect(profile.particles).toBe(0);
  });

  it("uses the static signature artwork on very constrained hardware", () => {
    const profile = createNovaOrbitProfile({
      ...capableDesktop,
      hardwareConcurrency: 2,
      deviceMemory: 2,
    });

    expect(profile.tier).toBe("static");
    expect(profile.render3D).toBe(false);
    expect(profile.ambientMotion).toBe(false);
  });
});
