import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnatomyViewer } from 'open-anatomy-3d-react';
import 'open-anatomy-3d-react/styles.css';
import { Ruler, Scale, UserRound, Info, Scan, Activity, RotateCcw, Save, Download, Upload } from 'lucide-react';
import RiggedBodyViewer, { type RigBone } from './RiggedBodyViewer';
import {
  jointCategoryForBone, loadPose, parsePoseImport, resetJoint, romForBone,
  rotationFor, savePose, serializePose, setJointAxis, type Pose,
} from './pose';

type Presentation = 'male' | 'female';
type Build = 'slim' | 'average' | 'athletic' | 'muscular' | 'large' | 'unsure';
type Profile = { presentation: Presentation; age: string; height: string; weight: string; build: Build };
type SelectedStructure = { key: string; label: string; category: string; system: string } | null;

const storageKey = 'gymbow:body-profile';
// Accessing localStorage itself can throw (blocked cookies/private mode),
// before loadPose/savePose get a chance to catch it.
const browserStorage = (): Storage | undefined => {
  try { return localStorage; } catch { return undefined; }
};
const defaults: Profile = { presentation: 'male', age: '', height: '', weight: '', build: 'unsure' };
const readProfile = (): Profile => {
  try {
    const saved = localStorage.getItem(storageKey);
    return saved ? { ...defaults, ...JSON.parse(saved) } : defaults;
  } catch { return defaults; }
};
const joints = [
  { key: 'shoulder_l', title: 'Left shoulder' }, { key: 'shoulder_r', title: 'Right shoulder' },
  { key: 'elbow_l', title: 'Left elbow' }, { key: 'elbow_r', title: 'Right elbow' },
  { key: 'wrist_l', title: 'Left wrist' }, { key: 'wrist_r', title: 'Right wrist' },
  { key: 'hip_l', title: 'Left hip' }, { key: 'hip_r', title: 'Right hip' },
  { key: 'knee_l', title: 'Left knee' }, { key: 'knee_r', title: 'Right knee' },
  { key: 'ankle_l', title: 'Left ankle' }, { key: 'ankle_r', title: 'Right ankle' },
];
const buildLabels: Record<Build, string> = {
  slim: 'Slim', average: 'Average', athletic: 'Athletic', muscular: 'Muscular', large: 'Larger build', unsure: 'Not sure',
};
const adultBmiLabel = (bmi: number) => bmi < 18.5 ? 'Below adult reference range' : bmi < 25 ? 'Adult reference range' : bmi < 30 ? 'Above adult reference range' : 'High adult BMI range';

