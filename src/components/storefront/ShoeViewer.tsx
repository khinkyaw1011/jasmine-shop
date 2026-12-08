// The 3D shoe (plan 09): a React Three Fiber canvas in the product photo box. Loaded lazily (React.lazy
// from ProductDetailView), so three/fiber/drei download only on the first 3D click.
// - Model: the ProductModels row's GLB from Wix Media, through drei's useGLTF with the meshopt decoder
//   (the catalog GLBs use EXT_meshopt_compression — Known gotchas).
// - Color: `colors` maps mesh node → hex. Each mesh gets its own cloned material, so recoloring never
//   touches the cached GLTF; a new `colors` object recolors in place, without reloading.
// - Framing: the row's rotateYDegrees, then the camera fitted to the bounding box by hand (no drei Bounds).
// - Failure: no WebGL, a load or render error, or a 20 s timeout → onFailed(reason, error); the parent
//   goes back to the photos.
import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, useGLTF } from "@react-three/drei";
import { Box3, Color, MathUtils, Mesh, Sphere, Vector3, type Material, type Object3D, type PerspectiveCamera } from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { ShoeModel } from "./shoe-model";

export type ViewerFailure = "no_webgl" | "load_error" | "timeout" | "render_error";

export interface ShoeViewerProps {
  model: ShoeModel;
  /** Mesh node → hex. */
  colors: Record<string, string>;
  /** Accessible name for the canvas, e.g. "Circuit Trainer in 3D, Cloud White". */
  label: string;
  onLoaded?: () => void;
  onFailed?: (reason: ViewerFailure, error: Error) => void;
  /** First rotate or zoom (the parent counts it once per open). */
  onInteract?: () => void;
}

const TIMEOUT_MS = 20_000;

export function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

class Boundary extends Component<{ onError: (e: Error) => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    this.props.onError(error instanceof Error ? error : new Error(String(error)));
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Shoe({ model, colors, onReady }: { model: ShoeModel; colors: Record<string, string>; onReady: () => void }) {
  const gltf = useGLTF(model.url, false, false, (loader) => {
    (loader as unknown as { setMeshoptDecoder: (d: unknown) => void }).setMeshoptDecoder(MeshoptDecoder);
  });
  // Own copy of the scene and of every mesh's material: the cached GLTF stays untouched.
  const { root, meshes } = useMemo(() => {
    const root = gltf.scene.clone(true);
    const meshes: { mesh: Mesh; base: Color[] }[] = [];
    root.traverse((o: Object3D) => {
      if (!(o instanceof Mesh)) return;
      o.material = Array.isArray(o.material) ? o.material.map((m: Material) => m.clone()) : (o.material as Material).clone();
      const mats = (Array.isArray(o.material) ? o.material : [o.material]) as (Material & { color?: Color })[];
      meshes.push({ mesh: o, base: mats.map((m) => m.color?.clone() ?? new Color(1, 1, 1)) });
    });
    root.rotation.y = MathUtils.degToRad(model.rotateYDegrees);
    return { root, meshes };
  }, [gltf.scene, model.rotateYDegrees]);

  const invalidate = useThree((s) => s.invalidate);
  useLayoutEffect(() => {
    for (const { mesh, base } of meshes) {
      const hex = colors[mesh.name] ?? (mesh.parent ? colors[mesh.parent.name] : undefined);
      const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as (Material & { color?: Color })[];
      mats.forEach((m, i) => m.color && (hex ? m.color.set(hex) : m.color.copy(base[i])));
    }
    invalidate();
  }, [meshes, colors, invalidate]);

  // Fit the camera to the (rotated) model once.
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const controls = useThree((s) => s.controls) as unknown as { target: Vector3; update: () => void; minDistance: number; maxDistance: number } | null;
  useLayoutEffect(() => {
    root.updateMatrixWorld(true);
    const sphere = new Box3().setFromObject(root).getBoundingSphere(new Sphere());
    const dist = (sphere.radius / Math.sin(MathUtils.degToRad(camera.fov / 2))) * 1.08;
    camera.position.copy(sphere.center).add(new Vector3(0.55, 0.3, 1).normalize().multiplyScalar(dist));
    camera.near = dist / 100;
    camera.far = dist * 10;
    camera.updateProjectionMatrix();
    if (controls) {
      controls.target.copy(sphere.center);
      controls.minDistance = dist * 0.45;
      controls.maxDistance = dist * 1.8;
      controls.update();
    }
    invalidate();
  }, [root, camera, controls, invalidate]);

  useEffect(() => onReady(), []); // eslint-disable-line react-hooks/exhaustive-deps
  return <primitive object={root} />;
}

export default function ShoeViewer({ model, colors, label, onLoaded, onFailed, onInteract }: ShoeViewerProps) {
  const settled = useRef(false);
  const loaded = useRef(false);
  const [showSpinner, setShowSpinner] = useState(true);
  const fail = (reason: ViewerFailure, error: Error) => {
    if (settled.current && reason !== "render_error") return;
    settled.current = true;
    onFailed?.(reason, error);
  };
  const noWebgl = useMemo(() => !webglAvailable(), []);

  useEffect(() => {
    if (noWebgl) {
      fail("no_webgl", new Error("WebGL is not available in this browser"));
      return;
    }
    const t = setTimeout(() => !loaded.current && fail("timeout", new Error(`3D model did not load within ${TIMEOUT_MS / 1000}s`)), TIMEOUT_MS);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (noWebgl) return null;
  const ready = () => {
    loaded.current = true;
    settled.current = true;
    setShowSpinner(false);
    onLoaded?.();
  };

  return (
    <div className="relative h-full w-full" role="img" aria-label={label}>
      <Boundary onError={(e) => fail(loaded.current ? "render_error" : "load_error", e)}>
        <Canvas frameloop="demand" dpr={[1, 2]} camera={{ fov: 35 }} gl={{ antialias: true, alpha: true }} className="touch-none">
          <hemisphereLight args={["#ffffff", "#d9d4c7", 1.6]} />
          <directionalLight position={[3, 5, 4]} intensity={1.6} />
          <directionalLight position={[-4, 2, -3]} intensity={0.6} />
          <Suspense fallback={null}>
            <Shoe model={model} colors={colors} onReady={ready} />
          </Suspense>
          <OrbitControls makeDefault enablePan={false} enableDamping={false} onStart={() => onInteract?.()} />
        </Canvas>
      </Boundary>
      {showSpinner && <Spinner />}
    </div>
  );
}

function Spinner() {
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-foreground" />
    </div>
  );
}
