'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, MoveHorizontal } from 'lucide-react';
import type { Model3DType } from '@/lib/product-media';

interface Product3DViewerProps {
  imageUrl: string;
  secondaryImageUrl?: string;
  productName: string;
  modelType: Model3DType;
  accentHex?: string;
  compact?: boolean;
  autoRotateDefault?: boolean;
}

export function Product3DViewer({
  imageUrl,
  secondaryImageUrl,
  productName,
  modelType,
  accentHex = '#0b6658',
  compact = false,
  autoRotateDefault = true,
}: Product3DViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [autoRotate, setAutoRotate] = useState(autoRotateDefault);
  const [dragging, setDragging] = useState(false);

  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  const resetSignalRef = useRef(0);
  const [resetTick, setResetTick] = useState(0);
  resetSignalRef.current = resetTick;

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setAutoRotate(false);
      }
    }
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let cancelled = false;
    let rafId = 0;
    let cleanupFn: (() => void) | null = null;

    const init = async () => {
      const THREE = await import('three');
      if (cancelled || !container) return;

      const width = Math.max(container.clientWidth, compact ? 220 : 340);
      const height = Math.max(container.clientHeight, compact ? 220 : 340);

      const scene = new THREE.Scene();

      const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
      camera.position.set(0, 0.45, compact ? 4.35 : 4.1);
      camera.lookAt(0, 0, 0);

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // Studio Three-Point Lighting
      const ambient = new THREE.AmbientLight(0xfff9f0, 0.95);
      scene.add(ambient);

      const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
      keyLight.position.set(3.5, 5.2, 4.2);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(512, 512);
      keyLight.shadow.bias = -0.0005;
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0xeef5f3, 0.65);
      fillLight.position.set(-4.0, 2.2, 2.5);
      scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight(0xf6ead5, 0.8);
      rimLight.position.set(0, 3.2, -4.5);
      scene.add(rimLight);

      // Soft Studio Ground Shadow Plane + Turntable Pedestal Disc
      const floorGeo = new THREE.CircleGeometry(1.75, 48);
      const floorMat = new THREE.ShadowMaterial({ opacity: 0.18 });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -1.25;
      floor.receiveShadow = true;
      scene.add(floor);

      const ringGeo = new THREE.RingGeometry(1.18, 1.24, 64);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xd6cbb8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.55,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -1.24;
      scene.add(ring);

      // Load product textures (front + alternate angle)
      const loader = new THREE.TextureLoader();
      loader.setCrossOrigin('anonymous');

      const loadTex = (url?: string) =>
        new Promise<import('three').Texture | null>((resolve) => {
          if (!url) return resolve(null);
          loader.load(
            url,
            (tex) => {
              tex.colorSpace = THREE.SRGBColorSpace;
              tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
              resolve(tex);
            },
            undefined,
            () => resolve(null)
          );
        });

      const [frontTex, backTex] = await Promise.all([
        loadTex(imageUrl),
        loadTex(secondaryImageUrl || imageUrl),
      ]);
      if (cancelled) {
        renderer.dispose();
        return;
      }

      const accentColor = new THREE.Color(
        /^#[\da-f]{6}$/i.test(accentHex) ? accentHex : '#0b6658'
      );

      // Root rotating group
      const root = new THREE.Group();
      scene.add(root);

      const metalMat = new THREE.MeshStandardMaterial({
        color: 0x262320,
        metalness: 0.72,
        roughness: 0.28,
      });
      const lightBodyMat = new THREE.MeshStandardMaterial({
        color: 0xf4efe6,
        metalness: 0.08,
        roughness: 0.45,
      });
      const accentMat = new THREE.MeshStandardMaterial({
        color: accentColor,
        metalness: 0.15,
        roughness: 0.42,
      });
      const frontImgMat = new THREE.MeshStandardMaterial({
        map: frontTex || undefined,
        color: frontTex ? 0xffffff : accentColor,
        roughness: 0.32,
        metalness: 0.06,
      });
      const backImgMat = new THREE.MeshStandardMaterial({
        map: backTex || frontTex || undefined,
        color: backTex || frontTex ? 0xffffff : accentColor,
        roughness: 0.35,
        metalness: 0.06,
      });

      if (modelType === 'bottle') {
        // Sculpted 3D Bottle (LatheGeometry) with product label wrap & cap
        const profile = [
          new THREE.Vector2(0.0, -1.05),
          new THREE.Vector2(0.54, -1.05),
          new THREE.Vector2(0.58, -0.95),
          new THREE.Vector2(0.58, 0.32),
          new THREE.Vector2(0.46, 0.56),
          new THREE.Vector2(0.24, 0.72),
          new THREE.Vector2(0.24, 0.96),
          new THREE.Vector2(0.27, 0.98),
          new THREE.Vector2(0.27, 1.08),
          new THREE.Vector2(0.0, 1.08),
        ];
        const bottleGeo = new THREE.LatheGeometry(profile, 48);
        const bottleGlassMat = new THREE.MeshPhysicalMaterial({
          color: 0xf6f3ec,
          roughness: 0.18,
          metalness: 0.05,
          clearcoat: 0.85,
          clearcoatRoughness: 0.12,
        });
        const bottle = new THREE.Mesh(bottleGeo, bottleGlassMat);
        bottle.castShadow = true;
        root.add(bottle);

        // Wrapped product label cylinder
        const labelGeo = new THREE.CylinderGeometry(0.592, 0.592, 1.12, 48, 1, true);
        const label = new THREE.Mesh(labelGeo, frontImgMat);
        label.position.y = -0.32;
        label.castShadow = true;
        root.add(label);

        // Metallic/accent cap
        const capGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.24, 32);
        const cap = new THREE.Mesh(capGeo, accentMat);
        cap.position.y = 1.02;
        cap.castShadow = true;
        root.add(cap);
      } else if (modelType === 'watch') {
        // 3D Watch Case + Dial Face + Crown + Top & Bottom Straps
        const caseGeo = new THREE.CylinderGeometry(0.76, 0.78, 0.24, 48);
        const watchCase = new THREE.Mesh(caseGeo, metalMat);
        watchCase.rotation.x = Math.PI / 2;
        watchCase.castShadow = true;
        root.add(watchCase);

        const bezelGeo = new THREE.TorusGeometry(0.74, 0.055, 16, 48);
        const bezel = new THREE.Mesh(bezelGeo, metalMat);
        bezel.position.z = 0.11;
        root.add(bezel);

        const dialGeo = new THREE.CircleGeometry(0.69, 48);
        const dial = new THREE.Mesh(dialGeo, frontImgMat);
        dial.position.z = 0.125;
        root.add(dial);

        const backPlateGeo = new THREE.CircleGeometry(0.68, 48);
        const backPlate = new THREE.Mesh(backPlateGeo, metalMat);
        backPlate.rotation.y = Math.PI;
        backPlate.position.z = -0.125;
        root.add(backPlate);

        const crownGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.14, 20);
        const crown = new THREE.Mesh(crownGeo, metalMat);
        crown.rotation.z = Math.PI / 2;
        crown.position.set(0.82, 0, 0);
        root.add(crown);

        const strapGeo = new THREE.BoxGeometry(0.56, 0.92, 0.1);
        const topStrap = new THREE.Mesh(strapGeo, accentMat);
        topStrap.position.set(0, 1.04, -0.02);
        topStrap.rotation.x = 0.18;
        topStrap.castShadow = true;
        root.add(topStrap);

        const botStrap = new THREE.Mesh(strapGeo, accentMat);
        botStrap.position.set(0, -1.04, -0.02);
        botStrap.rotation.x = -0.18;
        botStrap.castShadow = true;
        root.add(botStrap);
      } else if (modelType === 'shoe') {
        // Sculpted 3D Footwear Turntable: Cushion Outsole + Sculpted Upper + Studio Display Plinth
        const soleGeo = new THREE.BoxGeometry(1.92, 0.24, 0.86);
        const soleMat = new THREE.MeshStandardMaterial({
          color: 0xfbfaf7,
          roughness: 0.55,
          metalness: 0.05,
        });
        const sole = new THREE.Mesh(soleGeo, soleMat);
        sole.position.set(0, -0.66, 0);
        sole.castShadow = true;
        root.add(sole);

        // Accent heel bumper
        const heelGeo = new THREE.BoxGeometry(0.66, 0.58, 0.82);
        const heel = new THREE.Mesh(heelGeo, accentMat);
        heel.position.set(-0.56, -0.28, 0);
        heel.castShadow = true;
        root.add(heel);

        // Sculpted toe box
        const toeGeo = new THREE.CylinderGeometry(0.36, 0.42, 0.82, 24);
        const toe = new THREE.Mesh(toeGeo, accentMat);
        toe.rotation.x = Math.PI / 2;
        toe.position.set(0.52, -0.38, 0);
        toe.scale.set(1.25, 1, 0.72);
        toe.castShadow = true;
        root.add(toe);

        // Center sculpted upper + real product studio showcase panels on both sides
        const upperGeo = new THREE.BoxGeometry(1.18, 0.48, 0.8);
        const upper = new THREE.Mesh(upperGeo, accentMat);
        upper.position.set(-0.04, -0.32, 0);
        upper.castShadow = true;
        root.add(upper);

        // Elevated 3D Acrylic Product Medallion showing real shoe photography from front & opposite angle
        const frameGeo = new THREE.BoxGeometry(1.88, 1.38, 0.14);
        const frameMats = [
          lightBodyMat,
          lightBodyMat,
          lightBodyMat,
          lightBodyMat,
          frontImgMat,
          backImgMat,
        ];
        const cardMesh = new THREE.Mesh(frameGeo, frameMats);
        cardMesh.position.set(0, 0.28, 0);
        cardMesh.castShadow = true;
        root.add(cardMesh);
      } else if (modelType === 'electronics') {
        // Sleek 3D Metallic Device / Hardware Showcase Chassis
        const bodyGeo = new THREE.BoxGeometry(1.52, 1.88, 0.18);
        const bodyMats = [
          metalMat,
          metalMat,
          metalMat,
          metalMat,
          frontImgMat,
          backImgMat,
        ];
        const device = new THREE.Mesh(bodyGeo, bodyMats);
        device.castShadow = true;
        root.add(device);

        // Metallic edge accent trim
        const rimGeo = new THREE.BoxGeometry(1.56, 1.92, 0.12);
        const rim = new THREE.Mesh(rimGeo, metalMat);
        rim.castShadow = true;
        root.add(rim);

        // Side tactile power/volume buttons
        const btnGeo = new THREE.BoxGeometry(0.05, 0.24, 0.06);
        const btn = new THREE.Mesh(btnGeo, accentMat);
        btn.position.set(0.79, 0.34, 0);
        root.add(btn);
      } else if (modelType === 'bag') {
        // Structured 3D Bag with Top Arch Handles & Dual-Sided Product Views
        const bagGeo = new THREE.BoxGeometry(1.58, 1.46, 0.56);
        const bagMats = [
          accentMat,
          accentMat,
          accentMat,
          accentMat,
          frontImgMat,
          backImgMat,
        ];
        const bag = new THREE.Mesh(bagGeo, bagMats);
        bag.position.y = -0.18;
        bag.castShadow = true;
        root.add(bag);

        const handleGeo = new THREE.TorusGeometry(0.36, 0.055, 14, 32, Math.PI);
        const frontHandle = new THREE.Mesh(handleGeo, metalMat);
        frontHandle.position.set(0, 0.54, 0.18);
        root.add(frontHandle);

        const backHandle = new THREE.Mesh(handleGeo, metalMat);
        backHandle.position.set(0, 0.54, -0.18);
        root.add(backHandle);
      } else {
        // Apparel / Appliance / Retail Showcase: 3D Beveled Studio Block with Real Multi-Angle Faces
        const boxGeo = new THREE.BoxGeometry(1.68, 1.86, 0.36);
        const boxMats = [
          accentMat,
          accentMat,
          lightBodyMat,
          lightBodyMat,
          frontImgMat,
          backImgMat,
        ];
        const block = new THREE.Mesh(boxGeo, boxMats);
        block.castShadow = true;
        root.add(block);

        // Sleek turntable base under the product
        const baseGeo = new THREE.CylinderGeometry(0.95, 1.05, 0.12, 48);
        const base = new THREE.Mesh(baseGeo, lightBodyMat);
        base.position.y = -1.12;
        base.receiveShadow = true;
        root.add(base);
      }

      // Interactive mouse & touch 360-degree drag state
      let isPointerDown = false;
      let lastX = 0;
      let lastY = 0;
      let velY = 0;
      let targetRotX = 0.08;
      let lastReset = resetSignalRef.current;

      const canvas = renderer.domElement;
      canvas.style.touchAction = 'pan-y';

      const onPointerDown = (e: PointerEvent) => {
        isPointerDown = true;
        lastX = e.clientX;
        lastY = e.clientY;
        velY = 0;
        setDragging(true);
        canvas.setPointerCapture(e.pointerId);
      };

      const onPointerMove = (e: PointerEvent) => {
        if (!isPointerDown) return;
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        root.rotation.y += dx * 0.012;
        targetRotX = Math.max(-0.42, Math.min(0.42, targetRotX + dy * 0.008));
        velY = dx * 0.003;
      };

      const onPointerUp = (e: PointerEvent) => {
        if (!isPointerDown) return;
        isPointerDown = false;
        setDragging(false);
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {}
      };

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointercancel', onPointerUp);

      const onResize = () => {
        if (!container) return;
        const nw = Math.max(container.clientWidth, 180);
        const nh = Math.max(container.clientHeight, 180);
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
      };

      const resizeObserver = new ResizeObserver(onResize);
      resizeObserver.observe(container);

      setReady(true);

      const animate = () => {
        if (cancelled) return;
        rafId = requestAnimationFrame(animate);

        if (resetSignalRef.current !== lastReset) {
          lastReset = resetSignalRef.current;
          root.rotation.set(0.08, 0, 0);
          targetRotX = 0.08;
          velY = 0;
        }

        if (!isPointerDown) {
          if (Math.abs(velY) > 0.0005) {
            root.rotation.y += velY;
            velY *= 0.93;
          } else if (autoRotateRef.current) {
            root.rotation.y += 0.01;
          }
        }
        root.rotation.x += (targetRotX - root.rotation.x) * 0.1;
        renderer.render(scene, camera);
      };
      animate();

      cleanupFn = () => {
        cancelAnimationFrame(rafId);
        resizeObserver.disconnect();
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        canvas.removeEventListener('pointerup', onPointerUp);
        canvas.removeEventListener('pointercancel', onPointerUp);
        frontTex?.dispose();
        backTex?.dispose();
        scene.traverse((obj) => {
          if ('geometry' in obj && obj.geometry) {
            (obj.geometry as import('three').BufferGeometry).dispose();
          }
          if ('material' in obj && obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => m.dispose());
          }
        });
        renderer.dispose();
      };
    };

    void init();

    return () => {
      cancelled = true;
      if (cleanupFn) cleanupFn();
    };
  }, [imageUrl, secondaryImageUrl, modelType, accentHex, compact]);

  return (
    <div
      className="relative w-full h-full bg-gradient-to-b from-[#faf7f1] via-[#f4efe5] to-[#eae2d3] rounded-xl overflow-hidden select-none"
      aria-label={`${productName} interactive 3D 360-degree viewer`}
    >
      <div
        ref={mountRef}
        className={`w-full h-full ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
      />

      {!ready && (
        <div className="absolute inset-0 flex items-center justify-center text-xs font-medium text-[#6f675c]">
          Loading 3D studio...
        </div>
      )}

      {/* Drag Hint */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1 bg-[#1a1713]/80 text-white text-[10px] font-semibold px-2.5 py-1 rounded-full backdrop-blur-xs">
        <MoveHorizontal className="w-3 h-3" />
        <span>Drag 360°</span>
      </div>

      {/* Controls */}
      <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5 z-10">
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setAutoRotate((v) => !v);
          }}
          aria-label={autoRotate ? 'Pause 3D rotation' : 'Resume 3D rotation'}
          className="p-1.5 rounded-full bg-white/95 hover:bg-white border border-[#dfd5c3] text-[#1a1713] shadow-xs transition"
        >
          {autoRotate ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setResetTick((t) => t + 1);
          }}
          aria-label="Reset 3D angle"
          className="p-1.5 rounded-full bg-white/95 hover:bg-white border border-[#dfd5c3] text-[#1a1713] shadow-xs transition"
        >
          <RotateCcw className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}
