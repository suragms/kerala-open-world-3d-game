import { useEffect, useRef } from "react";
import * as THREE from "three";
import {
  box,
  disposeGroup,
  initTextures,
  keralaHouse,
  landmarkModel,
  material,
  palm,
  seeded,
} from "../game/assets";
import type { Region } from "../types";

const waterThemes = ["beach", "backwater", "fishing", "dam"];

/**
 * A small, honest 3D diorama of the district: its landmark, a lane of houses,
 * palms and the surrounding landform. Drag to look around.
 */
export function DistrictPreview({ region }: { region: Region }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const div = host.current;
    if (!div) return;
    delete div.dataset.ready;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      div.dataset.unavailable = "true";
      return;
    }
    initTextures();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    div.appendChild(renderer.domElement);

    const coastal = waterThemes.includes(region.theme);
    const hill = ["tea", "dam", "park", "backwater"].includes(region.theme);
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(coastal ? "#cfe0d8" : "#d8e2cd", coastal ? 0.0085 : 0.0075);
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 900);
    const root = new THREE.Group();
    scene.add(root);

    scene.add(new THREE.HemisphereLight("#e9f3e7", "#5c5546", 2.2));
    const sun = new THREE.DirectionalLight("#ffe3b0", 3.1);
    sun.position.set(-26, 34, 22);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55 });
    sun.shadow.normalBias = 0.03;
    scene.add(sun);
    const fill = new THREE.DirectionalLight("#cfe5ef", 1.1);
    fill.position.set(22, 14, -26);
    scene.add(fill);

    const rng = seeded(
      region.id.split("").reduce((total, char) => total + char.charCodeAt(0), 41),
    );

    // Rolling ground: gentle undulation, more dramatic in the high ranges.
    const groundGeo = new THREE.PlaneGeometry(420, 420, 48, 48);
    groundGeo.rotateX(-Math.PI / 2);
    const position = groundGeo.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const z = position.getZ(i);
      const rise =
        Math.sin(x * 0.035) * Math.cos(z * 0.03) * (hill ? 2.6 : 1.1) +
        Math.sin((x + z) * 0.011) * (hill ? 3.4 : 0.9);
      position.setY(i, rise - 0.2);
    }
    groundGeo.computeVertexNormals();
    const ground = new THREE.Mesh(groundGeo, material(coastal ? "#7f8c5c" : "#6c7c4c", 0.95));
    ground.receiveShadow = true;
    root.add(ground);

    // A lane running past the site, with a soft shoulder either side.
    const lane = box(root, material("#8a8778", 0.9), 0, -0.28, 44, 9, 0.12, 92);
    lane.receiveShadow = true;
    box(root, material("#5d5d55", 0.95), 0, -0.2, 44, 7, 0.1, 92);
    for (let i = 0; i < 16; i++)
      box(root, material("#e6dfba", 0.8), 0, -0.13, i * 6 - 2, 0.16, 0.04, 2.4);

    const landmark = landmarkModel(region.theme, region.landmark);
    landmark.position.set(0, 0, -14);
    landmark.rotation.y = 0.22;
    root.add(landmark);

    if (coastal) {
      const water = new THREE.Mesh(
        new THREE.PlaneGeometry(520, 300, 1, 1),
        material("#5f8f94", 0.18, 0.35),
      );
      water.rotation.x = -Math.PI / 2;
      water.position.set(0, -1.1, 175);
      root.add(water);
      for (let i = 0; i < 5; i++) {
        const boat = new THREE.Group();
        box(boat, material("#4c3928"), 0, 0.4, 0, 3.4, 1, 11);
        box(boat, material("#cbb68b"), 0, 1.5, 0, 3, 1.9, 7);
        boat.position.set(-70 + i * 34 + rng() * 8, -0.6, 132 + (i % 3) * 16);
        boat.rotation.y = -0.5 + rng() * 0.4;
        root.add(boat);
      }
    }

    // Neighbourhood: houses on the far side of the lane, palms all around.
    for (let i = 0; i < 5; i++) {
      const home = new THREE.Group();
      keralaHouse(home, 9 + rng() * 4, 8 + rng() * 4, 3.6 + rng(), i + 3);
      home.position.set(-44 + i * 22, 0, 22 + (i % 2) * 8);
      home.rotation.y = 0.1 + rng() * 0.16;
      root.add(home);
    }
    for (let i = 0; i < 26; i++) {
      const x = -95 + rng() * 190;
      const z = -46 + rng() * 110;
      if (Math.abs(x) < 12 && z > -30 && z < -2) continue;
      palm(root, x, 0, z, 0.8 + rng() * 0.7, i + 11);
    }
    if (hill) {
      for (let i = 0; i < 7; i++) {
        const ridge = new THREE.Mesh(
          new THREE.SphereGeometry(1, 14, 9),
          material(i % 2 ? "#4d6a54" : "#5d7a5b", 0.95),
        );
        ridge.position.set(-260 + i * 92, 8, -230 - (i % 3) * 42);
        ridge.scale.set(150, 58 + (i % 2) * 26, 110);
        root.add(ridge);
      }
    } else {
      for (let i = 0; i < 12; i++) {
        const tree = new THREE.Mesh(
          new THREE.SphereGeometry(1, 10, 7),
          material("#3f5c37", 0.95),
        );
        tree.position.set(-190 + i * 34, 5, -150 - (i % 2) * 26);
        tree.scale.set(10, 6 + (i % 3) * 2, 9);
        root.add(tree);
      }
    }

    // Street furniture: a bus shelter and lamp posts give the lane a human scale.
    const shelter = new THREE.Group();
    box(shelter, material("#d9d2b4", 0.8), 0, 0.1, 0, 7, 0.2, 3);
    box(shelter, material("#3c5a50", 0.5, 0.2), 0, 2.5, -1.2, 7.4, 0.16, 3.6);
    for (const x of [-3.4, 3.4]) box(shelter, material("#6a6a5f"), x, 1.25, -1.2, 0.16, 2.5, 0.16);
    box(shelter, material("#b8873f"), 0, 1.1, 0.05, 5.2, 0.12, 0.5);
    shelter.position.set(16, 0, 14);
    shelter.rotation.y = -0.5;
    root.add(shelter);
    for (let i = 0; i < 5; i++) {
      const post = new THREE.Group();
      box(post, material("#7d8378"), 0, 2.4, 0, 0.12, 4.8, 0.12);
      box(post, material("#f4e6b4"), 0.3, 4.7, 0, 0.8, 0.14, 0.14);
      post.position.set(-38 + i * 19, 0, 20);
      root.add(post);
    }

    let yaw = 0.34;
    let dragging = false;
    let lastX = 0;
    const down = (event: PointerEvent) => {
      dragging = true;
      lastX = event.clientX;
      renderer.domElement.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!dragging) return;
      yaw += (event.clientX - lastX) * 0.006;
      lastX = event.clientX;
    };
    const up = () => {
      dragging = false;
    };
    renderer.domElement.addEventListener("pointerdown", down);
    renderer.domElement.addEventListener("pointermove", move);
    renderer.domElement.addEventListener("pointerup", up);
    renderer.domElement.addEventListener("pointercancel", up);

    const resize = () => {
      const width = div.clientWidth;
      const height = div.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(div);
    resize();

    const target = new THREE.Vector3(0, 6.2, -9);
    let frame = 0;
    let previous = 0;
    let elapsed = 0;
    const render = (time: number) => {
      frame = requestAnimationFrame(render);
      const dt = previous ? Math.min(0.05, (time - previous) / 1000) : 0;
      previous = time;
      elapsed += dt;
      if (!dragging) yaw += dt * 0.045;
      const radius = 56;
      camera.position.set(
        Math.sin(yaw) * radius,
        26 + Math.sin(elapsed * 0.22) * 1.2,
        Math.cos(yaw) * radius + 18,
      );
      camera.lookAt(target);
      if (div.dataset.ready !== "true") div.dataset.ready = "true";
      renderer.render(scene, camera);
    };
    frame = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.domElement.removeEventListener("pointerdown", down);
      renderer.domElement.removeEventListener("pointermove", move);
      renderer.domElement.removeEventListener("pointerup", up);
      renderer.domElement.removeEventListener("pointercancel", up);
      disposeGroup(root);
      sun.shadow.map?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [region]);

  return (
    <div
      className="district-preview"
      ref={host}
      aria-label={`3D view of ${region.landmark}`}
      data-ready="false"
    >
      <span className="district-preview-loading" role="status">
        Building the 3D view…
      </span>
    </div>
  );
}
