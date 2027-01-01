// 只打包遊戲用到的部分，檔案比較小。要用新的 THREE 功能，先加在這裡再重新打包。
export {
  ACESFilmicToneMapping, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry,
  DirectionalLight, DoubleSide, Group, HemisphereLight, InstancedMesh, LatheGeometry, MathUtils, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PCFShadowMap, PMREMGenerator, PerspectiveCamera, PlaneGeometry, PointLight, QuadraticBezierCurve3, Raycaster,
  RepeatWrapping, SRGBColorSpace, Scene, Shape, ShapeGeometry, SphereGeometry, SplineCurve, TorusGeometry, TubeGeometry,
  Vector2, Vector3, WebGLRenderer,
} from 'three';
export { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
export { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
