import { Environment, Lightformer } from "@react-three/drei";

export function NovaOrbitLighting({ shadows }: { shadows: boolean }) {
  return (
    <>
      <ambientLight intensity={0.28} />
      <hemisphereLight
        color="#E9EEF2"
        groundColor="#090D12"
        intensity={0.34}
      />
      <directionalLight
        position={[4.5, 6, 5]}
        color="#E9EEF2"
        intensity={1.35}
        castShadow={shadows}
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-camera-near={0.5}
        shadow-camera-far={12}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
      />
      <directionalLight
        position={[-4, 1.8, -3]}
        color="#8494A4"
        intensity={0.5}
      />
      <pointLight
        position={[1.25, 0.35, 1.4]}
        color="#43D9E8"
        intensity={0.28}
        distance={5.5}
        decay={2}
      />
      <Environment resolution={64} frames={1}>
        <Lightformer
          form="rect"
          color="#E9EEF2"
          intensity={1.5}
          position={[0, 5, -3]}
          scale={[7, 2, 1]}
        />
        <Lightformer
          form="rect"
          color="#8494A4"
          intensity={0.7}
          position={[-5, 1, 1]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[4, 2, 1]}
        />
      </Environment>
    </>
  );
}
