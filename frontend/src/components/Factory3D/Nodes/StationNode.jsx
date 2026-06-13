import React, { useRef } from 'react';
import * as THREE from 'three';

export const StationNode = ({
  position,
  isHovered,
  isSelected,
  onHover,
  onClick,
}) => {
  const groupRef = useRef(null);

  // Colors based on state
  const mainColor = isSelected ? '#60a5fa' : isHovered ? '#3b82f6' : '#1d4ed8';
  const emissiveColor = isSelected ? '#93c5fd' : isHovered ? '#60a5fa' : '#1e3a8a';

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
          <meshBasicMaterial color="#60a5fa" side={THREE.DoubleSide} transparent opacity={0.8} />
        </mesh>
      )}

      {/* MODULAR GEOMETRY: Can be replaced with a GLB asset load in the future */}
      <group>
        {/* Main Workstation Base */}
        <mesh castShadow receiveShadow position={[0, 0, 0]}>
          <boxGeometry args={[1.5, 0.7, 1.1]} />
          <meshStandardMaterial
            color={mainColor}
            metalness={0.7}
            roughness={0.2}
            emissive={emissiveColor}
            emissiveIntensity={isSelected ? 0.35 : isHovered ? 0.2 : 0}
          />
        </mesh>

        {/* Robotic Arm Base / Pillar */}
        <mesh castShadow position={[-0.3, 0.45, 0]}>
          <cylinderGeometry args={[0.12, 0.15, 0.2, 16]} />
          <meshStandardMaterial color="#374151" metalness={0.8} />
        </mesh>

        {/* Robotic Arm Link 1 (Lower Arm) */}
        <mesh
          castShadow
          position={[-0.2, 0.75, 0]}
          rotation={[0, 0, Math.PI / 6]}
        >
          <boxGeometry args={[0.08, 0.5, 0.08]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.7} roughness={0.3} />
        </mesh>

        {/* Robotic Arm Joint */}
        <mesh position={[-0.07, 0.95, 0]}>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshStandardMaterial color="#1f2937" metalness={0.9} />
        </mesh>

        {/* Robotic Arm Link 2 (Upper Arm) */}
        <mesh
          castShadow
          position={[0.1, 0.85, 0]}
          rotation={[0, 0, -Math.PI / 3]}
        >
          <boxGeometry args={[0.06, 0.4, 0.06]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.7} roughness={0.3} />
        </mesh>

        {/* Robot Tool Head / Gripper */}
        <mesh position={[0.27, 0.68, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.1, 8]} />
          <meshStandardMaterial color="#374151" metalness={0.8} />
        </mesh>

        {/* HMI Panel / Monitor Support */}
        <group position={[0.4, 0.5, -0.4]} rotation={[0, -Math.PI / 6, 0]}>
          {/* Support Bar */}
          <mesh castShadow position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.3]} />
            <meshStandardMaterial color="#6b7280" metalness={0.9} />
          </mesh>
          {/* Display Panel */}
          <mesh castShadow position={[0, 0.25, 0]} rotation={[-Math.PI / 12, 0, 0]}>
            <boxGeometry args={[0.35, 0.25, 0.04]} />
            <meshStandardMaterial color="#1f2937" roughness={0.5} />
          </mesh>
          {/* Display Screen */}
          <mesh position={[0, 0.25, 0.022]} rotation={[-Math.PI / 12, 0, 0]}>
            <planeGeometry args={[0.31, 0.21]} />
            <meshStandardMaterial
              color="#3b82f6"
              emissive="#1d4ed8"
              emissiveIntensity={1.0}
              roughness={0.1}
            />
          </mesh>
        </group>

        {/* Blue status light indicator */}
        <group position={[0.5, 0.4, 0.4]}>
          <mesh castShadow position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.3]} />
            <meshStandardMaterial color="#6b7280" />
          </mesh>
          <mesh position={[0, 0.32, 0]}>
            <sphereGeometry args={[0.05, 8, 8]} />
            <meshStandardMaterial
              color="#3b82f6"
              emissive="#3b82f6"
              emissiveIntensity={isSelected || isHovered ? 1.5 : 0.6}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
};
