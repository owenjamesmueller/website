// The whole build at its home (assembled) positions: case, glass, 7 parts, sleeved cables, riser ribbon.
import * as THREE from "three";
import { materials, add, box, tube } from "./lib.js";
import { buildBoard, buildCPU, buildRAM } from "./parts_board.js";
import { buildGPU } from "./parts_gpu.js";
import { buildPSU, buildAIO } from "./parts_psu_aio.js";
import { buildCase, buildGlass, CASE } from "./parts_case.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// home positions (metres, world). Layout notes in FACTS.md.
export const HOME = {
  board: V(-0.205, 0.372, 0), cpu: V(-0.076, 0.283, 0.002), ram1: V(-0.012, 0.2945, 0.0035), ram2: V(0.006, 0.2945, 0.0035),
  gpu: V(-0.074, 0.127, 0.113), psu: V(-0.152, 0.122, -0.102), aio: V(-0.076, 0.283, 0.0064),
};
const RAD = [-0.015, 0.4275, 0.0805];
const TUBE = [[-0.041, 0.259, 0.03], [-0.036, 0.224, 0.04], [-0.012, 0.207, 0.05], [0.05, 0.206, 0.056], [0.11, 0.232, 0.068], [0.145, 0.3, 0.1], [0.16, 0.36, 0.135], [0.168, 0.398, 0.147], [0.168, 0.428, 0.147]];   // under the DIMMs, clear of the fan frame and the corner glass

// a sleeved bundle: n wires around a centre path, each its own tube so it can be drawn on
function bundle(parent, M, pts, cols, rows, r, axis) {
  const g = new THREE.Group(); parent.add(g); g.userData.wires = [];
  const a = new THREE.Vector3(...axis).normalize();
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const ox = (i - (cols - 1) / 2) * r * 2.05, oy = (j - (rows - 1) / 2) * r * 2.05;
    const P = pts.map((q, k) => { const t = k / (pts.length - 1), d = new THREE.Vector3(q[0], q[1], q[2]);
      const s = Math.min(1, Math.min(t, 1 - t) * 6 + 0.35);      // wires gather toward the plugs
      return [d.x + a.x * ox * s + (a.y ? 0 : 0), d.y + a.y * ox * s + oy * s * (a.y ? 0 : 1), d.z + a.z * ox * s + oy * s * (a.y ? 1 : 0)]; });
    const m = add(g, tube(P, r, 120, 8), M.sleeve, 0, 0, 0); m.castShadow = false; g.userData.wires.push(m);
  }
  return g;
}

export function buildWorld(scene) {
  const M = materials(), A = { rgb: [] }, P = {};
  P.case = buildCase(M, A); scene.add(P.case);
  P.glass = buildGlass(M); scene.add(P.glass);
  const put = (k, g, rot) => { g.position.copy(HOME[k]); if (rot) g.quaternion.copy(rot); g.userData.home = HOME[k].clone(); g.userData.q = g.quaternion.clone(); scene.add(g); P[k] = g; return g; };
  const Ab = { rgb: A.rgb }; put("board", buildBoard(M, Ab)); Object.assign(A, { board: Ab });
  put("cpu", buildCPU(M));
  const qRam = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)));
  put("ram1", buildRAM(M, A), qRam); put("ram2", buildRAM(M, A), qRam);
  const Ag = { rgb: A.rgb }; put("gpu", buildGPU(M, Ag)); A.gpu = Ag;
  const Ap = { rgb: A.rgb }; put("psu", buildPSU(M, Ap), new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2)); A.psu = Ap;
  const o = HOME.aio, Aa = { rgb: A.rgb };
  put("aio", buildAIO(M, Aa, { rad: [RAD[0] - o.x, RAD[1] - o.y, RAD[2] - o.z], path: TUBE.map(([x, y, z]) => [x - o.x, y - o.y, z - o.z]) })); A.aio = Aa;
  // the AIO is drawn with its tubes; they bend on the way in, so main.js can blend them
  // ---- cables: white sleeved, PSU (top sockets) -> rear chamber -> tray grommets -> board / GPU ----
  const CAB = new THREE.Group(); scene.add(CAB); P.cables = CAB;
  A.cab = [
    bundle(CAB, M, [[-0.098, 0.203, -0.09], [-0.098, 0.24, -0.088], [-0.02, 0.27, -0.05], [0.05, 0.29, -0.025], [0.055, 0.291, -0.006], [0.055, 0.292, 0.02], [0.045, 0.292, 0.03], [0.0315, 0.292, 0.03], [0.0315, 0.292, 0.0135]], 6, 2, 0.0017, [0, 1, 0]),
    bundle(CAB, M, [[-0.118, 0.203, -0.084], [-0.118, 0.25, -0.075], [-0.15, 0.36, -0.04], [-0.15, 0.385, -0.015], [-0.15, 0.385, -0.004], [-0.148, 0.384, 0.018], [-0.146, 0.369, 0.03], [-0.146, 0.368, 0.0125]], 4, 2, 0.0016, [1, 0, 0]),
    bundle(CAB, M, [[-0.118, 0.203, -0.104], [-0.118, 0.225, -0.098], [-0.06, 0.215, -0.08], [0.02, 0.16, -0.04], [0.055, 0.145, -0.02], [0.055, 0.145, -0.004], [0.06, 0.145, 0.03], [0.092, 0.16, 0.065], [0.07, 0.2, 0.1], [-0.01, 0.212, 0.109], [-0.039, 0.214, 0.109], [-0.039, 0.198, 0.109]], 4, 2, 0.0016, [1, 0, 0]),
  ];
  // ---- PCIe 4.0 riser: plug in the board's top x16 slot, ribbons down behind the GPU to the floor connector ----
  const R = A.riser; R.userData.ribbons = [];
  const plug = box(R, 0.09, 0.012, 0.016, M.blackMatte, -0.108, 0.1925, 0.019, { r: 0.0015 }); R.userData.plug = plug;
  for (let i = 0; i < 5; i++) { const x = -0.118 + i * 0.006 - 0.012;
    const pts = [[x + 0.01, 0.1925, 0.027], [x + 0.01, 0.178, 0.04], [x + 0.005, 0.12, 0.046], [x - 0.005, 0.07, 0.05], [x - 0.01, 0.052, 0.066], [x - 0.012, 0.054, 0.086]];
    const m = add(R, tube(pts, 0.0026, 90, 8), i % 2 ? M.blackMatte : M.whiteMatte, 0, 0, 0); m.castShadow = false; R.userData.ribbons.push(m); }
  // spinning things
  const spin = [...A.gpu.gpuRotors.map(([r, s]) => [r, 0.9 * s]), ...A.aio.aioRotors.map(([r]) => [r, 0.7]), [A.psu.psuFan, 0.5]];
  return { M, P, A, spin, CASE, HOME };
}
