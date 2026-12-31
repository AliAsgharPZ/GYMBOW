// Multi-joint pose state and per-joint anatomical range of motion (ROM).
//
// A pose is a map of bone name -> rotation in degrees relative to the
// model's bind pose. Switching the selected bone never resets other
// joints: every entry in the map stays applied to the rig.
//
// ROM limits are conservative anatomical ranges per joint category.
// Axes follow the rig's local bone axes (Euler XYZ applied on top of the
// bind quaternion), so hinge joints (elbow, knee, fingers) are limited
// mostly to their flexion axis with small off-axis allowances.

export type JointRotation = { x: number; y: number; z: number };
export type Pose = Record<string, JointRotation>;
export type Axis = 'x' | 'y' | 'z';
export type AxisRange = { min: number; max: number };
export type JointRom = Record<Axis, AxisRange>;

export const ZERO_ROTATION: JointRotation = { x: 0, y: 0, z: 0 };
export const POSE_STORAGE_KEY = 'gymbow:pose:v1';

const range = (min: number, max: number): AxisRange => ({ min, max });
const rom = (x: AxisRange, y: AxisRange, z: AxisRange): JointRom => ({ x, y, z });

/** Anatomical ROM per joint category, in degrees. */
export const JOINT_ROM: Record<string, JointRom> = {
  // Ball-and-socket: shoulder flexion/extension, abduction, rotation.
  shoulder: rom(range(-170, 60), range(-90, 90), range(-170, 170)),
  clavicle: rom(range(-30, 30), range(-30, 30), range(-30, 30)),
  // Hinge: elbow flexion only (forearm pronation/supination on y).
  elbow: rom(range(-150, 5), range(-80, 80), range(-10, 10)),
  wrist: rom(range(-70, 80), range(-15, 15), range(-20, 35)),
  finger: rom(range(-100, 10), range(-15, 15), range(-15, 15)),
  thumb: rom(range(-60, 30), range(-45, 45), range(-45, 45)),
  // Ball-and-socket: hip flexion, extension, abduction/adduction, rotation.
  hip: rom(range(-120, 30), range(-45, 45), range(-45, 45)),
  pelvis: rom(range(-25, 25), range(-20, 20), range(-20, 20)),
  // Hinge: knee flexion only, opposite sign to the elbow on this rig.
  knee: rom(range(-5, 140), range(-10, 10), range(-10, 10)),
  ankle: rom(range(-45, 25), range(-20, 20), range(-30, 20)),
  toe: rom(range(-40, 60), range(-10, 10), range(-10, 10)),
  spine: rom(range(-25, 25), range(-20, 20), range(-20, 20)),
  neck: rom(range(-40, 45), range(-60, 60), range(-35, 35)),
  head: rom(range(-40, 45), range(-60, 60), range(-35, 35)),
  jaw: rom(range(0, 35), range(-10, 10), range(-10, 10)),
  eye: rom(range(-30, 30), range(-40, 40), range(-5, 5)),
  // Facial / soft-tissue / helper bones: small, safe movement only.
  facial: rom(range(-15, 15), range(-15, 15), range(-15, 15)),
  default: rom(range(-45, 45), range(-45, 45), range(-45, 45)),
};

/** Map a rig bone name (MakeHuman-style, e.g. `upperarm01.L`) to a ROM category. */
export function jointCategoryForBone(name: string): string {
  const n = name.toLowerCase();
  if (/^root$|^armature$/.test(n)) return 'pelvis';
  if (/clavicle/.test(n)) return 'clavicle';
  if (/shoulder|upperarm/.test(n)) return 'shoulder';
  if (/lowerarm|elbow/.test(n)) return 'elbow';
  if (/wrist|hand/.test(n)) return 'wrist';
  if (/finger1|thumb/.test(n)) return 'thumb';
  if (/finger|metacarpal/.test(n)) return 'finger';
  if (/pelvis/.test(n)) return 'pelvis';
  if (/upperleg|thigh|hip/.test(n)) return 'hip';
  if (/lowerleg|knee|shin|calf/.test(n)) return 'knee';
  if (/foot|ankle/.test(n)) return 'ankle';
  if (/toe/.test(n)) return 'toe';
  if (/spine|breast/.test(n)) return 'spine';
  if (/neck/.test(n)) return 'neck';
  if (/^head$/.test(n)) return 'head';
  if (/jaw/.test(n)) return 'jaw';
  if (/eye|oculi/.test(n)) return 'eye';
  if (/levator|temporalis|orbicularis|oris|risorius|special|tongue/.test(n)) return 'facial';
  return 'default';
}

