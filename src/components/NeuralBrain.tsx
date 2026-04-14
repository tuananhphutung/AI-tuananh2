import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { ActivityLevel } from "../types";

interface NeuralBrainProps {
  activityLevel: ActivityLevel;
  emotion?: string;
  isUltimate?: boolean;
}

export default function NeuralBrain({ activityLevel, emotion = "CALM", isUltimate = false }: NeuralBrainProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mountRef.current) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, mountRef.current.clientWidth / mountRef.current.clientHeight, 0.1, 1000);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    mountRef.current.appendChild(renderer.domElement);

    // Màu sắc dựa trên cảm xúc
    const getEmotionColor = (em: string) => {
      switch(em) {
        case "EXCITED": return { r: 1.0, g: 0.8, b: 0.0 }; // Gold
        case "PROTECTIVE": return { r: 1.0, g: 0.2, b: 0.2 }; // Red
        case "CURIOUS": return { r: 0.2, g: 1.0, b: 0.4 }; // Green
        case "ANALYTICAL": return { r: 0.0, g: 0.8, b: 1.0 }; // Cyan
        default: return { r: 0.0, g: 0.4, b: 1.0 }; // Blue
      }
    };

    const emotionColor = getEmotionColor(emotion);

    // Glassmorphism & Future UI Theme
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);
    
    const pointLight = new THREE.PointLight(
      new THREE.Color(emotionColor.r, emotionColor.g, emotionColor.b), 
      2, 
      50
    );
    pointLight.position.set(5, 5, 5);
    scene.add(pointLight);

    // Create particles (neurons)
    const particleCount = isUltimate ? 15000 : 8000; 
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      
      const hemisphere = Math.random() > 0.5 ? 1 : -1;
      const u = Math.random() * Math.PI;
      const v = Math.random() * Math.PI * 2;
      
      const noise = Math.sin(u * 12) * Math.cos(v * 12) * 0.15;
      const r = (3.2 + noise) + (Math.random() - 0.5) * 0.4;
      
      positions[i3] = r * Math.sin(u) * Math.cos(v) * 0.85 + (hemisphere * 0.35);
      positions[i3 + 1] = r * Math.sin(u) * Math.sin(v) * 1.15;
      positions[i3 + 2] = r * Math.cos(u) * 0.8;

      // Màu sắc: Neon Cyan, Electric Blue, Deep Magenta
      const mix = Math.random();
      if (isUltimate) {
        colors[i3] = 0.8 + Math.random() * 0.2; // Red
        colors[i3 + 1] = 0.0;
        colors[i3 + 2] = 0.1;
      } else if (mix > 0.8) {
        colors[i3] = 1.0; // Magenta/Pink
        colors[i3 + 1] = 0.0;
        colors[i3 + 2] = 0.8;
      } else if (mix > 0.4) {
        colors[i3] = 0.0; // Electric Blue
        colors[i3 + 1] = 0.4;
        colors[i3 + 2] = 1.0;
      } else {
        colors[i3] = 0.0; // Neon Cyan
        colors[i3 + 1] = 1.0;
        colors[i3 + 2] = 0.9;
      }
      
      sizes[i] = Math.random() * 2.0;
    }

    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute("size", new THREE.BufferAttribute(sizes, 1));

    const material = new THREE.PointsMaterial({ 
      size: 0.025, 
      vertexColors: true,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true
    });
    
    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    // Thêm các đường kết nối nơ-ron (Neural Connections)
    const lineCount = isUltimate ? 400 : 150;
    const lineGeometry = new THREE.BufferGeometry();
    const linePositions = new Float32Array(lineCount * 6);
    const lineColors = new Float32Array(lineCount * 6);

    for (let i = 0; i < lineCount; i++) {
      const i6 = i * 6;
      const p1Idx = Math.floor(Math.random() * particleCount) * 3;
      const p2Idx = Math.floor(Math.random() * particleCount) * 3;

      linePositions[i6] = positions[p1Idx];
      linePositions[i6 + 1] = positions[p1Idx + 1];
      linePositions[i6 + 2] = positions[p1Idx + 2];
      
      linePositions[i6 + 3] = positions[p2Idx];
      linePositions[i6 + 4] = positions[p2Idx + 1];
      linePositions[i6 + 5] = positions[p2Idx + 2];

      for (let j = 0; j < 6; j++) {
        lineColors[i6 + j] = isUltimate ? 0.8 : 0.2; // Bright connections for Ultimate
      }
    }

    lineGeometry.setAttribute("position", new THREE.BufferAttribute(linePositions, 3));
    lineGeometry.setAttribute("color", new THREE.BufferAttribute(lineColors, 3));
    
    const lineMaterial = new THREE.LineBasicMaterial({ 
      vertexColors: true, 
      transparent: true, 
      opacity: 0.15,
      blending: THREE.AdditiveBlending 
    });
    const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
    scene.add(lines);

    camera.position.z = 8;

    let animationFrameId: number;

    function animate() {
      animationFrameId = requestAnimationFrame(animate);

      // Speed based on activity level
      let speed = 0.002;
      let colorIntensity = 1.0;
      
      switch (activityLevel) {
        case "LOW":
          speed = 0.0005;
          colorIntensity = 0.5;
          break;
        case "MEDIUM":
          speed = 0.002;
          colorIntensity = 1.0;
          break;
        case "HIGH":
          speed = 0.008;
          colorIntensity = 1.5;
          break;
        case "OVERDRIVE":
          speed = 0.02;
          colorIntensity = 2.5;
          break;
      }

      particles.rotation.y += speed;
      particles.rotation.x += speed * 0.5;

      const posAttr = particles.geometry.attributes.position;
      const colAttr = particles.geometry.attributes.color;
      
      for (let i = 0; i < posAttr.count; i++) {
        const ix = i * 3;
        const iy = i * 3 + 1;
        const iz = i * 3 + 2;

        // Subtle pulsing
        const pulseFreq = isUltimate ? 0.005 : 0.001;
        const pulse = Math.sin(Date.now() * pulseFreq * speed * 100 + i) * (isUltimate ? 0.05 : 0.02);
        posAttr.array[ix] += pulse;
        posAttr.array[iy] += pulse;
        posAttr.array[iz] += pulse;

        // Color shifting based on activity
        if (isUltimate || activityLevel === "OVERDRIVE") {
          colAttr.array[ix] = Math.min(1.0, 0.8 + Math.random() * 0.2); // Reddish
          colAttr.array[iy] = Math.random() * 0.1;
          colAttr.array[iz] = Math.random() * 0.1;
        } else {
          colAttr.array[ix] = 0.0;
          colAttr.array[iy] = 0.5 + (Math.random() * 0.5 * colorIntensity);
          colAttr.array[iz] = 0.8 + (Math.random() * 0.2 * colorIntensity);
        }
      }
      
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;

      renderer.render(scene, camera);
    }

    animate();

    const handleResize = () => {
      if (!mountRef.current) return;
      camera.aspect = mountRef.current.clientWidth / mountRef.current.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationFrameId);
      if (mountRef.current) {
        mountRef.current.removeChild(renderer.domElement);
      }
      geometry.dispose();
      material.dispose();
    };
  }, [activityLevel, isUltimate]);

  return (
    <div ref={mountRef} className="w-full h-full" />
  );
}
