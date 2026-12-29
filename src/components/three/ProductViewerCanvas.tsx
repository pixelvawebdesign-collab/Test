"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import type { ComponentRef, ReactNode, RefObject } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Html, OrbitControls, Stage, useGLTF, useProgress } from "@react-three/drei";
import { Color, Vector3 } from "three";
import type { Material, Mesh, Object3D } from "three";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import type {
  Product3DLightingPreset,
  ProductViewerApi,
} from "./product-viewer-types";
import type { Product3DModel, Product3DHotspot } from "@/types/product";
import { SceneBoundary } from "./SceneBoundary";
import { SceneProvider, useScenePreset } from "./SceneProvider";
import styles from "./ProductViewer3D.module.css";

type MaterialSnapshot = {
  color?: Color;
  roughness?: number;
  metalness?: number;
};

type ModelInstance = {
  scene: Object3D;
  materialSnapshots: WeakMap<Object3D, MaterialSnapshot[]>;
  basePositions: WeakMap<Object3D, Vector3>;
};

function snapshotMaterial(material: Material): MaterialSnapshot {
  const candidate = material as Material & {
    color?: Color;
    roughness?: number;
    metalness?: number;
  };

  return {
    color: candidate.color?.clone(),
    roughness: candidate.roughness,
    metalness: candidate.metalness,
  };
}

function cloneModelWithIndependentMaterials(source: Object3D): ModelInstance {
  const scene = SkeletonUtils.clone(source);
  const materialSnapshots = new WeakMap<Object3D, MaterialSnapshot[]>();
  const basePositions = new WeakMap<Object3D, Vector3>();

  scene.traverse((object) => {
    basePositions.set(object, object.position.clone());

    const mesh = object as Mesh;
    if (!mesh.isMesh) return;

    const originalMaterials = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material];
    const independentMaterials = originalMaterials.map((material) => material.clone());

    materialSnapshots.set(
      mesh,
      independentMaterials.map(snapshotMaterial),
    );

    mesh.material = Array.isArray(mesh.material)
      ? independentMaterials
      : independentMaterials[0] ?? mesh.material;
  });

  return { scene, materialSnapshots, basePositions };
}

function ProductModel({
  modelUrl,
  model,
  selectedVariantId,
  exploded,
}: {
  modelUrl: string;
  model: Product3DModel;
  selectedVariantId: string | null;
  exploded: boolean;
}) {
  const { scene: sourceScene } = useGLTF(modelUrl);
  const instance = useMemo(
    () => cloneModelWithIndependentMaterials(sourceScene),
    [sourceScene],
  );

  const selectedVariant = model.materialVariants?.find(
    (variant) => variant.id === selectedVariantId,
  );


  useEffect(() => {
    const scene = instance.scene;
    return () => {
      scene.traverse((object) => {
        const mesh = object as Mesh;
        if (!mesh.isMesh) return;

        const materials = Array.isArray(mesh.material)
          ? mesh.material
          : [mesh.material];
        materials.forEach((material) => material.dispose());
      });
    };
  }, [instance]);

  useEffect(() => {
    instance.scene.traverse((object) => {
      const mesh = object as Mesh;
      if (!mesh.isMesh) return;

      const materials = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];
      const snapshots = instance.materialSnapshots.get(mesh) ?? [];
      const shouldApplyVariant = Boolean(
        selectedVariant?.meshNames.includes(mesh.name),
      );

      materials.forEach((material, index) => {
        const candidate = material as Material & {
          color?: Color;
          roughness?: number;
          metalness?: number;
        };
        const baseline = snapshots[index];

        if (baseline?.color && candidate.color) {
          candidate.color.copy(baseline.color);
        }
        if (
          baseline?.roughness !== undefined &&
          typeof candidate.roughness === "number"
        ) {
          candidate.roughness = baseline.roughness;
        }
        if (
          baseline?.metalness !== undefined &&
          typeof candidate.metalness === "number"
        ) {
          candidate.metalness = baseline.metalness;
        }

        if (shouldApplyVariant && selectedVariant) {
          if (candidate.color) candidate.color.set(selectedVariant.color);
          if (
            selectedVariant.roughness !== undefined &&
            typeof candidate.roughness === "number"
          ) {
            candidate.roughness = selectedVariant.roughness;
          }
          if (
            selectedVariant.metalness !== undefined &&
            typeof candidate.metalness === "number"
          ) {
            candidate.metalness = selectedVariant.metalness;
          }
        }

      });
    });
  }, [instance, selectedVariant]);

  useEffect(() => {
    const parts = new Map(
      (model.explodedParts ?? []).map((part) => [part.meshName, part] as const),
    );

    instance.scene.traverse((object) => {
      const part = parts.get(object.name);
      const originalPosition = instance.basePositions.get(object);
      if (!part || !originalPosition) return;

      object.position.copy(originalPosition);
      if (exploded) {
        object.position.add(new Vector3(...part.offset));
      }
    });
  }, [exploded, instance, model.explodedParts]);

  return <primitive object={instance.scene} dispose={null} />;
}