export default function BodyStudio() {
  const [profile, setProfile] = useState<Profile>(readProfile);
  const [selected, setSelected] = useState<SelectedStructure>(null);
  const [showJointPins, setShowJointPins] = useState(true);
  const [viewMode, setViewMode] = useState<'rig' | 'anatomy'>('rig');
  const [rigBones, setRigBones] = useState<RigBone[]>([]);
  const [selectedBone, setSelectedBone] = useState('spine05');
  // Multi-joint pose: a map of bone -> rotation, restored from
  // localStorage and saved on every change. Selecting another bone
  // never resets joints already posed.
  const [pose, setPose] = useState<Pose>(() => loadPose(browserStorage()));
  const [poseNotice, setPoseNotice] = useState('');
  const age = Number(profile.age), height = Number(profile.height), weight = Number(profile.weight);
  const validMetrics = height > 0 && weight > 0 && Number.isFinite(height) && Number.isFinite(weight);
  const bmi = validMetrics ? weight / Math.pow(height / 100, 2) : null;
  const ageProvided = profile.age.trim().length > 0;
  const isAdult = age >= 20;
  const bodyVariant = profile.build === 'unsure' ? 'average' : profile.build;
  const heightScale = height > 0 ? Math.max(0.8, Math.min(1.2, height / (profile.presentation === 'male' ? 175 : 165))) : 1;
  const update = <K extends keyof Profile>(key: K, value: Profile[K]) => setProfile(current => ({ ...current, [key]: value }));
  const handleBones = useCallback((bones: RigBone[]) => {
    setRigBones(bones);
    setSelectedBone(current => bones.some(bone => bone.name === current)
      ? current
      : bones.find(bone => /spine/i.test(bone.name))?.name ?? bones[0]?.name ?? '');
  }, []);

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(profile)); } catch { /* Storage may be unavailable in private mode. */ }
  }, [profile]);

  useEffect(() => { savePose(browserStorage(), pose); }, [pose]);

  const jointRotation = rotationFor(pose, selectedBone);
  const jointRom = romForBone(selectedBone);
  const posedCount = Object.keys(pose).length;
  const exportPose = () => {
    const blob = new Blob([serializePose(pose)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'gymbow-pose.json';
    link.click();
    URL.revokeObjectURL(url);
    setPoseNotice('Pose exported as gymbow-pose.json');
  };
  const importPose = async (file: File | undefined) => {
    if (!file) return;
    // Filter against the rig's bones once they are known; an invalid
    // file (null) must never clear the current pose or its auto-save.
    const imported = parsePoseImport(
      await file.text(),
      rigBones.length ? rigBones.map(bone => bone.name) : undefined,
    );
    if (imported === null) {
      setPoseNotice('No valid pose found in that file; current pose kept');
      return;
    }
    setPose(imported);
    setPoseNotice(Object.keys(imported).length
      ? `Imported pose with ${Object.keys(imported).length} posed joint(s)`
      : 'Imported empty pose');
  };

  const pins = useMemo(() => showJointPins ? joints.map(joint => ({
    key: joint.key, title: joint.title, items: ['Major joint landmark · educational reference'],
  })) : [], [showJointPins]);

  return <section className="body-studio">
    <div className="page-title">
      <div className="eyebrow">ATHLETE PROFILE · ANATOMY STUDIO <span className="eyebrow-line"/></div>
      <h1>UNDERSTAND<br/><em>YOUR BODY.</em></h1>
      <p className="lead">Explore a detailed, interactive anatomical reference. Rotate the body, isolate systems and select individual structures.</p>
    </div>

    <div className="body-studio-grid">
      <div className="body-viewer-panel anatomy-panel">
        <div className="body-viewer-top">
          <span><Scan size={15}/> FULL 3D ANATOMY ATLAS</span>
          <span>DRAG · ORBIT · SELECT · ZOOM</span>
        </div>
        <div className="body-model-mode-switch">
          <button type="button" className={viewMode === 'rig' ? 'active' : ''} onClick={() => setViewMode('rig')}>RIGGED BODY</button>
          <button type="button" className={viewMode === 'anatomy' ? 'active' : ''} onClick={() => setViewMode('anatomy')}>ANATOMY ATLAS</button>
        </div>
        {viewMode === 'rig' ? <>
          <div className="body-viewer-top"><span><Scan size={15}/> FULL SKELETON · SKINNED MODEL</span><span>DRAG · ORBIT · SELECT JOINT</span></div>
          <RiggedBodyViewer
            modelUrl={`/models/gymbow-${profile.presentation}-${bodyVariant}.glb`}
            selectedBone={selectedBone}
            pose={pose}
            onBones={handleBones}
            onLoadError={() => undefined}
            heightScale={heightScale}
          />
          <div className="rig-controls">
            <div className="rig-controls-head"><span className="eyebrow">JOINT ARTICULATION</span><span>{rigBones.length || '—'} BONES · {posedCount} POSED</span></div>
            <label className="body-field">SELECT BONE / JOINT
              <select value={selectedBone} onChange={event => setSelectedBone(event.target.value)}>
                {rigBones.map(bone => <option key={bone.name} value={bone.name}>{bone.category} · {bone.name}</option>)}
              </select>
            </label>
            {(['x', 'y', 'z'] as const).map(axis => <label className="joint-axis-control" key={axis}>
              <span>{axis.toUpperCase()} AXIS <b>{jointRotation[axis]}°</b> <small>ROM {jointRom[axis].min}°…{jointRom[axis].max}°</small></span>
              <input type="range" min={jointRom[axis].min} max={jointRom[axis].max} step="1" value={jointRotation[axis]} onChange={event => setPose(current => setJointAxis(current, selectedBone, axis, Number(event.target.value)))}/>
            </label>)}
            <div className="pose-actions">
              <button type="button" className="anatomy-clear" onClick={() => setPose(current => resetJoint(current, selectedBone))}><RotateCcw size={13}/> RESET JOINT</button>
              <button type="button" className="anatomy-clear" onClick={() => { setPose({}); setPoseNotice('Pose cleared'); }}><RotateCcw size={13}/> RESET POSE</button>
              <button type="button" className="anatomy-clear" onClick={() => { savePose(browserStorage(), pose); setPoseNotice('Pose saved'); }}><Save size={13}/> SAVE POSE</button>
              <button type="button" className="anatomy-clear" onClick={exportPose}><Download size={13}/> EXPORT JSON</button>
              <label className="anatomy-clear pose-import"><Upload size={13}/> IMPORT JSON
                <input type="file" accept="application/json,.json" hidden onChange={event => { void importPose(event.target.files?.[0]); event.target.value = ''; }}/>
              </label>
            </div>
            {poseNotice && <p className="rig-help" role="status">{poseNotice}</p>}
            <p className="rig-help">Multi-joint pose: every posed joint ({jointCategoryForBone(selectedBone)} ROM shown for the selected bone) stays applied when you select another bone. The pose is saved automatically and restored on reload; export/import shares it as JSON. Sliders are clamped to each joint's anatomical range of motion.</p>
          </div>
        </> : <div className="anatomy-viewer-shell">
          <AnatomyViewer
            sex={profile.presentation}
            onSexChange={(sex: Presentation) => update('presentation', sex)}
            pins={pins}
            onStructureClick={(key, structure) => setSelected({ key, label: structure.label, category: structure.category, system: structure.system })}
            hoverHint="Click to inspect"
            hoverColor="#7b61ff"
            highlightColor="#7b61ff"
            showSexToggle={true}
            showLayerToggles={true}
            showRotateControl={true}
            showZoomControls={true}
            className="gymbow-anatomy-viewer"
            modelUrls={{ male: "/models/anatomy-male.glb", female: "/models/anatomy-female.glb" }}
          />
        </div>}
        <div className="anatomy-selection">
          {selected ? <>
            <div className="anatomy-selection-icon"><Activity size={17}/></div>
            <div className="anatomy-selection-copy">
              <span className="eyebrow">{selected.system} · {selected.category}</span>
              <strong>{selected.label}</strong>
              <small>Structure ID: {selected.key}</small>
            </div>
            <button type="button" className="anatomy-clear" onClick={() => setSelected(null)}>CLEAR</button>
          </> : <>
            <div className="anatomy-selection-icon"><Info size={17}/></div>
            <div className="anatomy-selection-copy">
              <strong>Select any visible anatomical structure</strong>
              <small>Hover to identify · click to inspect · use the layer controls to isolate systems</small>
            </div>
          </>}
        </div>
        <div className="anatomy-tools-row">
          <label className="anatomy-check">
            <input type="checkbox" checked={showJointPins} onChange={event => setShowJointPins(event.target.checked)}/>
            <span>Show 12 major joint landmarks</span>
          </label>
          <span className="anatomy-count">147 CATALOGUED STRUCTURES</span>
        </div>
        <p className="body-model-caption">Male and female reference atlases · separate anatomical meshes · educational visualization, not a medical diagnostic tool.</p>
      </div>

      <aside className="body-profile-panel">
        <div className="body-profile-heading"><UserRound size={17}/><div><span className="eyebrow">YOUR BODY PROFILE</span><h3>PERSONAL METRICS</h3></div></div>
        <label className="body-field">BODY MODEL
          <select value={profile.presentation} onChange={event => update('presentation', event.target.value as Presentation)}>
            <option value="male">Male anatomy</option><option value="female">Female anatomy</option>
          </select>
        </label>
        <label className="body-field">AGE
          <div className="body-input-wrap"><input type="number" min="2" max="120" inputMode="numeric" placeholder="—" value={profile.age} onChange={event => update('age', event.target.value)}/><span>YEARS</span></div>
        </label>
        <div className="body-measure-row">
          <label className="body-field">HEIGHT
            <div className="body-input-wrap"><input type="number" min="50" max="260" inputMode="decimal" placeholder="—" value={profile.height} onChange={event => update('height', event.target.value)}/><span>CM</span></div>
          </label>
          <label className="body-field">WEIGHT
            <div className="body-input-wrap"><input type="number" min="10" max="400" inputMode="decimal" placeholder="—" value={profile.weight} onChange={event => update('weight', event.target.value)}/><span>KG</span></div>
          </label>
        </div>
        <div className="bmi-card">
          <div className="bmi-label"><Scale size={14}/> BODY MASS INDEX <span>CALCULATED</span></div>
          <div className="bmi-value">{bmi !== null && Number.isFinite(bmi) ? bmi.toFixed(1) : '—'} <small>kg/m²</small></div>
          {bmi === null ? <div className="bmi-range">Enter height and weight to calculate BMI.</div>
            : !ageProvided ? <div className="bmi-range">Enter age to interpret BMI correctly.</div>
            : !isAdult ? <div className="bmi-range">For ages 2–19, BMI is interpreted using age- and sex-specific growth percentiles. This number is not classified with adult cutoffs.</div>
            : <div className="bmi-range">{adultBmiLabel(bmi)}</div>}
        </div>
        <div className="body-shape-label"><span>HOW DO YOU DESCRIBE YOUR BUILD?</span><small>SELF-SELECTED</small></div>
        <div className="body-shape-options body-build-options">
          {(Object.keys(buildLabels) as Build[]).map(build => <button key={build} type="button" className={profile.build === build ? 'selected' : ''} onClick={() => update('build', build)}>{buildLabels[build]}</button>)}
        </div>
        <div className="body-profile-note"><Ruler size={14}/><span>Body build is self-reported and stored separately from BMI. BMI does not estimate muscle mass or body-fat percentage. Body metrics are stored separately. The model switches between five generated body-build profiles for each anatomy type. Entered height scales the model proportionally; weight is shown as a metric and is not treated as a direct body-fat measurement.</span></div>
      </aside>
    </div>
    <div className="anatomy-attribution">3D anatomy data: Open Anatomy 3D · Models adapted from BodyParts3D, HuBMAP Human Reference Atlas and MakeHuman · CC BY 4.0. For educational visualization only.</div>
  </section>;
}
