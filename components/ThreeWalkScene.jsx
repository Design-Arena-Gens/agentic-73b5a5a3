"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import * as THREE from "three";

const createHumanoid = () => {
  const group = new THREE.Group();

  const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 0.0, roughness: 0.8 });
  const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.0, roughness: 0.9 });
  const skinMaterial = new THREE.MeshStandardMaterial({ color: 0xffd4b8, metalness: 0.0, roughness: 1.0 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.0, 0.3), bodyMaterial);
  torso.position.y = 1.4;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), skinMaterial);
  head.position.y = 2.1;
  group.add(head);

  const armLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 16), bodyMaterial);
  armLeft.position.set(-0.45, 1.4, 0);
  armLeft.rotation.z = Math.PI / 2.2;
  group.add(armLeft);

  const armRight = armLeft.clone();
  armRight.position.x = 0.45;
  group.add(armRight);

  const hip = new THREE.Group();
  hip.position.y = 0.9;
  group.add(hip);

  const legLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.0, 16), darkMaterial);
  legLeft.position.set(-0.18, -0.5, 0);
  hip.add(legLeft);

  const legRight = legLeft.clone();
  legRight.position.x = 0.18;
  hip.add(legRight);

  return { group, parts: { torso, head, armLeft, armRight, hip, legLeft, legRight } };
};

function setupScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b0f1a);

  const camera = new THREE.PerspectiveCamera(45, canvas.clientWidth / canvas.clientHeight, 0.1, 100);
  camera.position.set(0, 2.2, 4.6);

  // Night ambient and moonlight
  scene.add(new THREE.AmbientLight(0x222233, 0.6));
  const moonLight = new THREE.DirectionalLight(0x99bbff, 0.7);
  moonLight.position.set(-3, 6, 2);
  scene.add(moonLight);

  // Street with lane markings
  const street = new THREE.Mesh(new THREE.PlaneGeometry(20, 100), new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 1.0 }));
  street.rotation.x = -Math.PI / 2;
  scene.add(street);

  const makeLaneMarkings = () => {
    const group = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({ color: 0xffffaa, emissive: 0x333300, emissiveIntensity: 0.2 });
    for (let i = -45; i <= 45; i += 4) {
      const mark = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.01, 1.0), material);
      mark.position.set(0, 0.006, i);
      group.add(mark);
    }
    return group;
  };
  const markings = makeLaneMarkings();
  scene.add(markings);

  // Sidewalks
  const sidewalkMaterial = new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.9 });
  const sidewalkLeft = new THREE.Mesh(new THREE.BoxGeometry(2, 0.12, 100), sidewalkMaterial);
  sidewalkLeft.position.set(-1.6, 0.06, 0);
  const sidewalkRight = sidewalkLeft.clone();
  sidewalkRight.position.x = 1.6;
  scene.add(sidewalkLeft, sidewalkRight);

  // Streetlights
  const lightsGroup = new THREE.Group();
  const poleMaterial = new THREE.MeshStandardMaterial({ color: 0x333333 });
  for (let i = -40; i <= 40; i += 10) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.5, 12), poleMaterial);
    pole.position.set(-1.2, 1.75, i);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshStandardMaterial({ color: 0x999999 }));
    head.position.set(-1.2, 3.6, i);

    const light = new THREE.PointLight(0xfff2cc, 1.2, 8, 1.6);
    light.position.copy(head.position);

    lightsGroup.add(pole, head, light);
  }
  scene.add(lightsGroup);

  // Humanoid
  const { group: man, parts } = createHumanoid();
  man.position.set(0, 0.0, 5);
  scene.add(man);

  // Simple distant buildings silhouettes
  const buildings = new THREE.Group();
  const buildingMaterial = new THREE.MeshStandardMaterial({ color: 0x0e1624, roughness: 1.0 });
  for (let i = -6; i <= 6; i++) {
    const h = 1.5 + Math.random() * 3.5;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, h, 0.8), buildingMaterial);
    b.position.set(-4 + Math.random() * 2, h / 2, -30 + i * 5 + Math.random());
    buildings.add(b);
    const b2 = b.clone();
    b2.position.x = 4 - Math.random() * 2;
    buildings.add(b2);
  }
  scene.add(buildings);

  return { renderer, scene, camera, man, parts, objects: { markings } };
}

function resizeRendererToDisplaySize(renderer, camera) {
  const canvas = renderer.domElement;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const needResize = canvas.width !== Math.floor(width * window.devicePixelRatio) || canvas.height !== Math.floor(height * window.devicePixelRatio);
  if (needResize) {
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
}

const ThreeWalkScene = forwardRef(function ThreeWalkScene({ onRecorded, seconds = 8, onBusyChange }, ref) {
  const canvasRef = useRef(null);
  const recorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const rafRef = useRef(0);
  const threeRef = useRef(null);
  const startTimeRef = useRef(0);

  useImperativeHandle(ref, () => ({
    startRecording: () => startRecording(),
    stopRecording: () => stopRecording()
  }));

  useEffect(() => {
    if (!canvasRef.current) return;

    const { renderer, scene, camera, man, parts, objects } = setupScene(canvasRef.current);
    threeRef.current = { renderer, scene, camera, man, parts, objects };

    const animate = (t) => {
      if (!threeRef.current) return;
      resizeRendererToDisplaySize(renderer, camera);

      const time = t / 1000;
      const speed = 1.4; // meters per second
      const strideFreq = 2.0; // Hz
      const strideAmp = 0.6;

      // Walk cycle: swing arms/legs
      parts.armLeft.rotation.x = Math.sin(time * Math.PI * strideFreq) * 0.4;
      parts.armRight.rotation.x = Math.sin(time * Math.PI * strideFreq + Math.PI) * 0.4;
      parts.legLeft.rotation.x = Math.sin(time * Math.PI * strideFreq + Math.PI) * 0.7;
      parts.legRight.rotation.x = Math.sin(time * Math.PI * strideFreq) * 0.7;

      // Move forward
      man.position.z = 5 - speed * time;

      // Loop the street markings to create endless road illusion
      const offset = (speed * time) % 4; // spacing matches generation
      threeRef.current.objects.markings.position.z = offset;

      // Gentle camera follow
      camera.position.z = man.position.z + 3.8;
      camera.lookAt(new THREE.Vector3(man.position.x, 1.3, man.position.z));

      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);

    const handleResize = () => resizeRendererToDisplaySize(renderer, camera);
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
    };
  }, []);

  const startRecording = async () => {
    if (!threeRef.current) return;
    try {
      onBusyChange?.(true);
      recordedChunksRef.current = [];
      const stream = threeRef.current.renderer.domElement.captureStream(30);
      const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm;codecs=vp8";
      const mr = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
      recorderRef.current = mr;

      mr.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: recordedChunksRef.current[0]?.type || "video/webm" });
        onRecorded?.(blob);
        onBusyChange?.(false);
      };

      mr.start();
      startTimeRef.current = performance.now();

      // Auto-stop after requested seconds
      setTimeout(() => {
        if (mr.state !== "inactive") mr.stop();
      }, Math.max(1000, seconds * 1000));
    } catch (e) {
      console.error(e);
      onBusyChange?.(false);
    }
  };

  const stopRecording = () => {
    const mr = recorderRef.current;
    if (mr && mr.state !== "inactive") mr.stop();
  };

  return (
    <div className="canvasWrap">
      <canvas ref={canvasRef} className="canvas" />
    </div>
  );
});

export default ThreeWalkScene;
