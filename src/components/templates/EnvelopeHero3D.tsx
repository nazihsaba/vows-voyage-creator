import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { gsap } from "gsap";
import { ThreeElement } from "./ThreeElement";

/**
 * 3D wax-sealed envelope for the Envelope Ivory invitation.
 * - Idle: gentle float and slight pointer tilt (both off when reduced motion is on).
 * - Tap or press Enter: GSAP swings the flap open, then calls onOpen.
 * - Geometries and materials are created as JSX elements, so React Three Fiber
 *   disposes them automatically on unmount.
 * The 2D fallback in EnvelopeTemplate covers browsers without WebGL.
 */

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const EnvelopeModel = ({ flapRef, sealRef, bodyRef, reduced }: {
  flapRef: React.RefObject<THREE.Group>;
  sealRef: React.RefObject<THREE.Mesh>;
  bodyRef: React.RefObject<THREE.Group>;
  reduced: boolean;
}) => {
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (reduced) return;
    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [reduced]);

  useFrame(({ clock }) => {
    const group = bodyRef.current;
    if (!group || reduced) return;
    const t = clock.getElapsedTime();
    // Lerp toward the pointer for a soft tilt, plus a slow float.
    group.rotation.y += (pointer.current.x * 0.18 + Math.sin(t * 0.5) * 0.08 - group.rotation.y) * 0.05;
    group.rotation.x += (-pointer.current.y * 0.12 - group.rotation.x) * 0.05;
    group.position.y = Math.sin(t * 1.2) * 0.06;
  });

  const flapShape = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-1.2, 0);
    shape.lineTo(1.2, 0);
    shape.lineTo(0, -0.95);
    shape.closePath();
    return shape;
  }, []);

  return (
    <ThreeElement type="group" ref={bodyRef}>
      {/* envelope body */}
      <ThreeElement type="mesh">
        <ThreeElement type="boxGeometry" args={[2.4, 1.6, 0.04]} />
        <ThreeElement type="meshPhysicalMaterial" color="#f4ece0" roughness={0.9} metalness={0} clearcoat={0.1} />
      </ThreeElement>
      {/* flap, hinged on the top edge */}
      <ThreeElement type="group" ref={flapRef} position={[0, 0.8, 0.021]}>
        <ThreeElement type="mesh">
          <ThreeElement type="extrudeGeometry" args={[flapShape, { depth: 0.02, bevelEnabled: false }]} />
          <ThreeElement type="meshPhysicalMaterial" color="#efe6da" roughness={0.85} />
        </ThreeElement>
      </ThreeElement>
      {/* gold wax seal */}
      <ThreeElement type="mesh" ref={sealRef} position={[0, 0.05, 0.07]} rotation={[Math.PI / 2, 0, 0]}>
        <ThreeElement type="cylinderGeometry" args={[0.22, 0.22, 0.06, 48]} />
        <ThreeElement type="meshPhysicalMaterial" color="#c4a274" metalness={0.7} roughness={0.25} clearcoat={1} clearcoatRoughness={0.1} />
      </ThreeElement>
    </ThreeElement>
  );
};

const Scene = ({ openRequest }: { openRequest: number }) => {
  const flapRef = useRef<THREE.Group>(null);
  const sealRef = useRef<THREE.Mesh>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const reduced = prefersReducedMotion();
  const opened = useRef(false);

  // Runs the opening animation once, each time openRequest changes.
  useEffect(() => {
    if (openRequest === 0 || opened.current) return;
    opened.current = true;
    const tl = gsap.timeline();
    if (sealRef.current) {
      tl.to(sealRef.current.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.5, ease: "power2.in" }, 0);
    }
    if (flapRef.current) {
      tl.to(flapRef.current.rotation, { x: -Math.PI * 0.98, duration: 1.1, ease: "power2.inOut" }, 0.2);
    }
    if (bodyRef.current) {
      tl.to(bodyRef.current.position, { z: 0.6, duration: 0.8, ease: "power2.in" }, 1.1);
    }
    return () => {
      tl.kill();
    };
  }, [openRequest]);

  return (
    <>
      <ThreeElement type="ambientLight" intensity={0.6} />
      <ThreeElement type="directionalLight" position={[3, 4, 5]} intensity={1.2} />
      <ThreeElement type="pointLight" position={[-3, 2, -2]} color="#8fb3ff" intensity={2} />
      <EnvelopeModel flapRef={flapRef} sealRef={sealRef} bodyRef={bodyRef} reduced={reduced} />
    </>
  );
};

interface EnvelopeHero3DProps {
  onOpen: () => void;
}

const EnvelopeHero3D = ({ onOpen }: EnvelopeHero3DProps) => {
  const [openRequest, setOpenRequest] = useState(0);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // The canvas and the keyboard button share this path: start the animation, then open the card.
  const startOpen = () => {
    if (openRequest > 0) return;
    setOpenRequest(1);
    timer.current = window.setTimeout(onOpen, 1500);
  };

  return (
    <div style={{ position: "relative", width: "100%", height: "100svh", minHeight: 420 }}>
      <Canvas
        aria-hidden
        dpr={Math.min(typeof window !== "undefined" ? window.devicePixelRatio : 1, 2)}
        camera={{ position: [0, 0, 5.2], fov: 40 }}
        gl={{ antialias: true, alpha: true }}
        onPointerDown={startOpen}
        style={{ cursor: "pointer" }}
      >
        <Scene openRequest={openRequest} />
      </Canvas>

      <div style={{ position: "absolute", left: 0, right: 0, bottom: "12%", textAlign: "center", pointerEvents: "none" }}>
        <span style={{ fontSize: 11, letterSpacing: "0.24em", textTransform: "uppercase", color: "#e3cfa8" }}>
          Tap the seal to open
        </span>
      </div>

      {/* Keyboard and screen-reader access to the same action */}
      <button
        type="button"
        onClick={startOpen}
        style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}
      >
        Open the invitation
      </button>
    </div>
  );
};

export default EnvelopeHero3D;
