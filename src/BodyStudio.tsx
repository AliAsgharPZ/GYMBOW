import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCcw, Move3D, UserRound, Ruler, Scale } from 'lucide-react';

type Shape = 'lean' | 'average' | 'muscular' | 'fuller';
type Presentation = 'male' | 'female';
const storageKey = 'gymbow:body-profile';
const defaults = { presentation: 'male' as Presentation, shape: 'muscular' as Shape, age: 18, height: 175, weight: 72 };
const readProfile = () => { try { return { ...defaults, ...JSON.parse(localStorage.getItem(storageKey) || '{}') }; } catch { return defaults; } };
const adultBmiLabel = (bmi: number) => bmi < 18.5 ? 'Below adult reference range' : bmi < 25 ? 'Adult reference range' : bmi < 30 ? 'Above adult reference range' : 'High adult BMI range';

function ellipsoid(parent: THREE.Group, x: number, y: number, z: number, sx: number, sy: number, sz: number, material: THREE.Material, seg = 28) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, seg, Math.max(16, Math.floor(seg * .7))), material);
  mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function link(parent: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material) {
  const direction = new THREE.Vector3().subVectors(b, a), length = direction.length();
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, Math.max(.01, length - radius * 2), 8, 16), material);
  mesh.position.copy(a).add(b).multiplyScalar(.5); mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize()); mesh.castShadow = true; parent.add(mesh); return mesh;
}
function makeBody(root: THREE.Group, presentation: Presentation, shape: Shape) {
  const skin = new THREE.MeshStandardMaterial({ color: '#c99578', roughness: .78 });
  const muscle = new THREE.MeshStandardMaterial({ color: '#b67d65', roughness: .82 });
  const shadow = new THREE.MeshStandardMaterial({ color: '#98644f', roughness: .85 });
  const shorts = new THREE.MeshStandardMaterial({ color: '#252525', roughness: .9 });
  const shoe = new THREE.MeshStandardMaterial({ color: '#e8e8e8', roughness: .8 });
  const female = presentation === 'female';
  const ratios = { lean: .88, average: 1, muscular: 1.16, fuller: 1.27 }[shape];
  const shoulder = (female ? .39 : .46) * ratios;
  const hip = (female ? .37 : .31) * (shape === 'fuller' ? 1.12 : 1);
  const torso = (shape === 'fuller' ? 1.13 : shape === 'lean' ? .9 : ratios);
  // Torso, pelvis and neck are independent watertight-looking 3D volumes, not a 2D silhouette.
  ellipsoid(root, 0, 1.48, 0, shoulder * .94, .42 * torso, .205 * torso, skin);
  ellipsoid(root, 0, 1.08, 0, hip, .25 * (shape === 'fuller' ? 1.12 : 1), .19 * torso, skin);
  ellipsoid(root, 0, 1.72, 0, shoulder, .22 * ratios, .20 * ratios, skin);
  ellipsoid(root, 0, 1.93, 0, .105, .13, .11, skin);
  ellipsoid(root, 0, 2.13, 0, .145, .19, .145, skin);
  // Pectorals / deltoids / abdominal forms add anatomical depth while remaining stylized.
  ellipsoid(root, -.145, 1.55, .176, .17 * ratios, .12 * ratios, .07, muscle);
  ellipsoid(root, .145, 1.55, .176, .17 * ratios, .12 * ratios, .07, muscle);
  ellipsoid(root, -.205, 1.72, 0, .14 * ratios, .15 * ratios, .16, muscle);
  ellipsoid(root, .205, 1.72, 0, .14 * ratios, .15 * ratios, .16, muscle);
  for (let i = 0; i < 3; i++) {
    ellipsoid(root, -.07, 1.39 - i * .105, .185, .052 * ratios, .043, .035, shadow, 20);
    ellipsoid(root, .07, 1.39 - i * .105, .185, .052 * ratios, .043, .035, shadow, 20);
  }
  // Arms: shoulder to elbow to wrist, with hands.
  for (const side of [-1, 1]) {
    const s = side;
    const shoulderPoint = new THREE.Vector3(s * shoulder * .95, 1.69, 0);
    const elbow = new THREE.Vector3(s * (shoulder + .19), 1.34, .015);
    const wrist = new THREE.Vector3(s * (shoulder + .24), .99, .035);
    const armR = .078 * ratios;
    ellipsoid(root, shoulderPoint.x, shoulderPoint.y, shoulderPoint.z, .115 * ratios, .13 * ratios, .12, muscle);
    link(root, shoulderPoint, elbow, armR, skin);
    ellipsoid(root, elbow.x, elbow.y, elbow.z, .075, .075, .075, skin, 20);
    link(root, elbow, wrist, armR * .78, skin);
    ellipsoid(root, wrist.x, wrist.y - .08, wrist.z, .065, .105, .045, skin, 20);
    // Legs and feet.
    const hipPoint = new THREE.Vector3(s * hip * .55, 1.02, 0);
    const knee = new THREE.Vector3(s * .17, .57, .015);
    const ankle = new THREE.Vector3(s * .18, .12, .02);
    ellipsoid(root, hipPoint.x, hipPoint.y, hipPoint.z, .14 * ratios, .19, .14, muscle);
    link(root, hipPoint, knee, .115 * ratios, skin);
    ellipsoid(root, knee.x, knee.y, knee.z, .09, .09, .09, skin, 20);
    link(root, knee, ankle, .075 * ratios, skin);
    ellipsoid(root, ankle.x, .035, .105, .09, .07, .16, shoe, 20);
  }
  // Simple fitted shorts keep the groin covered and visually distinguish the pelvis.
  ellipsoid(root, 0, 1.01, 0, hip * 1.02, .19, .205, shorts);
  root.traverse(o => { if ((o as THREE.Mesh).isMesh) { (o as THREE.Mesh).geometry.computeVertexNormals(); } });
}