function HotspotMarkers({
  hotspots,
  selectedHotspotId,
  onHotspotSelect,
}: {
  hotspots: readonly Product3DHotspot[];
  selectedHotspotId: string | null;
  onHotspotSelect: (id: string) => void;
}) {
  return (
    <>
      {hotspots.map((hotspot) => (
        <Html
          key={hotspot.id}
          center
          distanceFactor={12}
          position={[...hotspot.position] as [number, number, number]}
          pointerEvents="auto"
          zIndexRange={[30, 0]}
        >
          <button
            type="button"
            className={styles.hotspotMarker}
            aria-label={hotspot.title + " را مشاهده کن"}
            aria-pressed={selectedHotspotId === hotspot.id}
            onClick={() => onHotspotSelect(hotspot.id)}
          >
            <span aria-hidden="true">+</span>
          </button>
        </Html>
      ))}
    </>
  );
}

function InvalidateViewerOnActivate({ active }: { active: boolean }) {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    if (active) invalidate();
  }, [active, invalidate]);

  return null;
}

type OrbitControlsRef = RefObject<ComponentRef<typeof OrbitControls> | null>;

function ControlsBridge({
  controlsRef,
  onApiReady,
}: {
  controlsRef: OrbitControlsRef;
  onApiReady?: (api: ProductViewerApi | null) => void;
}) {
  const invalidate = useThree((state) => state.invalidate);
  const camera = useThree((state) => state.camera);

  useEffect(() => {
    if (!onApiReady) return;

    onApiReady({
      resetView: () => {
        controlsRef.current?.reset();
        controlsRef.current?.update();
        invalidate();
      },
      zoomIn: () => {
        const controls = controlsRef.current;
        if (!controls) return;
        const direction = camera.position.clone().sub(controls.target).normalize();
        const distance = Math.max(controls.minDistance, camera.position.distanceTo(controls.target) / 1.2);
        camera.position.copy(controls.target).addScaledVector(direction, distance);
        controls.update();
        invalidate();
      },
      zoomOut: () => {
        const controls = controlsRef.current;
        if (!controls) return;
        const direction = camera.position.clone().sub(controls.target).normalize();
        const distance = Math.min(controls.maxDistance, camera.position.distanceTo(controls.target) * 1.2);
        camera.position.copy(controls.target).addScaledVector(direction, distance);
        controls.update();
        invalidate();
      },
    });

    return () => onApiReady(null);
  }, [camera, controlsRef, invalidate, onApiReady]);

  return null;
}

const lightingOptions: Record<
  Product3DLightingPreset,
  { environment: "studio" | "apartment" | "night"; intensity: number }
> = {
  studio: { environment: "studio", intensity: 0.72 },
  soft: { environment: "apartment", intensity: 0.55 },
  dramatic: { environment: "night", intensity: 0.82 },
};

