"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

export function BikeScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: any;
    camera: any;
    renderer: any;
    bike: any | null;
    mixer: any | null;
    animationId: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;

    let isMounted = true;

    const initScene = async () => {
      try {
        // Lazy load Three.js only when needed
        const THREE = await import("three");
        const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");

        if (!isMounted || !containerRef.current) return;

        // Scene setup
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(
          50,
          containerRef.current.clientWidth / containerRef.current.clientHeight,
          0.1,
          1000
        );
        camera.position.z = 8;
        camera.position.y = 1;

        const renderer = new THREE.WebGLRenderer({
          antialias: window.devicePixelRatio < 2, // Disable antialias on high DPI screens
          alpha: true,
          powerPreference: "high-performance", // Optimize for performance
        });
        renderer.setSize(
          containerRef.current.clientWidth,
          containerRef.current.clientHeight
        );
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); // Limit pixel ratio for better performance
        containerRef.current.appendChild(renderer.domElement);

        // Lighting - reduced complexity
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
        scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(5, 5, 5);
        scene.add(directionalLight);

        // Load animated bike model
        let bike: any = null;
        let mixer: any = null;
        const loader = new GLTFLoader();

        loader.load(
          "/jo_on_bike__rigged__animated/scene.gltf",
          (gltf) => {
            if (!isMounted) return;

            bike = gltf.scene;

            // Scale and position the model
            bike.scale.setScalar(2);
            bike.position.set(0, -2, 0);
            bike.rotation.y = Math.PI / 4;

            scene.add(bike);

            // Setup animations
            if (gltf.animations && gltf.animations.length > 0) {
              mixer = new THREE.AnimationMixer(bike);

              // Play all animations
              gltf.animations.forEach((clip: any) => {
                const action = mixer!.clipAction(clip);
                action.play();
              });
            }

            // Update scene ref
            if (sceneRef.current) {
              sceneRef.current.bike = bike;
              sceneRef.current.mixer = mixer;
            }

            setIsLoading(false);
          },
          undefined,
          (error) => {
            console.error("Error loading model:", error);
            setHasError(true);
            setIsLoading(false);
          }
        );

        // Animation loop
        let time = 0;
        const clock = new THREE.Clock();

        const animate = () => {
          if (!isMounted) return;

          time += 0.01;
          const delta = clock.getDelta();

          // Update animation mixer
          if (mixer) {
            mixer.update(delta);
          }

          // Optional: Add some floating animation
          if (bike) {
            bike.position.y = -2 + Math.sin(time) * 0.1;
          }

          renderer.render(scene, camera);
          const animationId = requestAnimationFrame(animate);
          if (sceneRef.current) {
            sceneRef.current.animationId = animationId;
          }
        };

        animate();

        sceneRef.current = {
          scene,
          camera,
          renderer,
          bike,
          mixer,
          animationId: 0,
        };

        // Handle resize
        const handleResize = () => {
          if (!containerRef.current || !sceneRef.current) return;

          const width = containerRef.current.clientWidth;
          const height = containerRef.current.clientHeight;

          sceneRef.current.camera.aspect = width / height;
          sceneRef.current.camera.updateProjectionMatrix();
          sceneRef.current.renderer.setSize(width, height);
        };

        window.addEventListener("resize", handleResize);

        // Cleanup
        return () => {
          isMounted = false;
          window.removeEventListener("resize", handleResize);
          if (sceneRef.current) {
            cancelAnimationFrame(sceneRef.current.animationId);
            sceneRef.current.renderer.dispose();

            // Dispose geometries and materials
            sceneRef.current.scene?.traverse((object: any) => {
              if (object.geometry) {
                object.geometry.dispose();
              }
              if (object.material) {
                if (Array.isArray(object.material)) {
                  object.material.forEach((material: any) => material.dispose());
                } else {
                  object.material.dispose();
                }
              }
            });

            if (
              containerRef.current?.contains(sceneRef.current.renderer.domElement)
            ) {
              containerRef.current.removeChild(
                sceneRef.current.renderer.domElement
              );
            }
          }
        };
      } catch (error) {
        console.error("Error initializing 3D scene:", error);
        setHasError(true);
        setIsLoading(false);
      }
    };

    initScene();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div ref={containerRef} className="w-full h-full relative">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center space-y-4">
            <Loader2 className="w-8 h-8 mx-auto animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Loading 3D model...</p>
          </div>
        </div>
      )}
      {hasError && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center space-y-2">
            <p className="text-sm text-muted-foreground">Unable to load 3D model</p>
          </div>
        </div>
      )}
    </div>
  );
}
