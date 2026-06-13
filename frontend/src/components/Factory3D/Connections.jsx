import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Renders a small animated box traveling from fromPos to toPos.
 */
const ConveyorPart = ({ fromPos, toPos, speed = 1.0, color = '#f97316', delayOffset }) => {
  const meshRef = useRef(null);
  
  const distance = fromPos.distanceTo(toPos);
  const duration = distance / speed; // duration in seconds

  useFrame((state) => {
    if (!meshRef.current) return;
    
    // Calculate time based on elapsedTime plus unique offset
    const time = state.clock.getElapsedTime() + delayOffset;
    const elapsed = time % duration;
    const t = elapsed / duration;

    // Linear interpolation between the two vectors
    const currentPos = new THREE.Vector3().lerpVectors(fromPos, toPos, t);
    // Lift slightly above the conveyor belt surface
    currentPos.y += 0.15;
    
    meshRef.current.position.copy(currentPos);
  });

  return (
    <mesh ref={meshRef} castShadow>
      <boxGeometry args={[0.22, 0.18, 0.22]} />
      <meshStandardMaterial color={color} roughness={0.6} />
    </mesh>
  );
};

export const ConveyorConnection = ({
  fromPos,
  toPos,
  isHighlighted,
}) => {
  const p1 = useMemo(() => new THREE.Vector3(...fromPos), [fromPos]);
  const p2 = useMemo(() => new THREE.Vector3(...toPos), [toPos]);

  // Adjust endpoint positions to leave room for the machines
  const { start, end, midPosition, rotation, length } = useMemo(() => {
    const direction = new THREE.Vector3().subVectors(p2, p1);
    
    // Offset by 0.65 units on each side to cleanly connect node boundaries
    const offsetStart = 0.65;
    const offsetEnd = 0.65;
    const start = p1.clone().add(direction.clone().normalize().multiplyScalar(offsetStart));
    const end = p2.clone().sub(direction.clone().normalize().multiplyScalar(offsetEnd));
    
    const activeDir = new THREE.Vector3().subVectors(end, start);
    const activeLength = activeDir.length();
    const midpoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);

    // Compute rotation quaternion to align look-direction
    const dummy = new THREE.Object3D();
    dummy.position.copy(midpoint);
    const up = new THREE.Vector3(0, 0, 1);
    const targetDir = activeDir.clone().normalize();
    const quaternion = new THREE.Quaternion().setFromUnitVectors(up, targetDir);
    dummy.quaternion.copy(quaternion);

    return {
      start,
      end,
      midPosition: [midpoint.x, midpoint.y, midpoint.z],
      rotation: [dummy.rotation.x, dummy.rotation.y, dummy.rotation.z],
      length: activeLength,
    };
  }, [p1, p2]);

  // Highlight colors
  const beltColor = isHighlighted ? '#4c1d95' : '#27272a';
  const railColor = isHighlighted ? '#a78bfa' : '#3b82f6';

  return (
    <group>
      {/* 3D Conveyor Mesh */}
      <group position={midPosition} rotation={rotation}>
        {/* Conveyor Belt Surface (middle rubber strip) */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.5, 0.08, length]} />
          <meshStandardMaterial color={beltColor} roughness={0.8} />
        </mesh>

        {/* Left Guard Rail */}
        <mesh castShadow position={[-0.28, 0.06, 0]}>
          <boxGeometry args={[0.06, 0.16, length]} />
          <meshStandardMaterial color={railColor} metalness={0.6} roughness={0.3} />
        </mesh>

        {/* Right Guard Rail */}
        <mesh castShadow position={[0.28, 0.06, 0]}>
          <boxGeometry args={[0.06, 0.16, length]} />
          <meshStandardMaterial color={railColor} metalness={0.6} roughness={0.3} />
        </mesh>
      </group>

      {/* Animated Floating Material Flow Parts */}
      {length > 1.5 && (
        <group>
          <ConveyorPart fromPos={start} toPos={end} color="#f97316" speed={0.8} delayOffset={0} />
          <ConveyorPart fromPos={start} toPos={end} color="#fb923c" speed={0.8} delayOffset={2.5} />
          {length > 5 && (
            <ConveyorPart fromPos={start} toPos={end} color="#b45309" speed={0.8} delayOffset={5.0} />
          )}
        </group>
      )}
    </group>
  );
};
