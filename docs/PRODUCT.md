# GYMBOW v0.1.0 — Product scope

## Product promise
A local-first athlete workspace for exploring the body, manually editing movement, planning training, recording nutrition and recovery, and tracking progress.

## Product areas

1. **Body Studio** — offline male/female rigged 3D models with five generated body-build presets each; orbit and zoom; proportional height scaling; independent bone rotation controls for the available full rig, including finger and toe bones; separate anatomical atlas with selectable structures and layer isolation. The atlas and skinned rig are separate educational visualizations.
2. **Athlete profile** — age, height, weight, sex-specific body presentation and self-selected body build. BMI is calculated from height and weight but is not used as a body-fat estimate; adult cutoffs are not applied to users under 20.
3. **Movement Lab** — manual landmark editing, draggable joints, 2D joint-angle calculations, named keyframes and JSON export. No camera, video import, recording or MediaPipe.
4. **Training** — workout templates, exercise prescriptions, session timer and completion records.
5. **Nutrition** — portion-scaled food diary, calories, macros and configurable targets.
6. **Recovery** — manual sleep log, hydration and recovery checklist.
7. **Progress** — weight inputs, session summaries and visual trends, with illustrative data clearly distinguished from measurements.

## Accuracy boundaries
Food composition values are generic estimates. The readiness score and sample trend charts are illustrative and must not be presented as measured data. Sleep is manually logged. BMI does not estimate body fat or muscle mass. The app does not provide medical advice.

## Platform boundary
User data is stored locally in the current browser/app installation. Authentication, cloud sync, health platform imports, wearable data, barcode services and multi-device backup are outside v0.1.0.
