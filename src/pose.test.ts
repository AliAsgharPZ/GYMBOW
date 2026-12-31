import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  clampRotation,
  jointCategoryForBone,
  loadPose,
  parsePose,
  parsePoseImport,
  resetJoint,
  romForBone,
  rotationFor,
  savePose,
  serializePose,
  setJointAxis,
  type Pose,
} from './pose.ts';

test('multi-joint pose: setting one joint preserves the others', () => {
  let pose: Pose = {};
  pose = setJointAxis(pose, 'upperarm01.L', 'z', 80);
  pose = setJointAxis(pose, 'lowerarm01.L', 'x', -90);
  pose = setJointAxis(pose, 'upperleg01.R', 'x', -60);
  // Switching selection is just reading another joint; nothing resets.
  assert.deepEqual(rotationFor(pose, 'upperarm01.L'), { x: 0, y: 0, z: 80 });
  assert.deepEqual(rotationFor(pose, 'lowerarm01.L'), { x: -90, y: 0, z: 0 });
  assert.deepEqual(rotationFor(pose, 'upperleg01.R'), { x: -60, y: 0, z: 0 });
  assert.equal(Object.keys(pose).length, 3);
});

test('resetJoint removes only that joint; zeroed joints are pruned', () => {
  let pose: Pose = {};
  pose = setJointAxis(pose, 'upperarm01.L', 'z', 80);
  pose = setJointAxis(pose, 'lowerarm01.L', 'x', -90);
  pose = resetJoint(pose, 'upperarm01.L');
  assert.deepEqual(Object.keys(pose), ['lowerarm01.L']);
  pose = setJointAxis(pose, 'lowerarm01.L', 'x', 0);
  assert.deepEqual(pose, {});
});

test('ROM categories are anatomical and differ per joint', () => {
  assert.equal(jointCategoryForBone('upperarm01.L'), 'shoulder');
  assert.equal(jointCategoryForBone('lowerarm02.R'), 'elbow');
  assert.equal(jointCategoryForBone('wrist.L'), 'wrist');
  assert.equal(jointCategoryForBone('upperleg01.L'), 'hip');
  assert.equal(jointCategoryForBone('lowerleg01.R'), 'knee');
  assert.equal(jointCategoryForBone('foot.L'), 'ankle');
  assert.equal(jointCategoryForBone('spine03'), 'spine');
  assert.equal(jointCategoryForBone('neck01'), 'neck');
  assert.equal(jointCategoryForBone('finger2-1.L'), 'finger');
  // Shoulder (ball-and-socket) moves far more than spine or wrist.
  assert.ok(romForBone('upperarm01.L').z.max > romForBone('spine03').z.max);
  assert.ok(romForBone('upperarm01.L').x.min < romForBone('wrist.L').x.min);
});

test('hinge joints clamp off-axis and hyperextension', () => {
  // Elbow: flexion to -150, almost no extension or sideways bend.
  assert.deepEqual(clampRotation('lowerarm01.L', { x: -200, y: 0, z: 90 }),
    { x: -150, y: 0, z: 10 });
  assert.equal(clampRotation('lowerarm01.L', { x: 90, y: 0, z: 0 }).x, 5);
  // Knee: flexion to +140, no hyperextension.
  assert.deepEqual(clampRotation('lowerleg01.L', { x: 200, y: 45, z: -45 }),
    { x: 140, y: 10, z: -10 });
  assert.equal(clampRotation('lowerleg01.L', { x: -90, y: 0, z: 0 }).x, -5);
});

test('setJointAxis clamps to ROM and rounds', () => {
  const pose = setJointAxis({}, 'spine03', 'x', 999.6);
  assert.equal(pose['spine03'].x, romForBone('spine03').x.max);
});

test('save/restore round-trips through serialize/parse and storage', () => {
  let pose: Pose = {};
  pose = setJointAxis(pose, 'upperarm01.R', 'z', -120);
  pose = setJointAxis(pose, 'lowerleg01.L', 'x', 75);
  assert.deepEqual(parsePose(serializePose(pose)), pose);

  const store = new Map<string, string>();
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => { store.set(key, value); },
  };
  savePose(storage, pose);
  assert.deepEqual(loadPose(storage), pose);
});

test('parsePose rejects garbage and clamps hand-edited values', () => {
  assert.deepEqual(parsePose(null), {});
  assert.deepEqual(parsePose('not json'), {});
  assert.deepEqual(parsePose('{"joints": []}'), {});
  const pose = parsePose(JSON.stringify({
    version: 1,
    joints: {
      'lowerarm01.L': { x: -999, y: 'bad', z: 999 },
      'spine03': { x: 0, y: 0, z: 0 },
      'neck01': 'nope',
    },
  }));
  assert.deepEqual(pose, { 'lowerarm01.L': { x: -150, y: 0, z: 10 } });

  // Invalid imports are null (caller keeps the current pose), while a
  // valid empty pose is {} and may legitimately clear it.
  assert.equal(parsePoseImport('not json'), null);
  assert.equal(parsePoseImport('{"version": 2, "joints": {}}'), null);
  assert.equal(parsePoseImport('{"joints": {}}'), null);
  assert.equal(parsePoseImport('{"version": 1, "joints": {"neck01": "nope"}}'), null);
  assert.deepEqual(parsePoseImport('{"version": 1, "joints": {}}'), {});
  // Unknown bones are filtered against the rig; a file with only
  // unknown bones is invalid, not an empty pose.
  const known = ['spine03', 'neck01'];
  assert.deepEqual(
    parsePoseImport('{"version": 1, "joints": {"spine03": {"x": 10}, "nope": {"x": 10}}}', known),
    { spine03: { x: 10, y: 0, z: 0 } },
  );
  assert.equal(
    parsePoseImport('{"version": 1, "joints": {"nope": {"x": 10}}}', known),
    null,
  );
});