export default function BodyStudio() {
  const host = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{ renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; controls: OrbitControls; root: THREE.Group } | null>(null);
  const [profile, setProfile] = useState(readProfile);
  const [view, setView] = useState<'front' | 'side' | 'back'>('front');
  const bmi = profile.weight / Math.pow(profile.height / 100, 2);
  const set = (key: keyof typeof defaults, value: string | number) => setProfile(p => ({ ...p, [key]: value }));
  useEffect(() => { localStorage.setItem(storageKey, JSON.stringify(profile)); }, [profile]);
  useEffect(() => {
    const el = host.current; if (!el) return;
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#f0f0ee');
    const camera = new THREE.PerspectiveCamera(34, el.clientWidth / el.clientHeight, .1, 100); camera.position.set(0, 1.25, 5.5);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }); renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); renderer.setSize(el.clientWidth, el.clientHeight); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; el.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xffffff, 0xb6aca3, 2));
    const key = new THREE.DirectionalLight(0xffffff, 3.2); key.position.set(3, 5, 4); key.castShadow = true; scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 1.4); fill.position.set(-4, 2, -3); scene.add(fill);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(2.2, 64), new THREE.MeshStandardMaterial({ color: '#dededb', roughness: 1 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -.04; floor.receiveShadow = true; scene.add(floor);
    const root = new THREE.Group(); scene.add(root); makeBody(root, profile.presentation, profile.shape);
    const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.dampingFactor = .07; controls.target.set(0, 1.1, 0); controls.minDistance = 2.7; controls.maxDistance = 8; controls.maxPolarAngle = Math.PI * .88; controls.minPolarAngle = .18; controls.update();
    const resize = () => { if (!el) return; camera.aspect = el.clientWidth / el.clientHeight; camera.updateProjectionMatrix(); renderer.setSize(el.clientWidth, el.clientHeight); };
    const observer = new ResizeObserver(resize); observer.observe(el);
    let frame = 0; const animate = () => { frame = requestAnimationFrame(animate); controls.update(); renderer.render(scene, camera); }; animate();
    sceneRef.current = { renderer, scene, camera, controls, root };
    return () => { cancelAnimationFrame(frame); observer.disconnect(); controls.dispose(); renderer.dispose(); root.traverse(o => { if ((o as THREE.Mesh).isMesh) { (o as THREE.Mesh).geometry.dispose(); const m = (o as THREE.Mesh).material; if (Array.isArray(m)) m.forEach(x => x.dispose()); else m.dispose(); } }); if (el.contains(renderer.domElement)) el.removeChild(renderer.domElement); sceneRef.current = null; };
  }, [profile.presentation, profile.shape]);
  useEffect(() => {
    const s = sceneRef.current; if (!s) return;
    const positions = { front: [0, 1.25, 5.5], side: [5.5, 1.25, 0], back: [0, 1.25, -5.5] } as const;
    const [x,y,z] = positions[view]; s.camera.position.set(x,y,z); s.controls.target.set(0,1.1,0); s.controls.update();
  }, [view]);
  const reset = () => { setView('front'); const s = sceneRef.current; if (s) { s.camera.position.set(0,1.25,5.5); s.controls.target.set(0,1.1,0); s.controls.update(); } };
  return <section className="body-studio">
    <div className="page-title"><div className="eyebrow">ATHLETE PROFILE · 3D BODY STUDIO <span className="eyebrow-line"/></div><h1>KNOW YOUR<br/><em>FRAME.</em></h1><p className="lead">A real-time 3D body model. Drag to rotate freely, pinch or scroll to zoom, and set a body profile that reflects you.</p></div>
    <div className="body-studio-grid">
      <div className="body-viewer-panel">
        <div className="body-viewer-top"><span><Move3D size={15}/> INTERACTIVE 3D MODEL</span><span>DRAG · ROTATE · ZOOM</span></div>
        <div className="body-viewer" ref={host}><div className="body-viewer-watermark">GYMBOW / BODY ENGINE</div></div>
        <div className="body-view-controls">
          {(['front','side','back'] as const).map(v=><button key={v} className={view===v?'active':''} onClick={()=>setView(v)}>{v==='front'?'FRONT':v==='side'?'SIDE':'BACK'}</button>)}
          <button onClick={reset}><RotateCcw size={13}/> RESET VIEW</button>
        </div>
        <p className="body-model-caption">Parametric 3D model · Freely orbitable · Stylized anatomical visualization, not a body scan</p>
      </div>
      <aside className="body-profile-panel">
        <div className="body-profile-heading"><UserRound size={17}/><div><span className="eyebrow">YOUR BODY PROFILE</span><h3>BUILD YOUR MODEL</h3></div></div>
        <label className="body-field">BODY PRESENTATION<select value={profile.presentation} onChange={e=>set('presentation',e.target.value)}><option value="male">Male</option><option value="female">Female</option></select></label>
        <label className="body-field">AGE <div className="body-input-wrap"><input type="number" min="5" max="100" value={profile.age} onChange={e=>set('age',Math.max(5,Number(e.target.value)))}/><span>YEARS</span></div></label>
        <div className="body-measure-row">
          <label className="body-field">HEIGHT <div className="body-input-wrap"><input type="number" min="80" max="250" value={profile.height} onChange={e=>set('height',Math.max(80,Number(e.target.value)))}/><span>CM</span></div></label>
          <label className="body-field">WEIGHT <div className="body-input-wrap"><input type="number" min="15" max="350" value={profile.weight} onChange={e=>set('weight',Math.max(15,Number(e.target.value)))}/><span>KG</span></div></label>
        </div>
        <div className="bmi-card"><div className="bmi-label"><Scale size={14}/> BODY MASS INDEX <span>ESTIMATE</span></div><div className="bmi-value">{Number.isFinite(bmi)?bmi.toFixed(1):'—'} <small>kg/m²</small></div>{profile.age >= 18 ? <div className="bmi-range">{adultBmiLabel(bmi)}</div> : <div className="bmi-range">Under 18: BMI must be interpreted by age- and sex-specific percentile, not adult cutoffs.</div>}</div>
        <div className="body-shape-label"><span>HOW WOULD YOU DESCRIBE YOUR BUILD?</span><small>SELF-IDENTIFICATION</small></div>
        <div className="body-shape-options">{([{id:'lean',label:'Lean'},{id:'average',label:'Average'},{id:'muscular',label:'Muscular'},{id:'fuller',label:'Fuller build'}] as const).map(o=><button key={o.id} className={profile.shape===o.id?'selected':''} onClick={()=>set('shape',o.id)}>{o.label}</button>)}</div>
        <div className="body-profile-note"><Ruler size={14}/><span>BMI is a screening measure, not a body-fat measurement or diagnosis. Your self-selected build controls the model silhouette; BMI is displayed separately and never overrides your choice.</span></div>
      </aside>
    </div>
  </section>;
}
