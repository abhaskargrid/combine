import React from 'react';
import { Billboard, Text } from '@react-three/drei';
import * as THREE from 'three';

export const BillboardLabel = ({
  position,
  text,
  labelType,
  isSelected,
  isHovered,
}) => {
  // Compute background width based on text length
  const bgWidth = Math.max(1.2, text.length * 0.12 + 0.2);
  const labelY = position[1] + 1.0; // Place label 1.0 units above node center

  // Color mapping
  const badgeColor = 
    labelType === 'Source' ? '#4ade80' : 
    labelType === 'Station' ? '#60a5fa' : 
    labelType === 'Buffer' ? '#facc15' : '#f87171';

  return (
    <Billboard
      position={[position[0], labelY, position[2]]}
      follow={true}
      lockX={false}
      lockY={false}
      lockZ={false}
    >
      {/* Background plate */}
      <mesh>
        <planeGeometry args={[bgWidth, 0.38]} />
        <meshBasicMaterial 
          color={isSelected ? '#1e1b4b' : isHovered ? '#1e293b' : '#0f172a'} 
          transparent 
          opacity={0.85} 
          depthWrite={false} 
        />
      </mesh>

      {/* Decorative outline border */}
      <mesh position={[0, 0, 0.001]}>
        <planeGeometry args={[bgWidth + 0.02, 0.4]} />
        <meshBasicMaterial 
          color={isSelected ? '#818cf8' : isHovered ? badgeColor : '#334155'} 
          transparent 
          opacity={0.9} 
          wireframe
          depthWrite={false} 
        />
      </mesh>

      {/* Text Label */}
      <Text
        position={[0, 0, 0.005]}
        fontSize={0.16}
        color={isSelected ? '#ffffff' : isHovered ? '#f8fafc' : '#cbd5e1'}
        anchorX="center"
        anchorY="middle"
        fontWeight="bold"
      >
        {text}
      </Text>
    </Billboard>
  );
};
