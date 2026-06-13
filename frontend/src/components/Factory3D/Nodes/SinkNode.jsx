import React, { useRef } from 'react';
import * as THREE from 'three';

export const SinkNode = ({
  position,
  isHovered,
  isSelected,
  onHover,
  onClick,
}) => {
  const groupRef = useRef(null);

  // Colors based on state
  const mainColor = isSelected ? '#f87171' : isHovered ? '#ef4444' : '#b91c1c';
  const emissiveColor = isSelected ? '#fca5a5' : isHovered ? '#f87171' : '#7f1d1d';

  return (
    <group
      ref={groupRef}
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
          <meshBasicMaterial color="#ef4444" side={THREE.DoubleSide} transparent opacity={0.8} />
        </mesh>
      )}

      {/* MODULAR GEOMETRY: Can be replaced with a GLB asset load in the future */}
      <group>
        {/* Main Dock Base */}
        <mesh castShadow receiveShadow position={[0, 0, 0]}>
          <boxGeometry args={[1.4, 0.8, 1.4]} />
          <meshStandardMaterial
            color={mainColor}
            metalness={0.5}
            roughness={0.3}
            emissive={emissiveColor}
            emissiveIntensity={isSelected ? 0.35 : isHovered ? 0.2 : 0}
          />
        </mesh>

        {/* Shipping Bay Roller / Conveyor segment */}
        <mesh castShadow position={[0, 0.41, 0.2]}>
          <boxGeometry args={[0.8, 0.05, 0.8]} />
          <meshStandardMaterial color="#4b5563" metalness={0.7} roughness={0.4} />
        </mesh>

        {/* Warning Stripe Panel on front face */}
        <mesh position={[0, 0, 0.71]}>
          <planeGeometry args={[1.4, 0.3]} />
          {/* We'll use a striped warning material (yellow/black) */}
          <meshStandardMaterial color="#fbbf24" roughness={0.9} />
        </mesh>

        {/* Container Door Frame / Opening */}
        <group position={[0, 0.6, -0.3]}>
          {/* Left Frame Post */}
          <mesh castShadow position={[-0.45, 0, 0]}>
            <boxGeometry args={[0.1, 0.6, 0.1]} />
            <meshStandardMaterial color="#374151" metalness={0.8} />
          </mesh>
          {/* Right Frame Post */}
          <mesh castShadow position={[0.45, 0, 0]}>
            <boxGeometry args={[0.1, 0.6, 0.1]} />
            <meshStandardMaterial color="#374151" metalness={0.8} />
          </mesh>
          {/* Top Frame Header */}
          <mesh castShadow position={[0, 0.3, 0]}>
            <boxGeometry args={[1.0, 0.1, 0.1]} />
            <meshStandardMaterial color="#374151" metalness={0.8} />
          </mesh>
          {/* Dock Door (Closed part) */}
          <mesh position={[0, 0.05, -0.02]}>
            <planeGeometry args={[0.8, 0.45]} />
            <meshStandardMaterial color="#1f2937" metalness={0.6} roughness={0.4} />
          </mesh>
        </group>

        {/* Red status beacon stack */}
        <group position={[-0.5, 0.4, 0.5]}>
          <mesh castShadow position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.3]} />
            <meshStandardMaterial color="#6b7280" />
          </mesh>
          <mesh position={[0, 0.32, 0]}>
            <sphereGeometry args={[0.05, 8, 8]} />
            <meshStandardMaterial
              color="#ef4444"
              emissive="#ef4444"
              emissiveIntensity={isSelected || isHovered ? 1.8 : 0.8}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
};
