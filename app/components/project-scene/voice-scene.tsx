import { Float, RoundedBox } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useReducedMotion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { MathUtils } from 'three';
import type { Group, Mesh, MeshBasicMaterial } from 'three';
import type { SceneProps } from './types';
import { TiltRig } from './tilt-rig';

const ROSE = '#ff6f9c';
const BLUSH = '#ffc2d4';
const STEEL = '#d9dde6';

/** Where the sound starts: the head of the microphone. */
const SOURCE_X = -1.15;
/** How much of a circle each wave covers, centred on the direction of travel. */
const SPREAD = Math.PI * 0.62;
const WAVES = 4;
const CARDS = [0.78, 0, -0.78];

function Microphone() {
  const steel = (
    <meshPhysicalMaterial color={STEEL} metalness={1} roughness={0.18} clearcoat={1} />
  );

  return (
    <group position={[SOURCE_X, 0, 0]}>
      <mesh position={[0, 0.12, 0]}>
        <capsuleGeometry args={[0.3, 0.42, 12, 32]} />
        <meshPhysicalMaterial color={ROSE} metalness={0.75} roughness={0.25} clearcoat={1} />
      </mesh>
      {/* Grille bands. */}
      {[0.34, 0.22, 0.1].map(y => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.303, 0.012, 8, 48]} />
          {steel}
        </mesh>
      ))}
      {/* Yoke, stem and foot. */}
      <mesh position={[0, -0.04, 0]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.44, 0.04, 16, 48, Math.PI]} />
        {steel}
      </mesh>
      <mesh position={[0, -0.66, 0]}>
        <cylinderGeometry args={[0.045, 0.045, 0.36, 16]} />
        {steel}
      </mesh>
      <mesh position={[0, -0.87, 0]}>
        <cylinderGeometry args={[0.32, 0.36, 0.08, 32]} />
        {steel}
      </mesh>
    </group>
  );
}

/** Arcs of sound leaving the microphone. They quieten once the cards arrive. */
function Waves({ settled }: { settled: boolean }) {
  const waves = useRef<Array<Mesh | null>>([]);
  const strength = useRef(1);
  const reduceMotion = useReducedMotion();

  useFrame((state, delta) => {
    const target = settled ? 0.3 : 1;
    // Reduced motion renders single frames on demand, so there is no second
    // frame to finish an ease in. Jump straight to the end state.
    strength.current = reduceMotion
      ? target
      : MathUtils.damp(strength.current, target, 5, delta);
    const time = reduceMotion ? 0 : state.clock.elapsedTime * 0.28;

    waves.current.forEach((wave, index) => {
      if (!wave) return;

      const progress = (time + (index + 0.5) / WAVES) % 1;
      wave.scale.setScalar(0.55 + progress * 1.25);
      (wave.material as MeshBasicMaterial).opacity =
        Math.sin(progress * Math.PI) * 0.9 * strength.current;
    });
  });

  return (
    <group position={[SOURCE_X, 0.12, 0]}>
      {Array.from({ length: WAVES }, (_, index) => (
        <mesh
          key={index}
          ref={mesh => {
            waves.current[index] = mesh;
          }}
          rotation={[0, 0, -SPREAD / 2]}
        >
          <torusGeometry args={[1, 0.022, 8, 64, SPREAD]} />
          <meshBasicMaterial color={ROSE} transparent depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** One piece of finished work: a solid card that the sound condenses into. */
function Card({ y, order, shown }: { y: number; order: number; shown: boolean }) {
  const card = useRef<Group>(null!);
  const amount = useRef(0);
  const reduceMotion = useReducedMotion();

  useFrame((_, delta) => {
    const target = shown ? 1 : 0;
    // Each card a little slower than the one above, so they land in turn.
    amount.current = reduceMotion
      ? target
      : MathUtils.damp(amount.current, target, 7 - order * 1.6, delta);
    const value = amount.current;

    card.current.visible = value > 0.01;
    card.current.scale.setScalar(value);
    card.current.position.set(
      MathUtils.lerp(SOURCE_X + 0.6, 0.95 + (order % 2) * 0.16, value),
      y * value,
      0.1
    );
    card.current.rotation.y = -0.3 - (1 - value) * 1.2;
  });

  return (
    <group ref={card} visible={false}>
      <RoundedBox args={[1.4, 0.6, 0.1]} radius={0.05} smoothness={4}>
        <meshPhysicalMaterial color="#4a2b39" metalness={0.45} roughness={0.3} clearcoat={1} />
      </RoundedBox>
      <mesh position={[-0.46, 0, 0.052]}>
        <circleGeometry args={[0.12, 32]} />
        <meshBasicMaterial color={ROSE} toneMapped={false} />
      </mesh>
      <mesh position={[0.14, 0.09, 0.052]}>
        <planeGeometry args={[0.7, 0.07]} />
        <meshBasicMaterial color={BLUSH} toneMapped={false} />
      </mesh>
      <mesh position={[0.02, -0.09, 0.052]}>
        <planeGeometry args={[0.46, 0.05]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.4} />
      </mesh>
    </group>
  );
}

/**
 * Insurance Voice Assistant: a microphone giving off sound. Hovering the card
 * turns the sound into three solid cards: speech becoming finished work.
 *
 * Everything here is declared in JSX, so R3F disposes the geometries and
 * materials when the canvas unmounts.
 */
export function VoiceScene({ active }: SceneProps) {
  const invalidate = useThree(state => state.invalidate);

  // Under reduced motion the canvas draws only when asked, and ctive changes
  // no three.js prop, so without this a hover would never show the cards.
  useEffect(() => invalidate(), [active, invalidate]);

  return (
    <TiltRig rotation={[0.08, -0.15, 0]} scale={0.9} position={[0.05, 0, 0]}>
      <Float speed={1.4} rotationIntensity={0.15} floatIntensity={0.45}>
        <Microphone />
        <Waves settled={!!active} />
        {CARDS.map((y, order) => (
          <Card key={y} y={y} order={order} shown={!!active} />
        ))}
      </Float>
    </TiltRig>
  );
}
