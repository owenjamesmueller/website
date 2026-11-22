// Part registry for the part viewer: build(name, materials, anchors) -> THREE.Group in the part's own local frame.
import { buildBoard, buildCPU, buildRAM } from "./parts_board.js";
import { buildGPU } from "./parts_gpu.js";
import { buildPSU, buildAIO } from "./parts_psu_aio.js";
import { buildCase, buildGlass } from "./parts_case.js";
import * as THREE from "three";
const REG = { board: buildBoard, cpu: buildCPU, ram: buildRAM, gpu: buildGPU, psu: buildPSU,
  aio: (M, A) => buildAIO(M, A, { rad: [0.071, 0.1445, 0.0741], path: [[0.035, -0.024, 0.024], [0.044, -0.051, 0.039], [0.066, -0.073, 0.046], [0.126, -0.075, 0.05], [0.186, -0.048, 0.059], [0.226, 0.017, 0.079], [0.244, 0.077, 0.109], [0.251, 0.122, 0.134], [0.251, 0.145, 0.141]] }),
  case: (M, A) => { const g = new THREE.Group(); g.add(buildCase(M, A)); g.add(buildGlass(M)); return g; } };
export function build(name, M, A) { return REG[name](M, A); }
