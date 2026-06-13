import React, { useRef } from 'react';
import * as THREE from 'three';

export const SourceNode = ({
  position,
  isHovered,
  isSelected,
  onHover,
  onClick,
}) => {
  const meshRef = useRef(null);

  // Determine indicator color based on states
  const mainColor = isSelected ? '#4ade80' : isHovered ? '#22c55e' : '#15803d';
  const emissiveColor = isSelected ? '#a3e635' : isHovered ? '#4ade80' : '#14532d';

  return (
    <group
      ref={meshRef}
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(true);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        onHover(false);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      {/* Selection Glow Ring */}
      {isSelected && (
        <mesh position={[0, -0.45, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.0, 1.2, 32]} />
          <meshBasicMaterial color="#a3e635" side={THREE.DoubleSide} transparent opacity={0.8} />
        </mesh>
      )}

      {/* MODULAR GEOMETRY: Can be replaced with a GLB asset load in the future */}
      <group>
        {/* Main Base Machine */}
        <mesh castShadow receiveShadow position={[0, 0, 0]}>
          <boxGeometry args={[1.3, 0.8, 1.3]} />
          <meshStandardMaterial
            color={mainColor}
            metalness={0.6}
            roughness={0.25}
            emissive={emissiveColor}
            emissiveIntensity={isSelected ? 0.35 : isHovered ? 0.2 : 0}
          />
        </mesh>

        {/* Input Hopper / Chute */}
        <mesh castShadow position={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.5, 0.3, 0.4, 16]} />
          <meshStandardMaterial color="#374151" metalness={0.8} roughness={0.3} />
        </mesh>

        {/* Control Console Screen */}
        <group position={[0.4, 0.4, 0.5]} rotation={[-Math.PI / 6, Math.PI / 4, 0]}>
          {/* Support bracket */}
          <mesh castShadow>
            <boxGeometry args={[0.1, 0.2, 0.1]} />
            <meshStandardMaterial color="#1f2937" />
          </mesh>
          {/* Console face */}
          <mesh castShadow position={[0, 0.15, 0]}>
            <boxGeometry args={[0.4, 0.3, 0.05]} />
            <meshStandardMaterial color="#4b5563" />
          </mesh>
          {/* Active Screen */}
          <mesh position={[0, 0.15, 0.03]}>
            <planeGeometry args={[0.34, 0.24]} />
            <meshStandardMaterial
              color="#22c55e"
              emissive="#22c55e"
              emissiveIntensity={1.2}
              roughness={0.1}
            />
          </mesh>
        </group>

        {/* Stack Lights (Status indicator) */}
        <group position={[-0.45, 0.4, -0.45]}>
          {/* Support Pole */}
          <mesh castShadow position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.5]} />
            <meshStandardMaterial color="#9ca3af" metalness={0.9} />
          </mesh>
          {/* Red light (Off) */}
          <mesh position={[0, 0.55, 0]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshStandardMaterial color="#7f1d1d" emissive="#7f1d1d" emissiveIntensity={0.1} />
          </mesh>
          {/* Green light (On) */}
          <mesh position={[0, 0.67, 0]}>
            <sphereGeometry args={[0.06, 8, 8]} />
            <meshStandardMaterial
              color="#22c55e"
              emissive="#22c55e"
              emissiveIntensity={isSelected || isHovered ? 1.8 : 0.8}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
};