export function romForBone(name: string): JointRom {
  return JOINT_ROM[jointCategoryForBone(name)] ?? JOINT_ROM.default;
}

export function clampAxis(bone: string, axis: Axis, value: number): number {
  const { min, max } = romForBone(bone)[axis];
  if (!Number.isFinite(value)) return 0;
  return Math.min(max, Math.max(min, Math.round(value)));
}

/** Clamp every axis of a rotation to the bone's anatomical ROM. */
export function clampRotation(bone: string, rotation: JointRotation): JointRotation {
  return {
    x: clampAxis(bone, 'x', rotation.x),
    y: clampAxis(bone, 'y', rotation.y),
    z: clampAxis(bone, 'z', rotation.z),
  };
}

const isZero = (rotation: JointRotation) =>
  rotation.x === 0 && rotation.y === 0 && rotation.z === 0;

/**
 * Return a new pose with one axis of one joint set (clamped to ROM).
 * Other joints are preserved untouched. Joints back at zero are pruned.
 */
export function setJointAxis(pose: Pose, bone: string, axis: Axis, value: number): Pose {
  const current = pose[bone] ?? ZERO_ROTATION;
  const next = clampRotation(bone, { ...current, [axis]: value });
  const result = { ...pose };
  if (isZero(next)) delete result[bone];
  else result[bone] = next;
  return result;
}

/** Return a new pose with one joint reset; other joints are preserved. */
export function resetJoint(pose: Pose, bone: string): Pose {
  if (!(bone in pose)) return pose;
  const result = { ...pose };
  delete result[bone];
  return result;
}

export function rotationFor(pose: Pose, bone: string): JointRotation {
  return pose[bone] ?? ZERO_ROTATION;
}

/** Serialize a pose for localStorage / JSON export. */
export function serializePose(pose: Pose): string {
  return JSON.stringify({ version: 1, joints: pose });
}

/**
 * Parse an imported pose file, distinguishing "invalid" from a valid
 * empty pose: returns null for corrupt JSON, unknown wrapper versions,
 * non-object joints, or a file whose entries are all unusable / not in
 * the rig (when `knownBones` is given), so callers can preserve the
 * current pose instead of clearing it. A valid empty pose returns {}.
 * Non-numeric axes are dropped and every value is clamped to the
 * bone's ROM so a hand-edited file cannot break anatomical limits.
 */
export function parsePoseImport(
  raw: string | null | undefined,
  knownBones?: Iterable<string>,
): Pose | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  let joints: unknown = data;
  if ('joints' in data || 'version' in data) {
    // Wrapped format: only version 1 is understood.
    if ((data as { version?: unknown }).version !== 1) return null;
    joints = (data as { joints?: unknown }).joints;
  }
  if (!joints || typeof joints !== 'object' || Array.isArray(joints)) return null;
  const known = knownBones ? new Set(knownBones) : null;
  const entries = Object.entries(joints as Record<string, unknown>);
  const pose: Pose = {};
  let usable = 0;
  for (const [bone, value] of entries) {
    if (known && !known.has(bone)) continue;
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
    const v = value as Partial<Record<Axis, unknown>>;
    if (!(['x', 'y', 'z'] as const).some(axis => typeof v[axis] === 'number')) continue;
    usable += 1;
    const rotation = clampRotation(bone, {
      x: typeof v.x === 'number' ? v.x : 0,
      y: typeof v.y === 'number' ? v.y : 0,
      z: typeof v.z === 'number' ? v.z : 0,
    });
    if (!isZero(rotation)) pose[bone] = rotation;
  }
  // Entries existed but none were usable (garbage values or bones that
  // are not in this rig): invalid file, not a valid empty pose.
  if (entries.length > 0 && usable === 0) return null;
  return pose;
}

/**
 * Parse a saved pose. Unknown shapes are rejected (empty pose),
 * non-numeric axes are dropped, and every value is clamped to the
 * bone's ROM so a hand-edited file cannot break anatomical limits.
 */
export function parsePose(raw: string | null | undefined): Pose {
  return parsePoseImport(raw) ?? {};
}

export function loadPose(storage: Pick<Storage, 'getItem'> | undefined): Pose {
  try {
    return parsePose(storage?.getItem(POSE_STORAGE_KEY));
  } catch {
    return {};
  }
}

export function savePose(
  storage: Pick<Storage, 'setItem'> | undefined,
  pose: Pose,
): void {
  try {
    storage?.setItem(POSE_STORAGE_KEY, serializePose(pose));
  } catch {
    /* Storage may be unavailable in private mode. */
  }
}
