import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

export type RigBone = { name: string; category: string };
export type { JointRotation, Pose } from './pose';
import type { Pose } from './pose';

type Props = {
  modelUrl: string;
  selectedBone: string;
  /** Full multi-joint pose: every entry stays applied to the rig. */
  pose: Pose;
  onBones: (bones: RigBone[]) => void;
  onLoadError: () => void;
  heightScale: number;
};

function RiggedModel({ modelUrl, pose, onBones, heightScale }: Omit<Props, 'onLoadError'>) {
  const { scene } = useGLTF(modelUrl);
  const model = useMemo(() => SkeletonUtils.clone(scene) as THREE.Group, [scene]);
  const bindRotations = useRef(new Map<string, THREE.Quaternion>());

  useEffect(() => { model.scale.set(1, heightScale, 1); }, [model, heightScale]);

  useEffect(() => {
    const bones: RigBone[] = [];
    const originals = new Map<string, THREE.Quaternion>();
    model.traverse((node) => {
      if ((node as THREE.Bone).isBone) {
        const bone = node as THREE.Bone;
        bones.push({ name: bone.name, category: categoryForBone(bone.name) });
        originals.set(bone.name, bone.quaternion.clone());
      }
    });
    bindRotations.current = originals;
    bones.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
    onBones(bones);
  }, [model, onBones]);

  // Apply the whole pose: reset every bone to its bind rotation, then
  // apply each posed joint, so switching selection or removing a joint
  // never leaves stale rotations and other joints are never reset.
  useEffect(() => {
    model.traverse((node) => {
      if (!(node as THREE.Bone).isBone) return;
      const bone = node as THREE.Bone;
      const bind = bindRotations.current.get(bone.name);
      if (!bind) return;
      const rotation = pose[bone.name];
      if (!rotation) {
        bone.quaternion.copy(bind);
        return;
      }
      const delta = new THREE.Quaternion().setFromEuler(new THREE.Euler(
        THREE.MathUtils.degToRad(rotation.x),
        THREE.MathUtils.degToRad(rotation.y),
        THREE.MathUtils.degToRad(rotation.z),
        'XYZ',
      ));
      bone.quaternion.copy(bind).multiply(delta);
    });
    model.updateMatrixWorld(true);
  }, [model, pose]);

  return <primitive object={model} />;
}

function categoryForBone(name: string) {
  const n = name.toLowerCase();
  if (/finger|thumb|index|middle|ring|pinky|metacarpal/.test(n)) return 'Hands & fingers';
  if (/toe|foot|ankle/.test(n)) return 'Feet & toes';
  if (/arm|shoulder|clavicle|elbow|wrist|hand|upperarm|lowerarm/.test(n)) return 'Arms & shoulders';
  if (/leg|thigh|knee|hip|pelvis|upperleg|lowerleg/.test(n)) return 'Legs & hips';
  if (/spine|neck|head|jaw|eye|tongue/.test(n)) return 'Torso & head';
  return 'Other / facial';
}

function Scene({ modelUrl, selectedBone, pose, onBones, heightScale }: Omit<Props, 'onLoadError'>) {
  const { camera } = useThree();
  useEffect(() => { camera.position.set(0, 1.0, 3.2); camera.lookAt(0, 0.9, 0); }, [camera]);
  return <>
    <ambientLight intensity={1.35} />
    <directionalLight position={[3, 5, 4]} intensity={2.2} />
    <directionalLight position={[-3, 2, -2]} intensity={0.75} />
    <Suspense fallback={null}>
      <RiggedModel modelUrl={modelUrl} selectedBone={selectedBone} pose={pose} onBones={onBones} heightScale={heightScale} />
    </Suspense>
    <OrbitControls makeDefault enableDamping minDistance={1.6} maxDistance={5.5} target={[0, 0.9, 0]} />
  </>;
}

class ModelErrorBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() {
    if (this.state.failed) return <div className="rig-model-unavailable">
      <strong>Rigged body model is not available yet.</strong>
      <span>The model-generation workflow must finish before this viewer can load.</span>
    </div>;
    return this.props.children;
  }
}

export default function RiggedBodyViewer(props: Props) {
  return <ModelErrorBoundary key={props.modelUrl} onError={props.onLoadError}>
    <div className="rigged-body-canvas">
      <Canvas camera={{ position: [0, 1, 3.2], fov: 34 }} dpr={[1, 1.7]}>
        <Scene {...props} />
      </Canvas>
    </div>
  </ModelErrorBoundary>;
}

export function boneGroupLabel(category: string) { return category; }
