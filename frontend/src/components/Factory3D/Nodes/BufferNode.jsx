import React, { useRef } from 'react';
import * as THREE from 'three';

export const BufferNode = ({
  position,
  isHovered,
  isSelected,
  onHover,
  onClick,
}) => {
  const groupRef = useRef(null);

  // Colors based on state
  const rackColor = isSelected ? '#fef08a' : isHovered ? '#facc15' : '#ca8a04';
  const lightColor = isSelected ? '#fef08a' : isHovered ? '#facc15' : '#854d0e';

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
          <meshBasicMaterial color="#facc15" side={THREE.DoubleSide} transparent opacity={0.8} />
        </mesh>
      )}

      {/* MODULAR GEOMETRY: Can be replaced with a GLB asset load in the future */}
      <group>
        {/* Ground Platform Base */}
        <mesh castShadow receiveShadow position={[0, -0.3, 0]}>
          <boxGeometry args={[1.4, 0.1, 1.4]} />
          <meshStandardMaterial color="#4b5563" roughness={0.6} />
        </mesh>

        {/* 4 Corner Rack Pillars */}
        {[
          [-0.6, -0.6],
          [-0.6, 0.6],
          [0.6, -0.6],
          [0.6, 0.6]
        ].map(([px, pz], idx) => (
          <mesh key={idx} castShadow position={[px, 0.35, pz]}>
            <boxGeometry args={[0.08, 1.3, 0.08]} />
            <meshStandardMaterial color={rackColor} metalness={0.5} roughness={0.3} />
          </mesh>
        ))}

        {/* Horizontal Shelf Beams */}
        {/* Lower Shelf */}
        <group position={[0, 0.15, 0]}>
          <mesh castShadow>
            <boxGeometry args={[1.28, 0.05, 0.05]} position={[0, 0, -0.6]} />
            <meshStandardMaterial color={rackColor} metalness={0.5} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[1.28, 0.05, 0.05]} position={[0, 0, 0.6]} />
            <meshStandardMaterial color={rackColor} metalness={0.5} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.05, 0.05, 1.25]} position={[-0.6, 0, 0]} />
            <meshStandardMaterial color={rackColor} metalness={0.5} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.05, 0.05, 1.25]} position={[0.6, 0, 0]} />
            <meshStandardMaterial color={rackColor} metalness={0.5} />
          </mesh>
        </group>

        {/* Upper Shelf */}
        <group position={[0, 0.75, 0]}>
          <mesh castShadow>
            <boxGeometry args={[1.28, 0.05, 0.05]} position={[0, 0, -0.6]} />
            <meshStandardMaterial color={rackColor} metalness={0.5} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[1.28, 0.05, 0.05]} position={[0, 0, 0.6]} />
            <meshStandardMaterial color={rackColor} metalness={0.5} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.05, 0.05, 1.25]} position={[-0.6, 0, 0]} />
            <meshStandardMaterial color={rackColor} metalness={0.5} />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.05, 0.05, 1.25]} position={[0.6, 0, 0]} />
            <meshStandardMaterial color={rackColor} metalness={0.5} />
          </mesh>
        </group>

        {/* Inventory Items / Boxes on lower shelf */}
        <group position={[0, 0.3, 0]}>
          <mesh castShadow position={[-0.3, 0, -0.2]}>
            <boxGeometry args={[0.35, 0.25, 0.35]} />
            <meshStandardMaterial color="#f97316" roughness={0.6} /> {/* Orange box */}
          </mesh>
          <mesh castShadow position={[0.25, 0, 0.25]}>
            <boxGeometry args={[0.4, 0.22, 0.4]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.7} /> {/* White crate */}
          </mesh>
          <mesh castShadow position={[-0.2, 0, 0.3]}>
            <boxGeometry args={[0.3, 0.2, 0.3]} />
            <meshStandardMaterial color="#b45309" roughness={0.8} /> {/* Cardboard box */}
          </mesh>
        </group>

        {/* Inventory Items / Boxes on upper shelf */}
        <group position={[0, 0.9, 0]}>
          <mesh castShadow position={[0.2, 0, -0.1]}>
            <boxGeometry args={[0.45, 0.25, 0.35]} />
            <meshStandardMaterial color="#10b981" roughness={0.5} /> {/* Green box */}
          </mesh>
          <mesh castShadow position={[-0.25, 0, -0.25]}>
            <boxGeometry args={[0.3, 0.24, 0.35]} />
            <meshStandardMaterial color="#3b82f6" roughness={0.6} /> {/* Blue crate */}
          </mesh>
        </group>

        {/* Yellow indicator beacon */}
        <group position={[0.6, 0.95, -0.6]}>
          <mesh position={[0, 0.15, 0]}>
            <sphereGeometry args={[0.05, 8, 8]} />
            <meshStandardMaterial
              color="#eab308"
              emissive={lightColor}
              emissiveIntensity={isSelected || isHovered ? 1.6 : 0.6}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
};