function ModelLoadingProgress() {
  const { progress } = useProgress();

  return (
    <Html center>
      <div className={styles.modelLoading} role="status" aria-live="polite">
        <span>در حال بارگذاری مدل سه‌بعدی</span>
        <progress value={progress} max={100} aria-label="پیشرفت بارگذاری مدل" />
        <bdi dir="ltr">{Math.round(progress)}%</bdi>
      </div>
    </Html>
  );
}

function ViewerCanvas({
  modelUrl,
  model,
  autoRotate,
  active,
  selectedVariantId,
  exploded,
  lightingPreset,
  selectedHotspotId,
  onHotspotSelect,
  onApiReady,
}: {
  modelUrl: string;
  model: Product3DModel;
  autoRotate: boolean;
  active: boolean;
  selectedVariantId: string | null;
  exploded: boolean;
  lightingPreset: Product3DLightingPreset;
  selectedHotspotId: string | null;
  onHotspotSelect: (id: string) => void;
  onApiReady?: (api: ProductViewerApi | null) => void;
}) {
  const scenePreset = useScenePreset();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const lighting = lightingOptions[lightingPreset];

  return (
    <Canvas
      camera={{
        position: scenePreset.camera.position,
        fov: scenePreset.camera.fov,
      }}
      dpr={scenePreset.dpr}
      frameloop={autoRotate && active ? "always" : "demand"}
      shadows
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      }}
      style={{
        position: "absolute",
        inset: 0,
        background: "transparent",
      }}
    >
      <InvalidateViewerOnActivate active={active} />
      <Suspense fallback={<ModelLoadingProgress />}>
        <Stage
          environment={lighting.environment}
          intensity={lighting.intensity}
          shadows="contact"
          adjustCamera
        >
          <ProductModel
            modelUrl={modelUrl}
            model={model}
            selectedVariantId={selectedVariantId}
            exploded={exploded}
          />
          <HotspotMarkers
            hotspots={model.hotspots ?? []}
            selectedHotspotId={selectedHotspotId}
            onHotspotSelect={onHotspotSelect}
          />
        </Stage>
      </Suspense>
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableZoom
        enableDamping
        dampingFactor={0.08}
        autoRotate={autoRotate && active}
        autoRotateSpeed={0.65}
        minPolarAngle={Math.PI / 3.4}
        maxPolarAngle={Math.PI / 1.75}
        minDistance={2.2}
        maxDistance={8}
      />
      <ControlsBridge controlsRef={controlsRef} onApiReady={onApiReady} />
    </Canvas>
  );
}

export default function ProductViewerCanvas({
  modelUrl,
  model,
  fallback,
  autoRotate = false,
  active = true,
  selectedVariantId,
  exploded = false,
  lightingPreset = "studio",
  selectedHotspotId = null,
  onHotspotSelect,
  onApiReady,
}: {
  modelUrl: string;
  model: Product3DModel;
  fallback: ReactNode;
  autoRotate?: boolean;
  active?: boolean;
  selectedVariantId: string | null;
  exploded?: boolean;
  lightingPreset?: Product3DLightingPreset;
  selectedHotspotId?: string | null;
  onHotspotSelect: (id: string) => void;
  onApiReady?: (api: ProductViewerApi | null) => void;
}) {
  return (
    <SceneBoundary fallback={fallback}>
      <SceneProvider name="product">
        <ViewerCanvas
          modelUrl={modelUrl}
          model={model}
          autoRotate={autoRotate}
          active={active}
          selectedVariantId={selectedVariantId}
          exploded={exploded}
          lightingPreset={lightingPreset}
          selectedHotspotId={selectedHotspotId}
          onHotspotSelect={onHotspotSelect}
          onApiReady={onApiReady}
        />
      </SceneProvider>
    </SceneBoundary>
  );
}
