import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { compute3DLayout } from './layout';
import { SourceNode } from './Nodes/SourceNode';
import { StationNode } from './Nodes/StationNode';
import { BufferNode } from './Nodes/BufferNode';
import { SinkNode } from './Nodes/SinkNode';
import { ConveyorConnection } from './Connections';
import { BillboardLabel } from './Labels';
import { InspectorPanel } from './InspectorPanel';
import { RotateCcw } from 'lucide-react';

// Memoize individual items to prevent unnecessary R3F component reconstructions
const MemoizedSourceNode = React.memo(SourceNode);
const MemoizedStationNode = React.memo(StationNode);
const MemoizedBufferNode = React.memo(BufferNode);
const MemoizedSinkNode = React.memo(SinkNode);
const MemoizedConnection = React.memo(ConveyorConnection);
const MemoizedLabel = React.memo(BillboardLabel);

/**
 * Camera Controller to auto-fit and frame the computed layout boundaries.
 */
const CameraController = ({ center, range, resetTrigger }) => {
  const { camera } = useThree();
  const controlsRef = useRef(null);

  // Position camera based on layout bounding box size
  const fitCamera = () => {
    if (!camera) return;
    const offset = Math.max(8, range * 1.35);
    
    // Position camera at an isometric bird's-eye view angle
    camera.position.set(
      center.x - offset * 0.7,
      center.y + offset * 0.9,
      center.z + offset * 0.8
    );
    
    // Set orbit target to match the factory geometry center point
    if (controlsRef.current) {
      controlsRef.current.target.set(center.x, center.y, center.z);
      controlsRef.current.update();
    } else {
      camera.lookAt(center);
    }
  };

  useEffect(() => {
    fitCamera();
  }, [center, range, camera, resetTrigger]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.05}
      screenSpacePanning={true} // Allows shifting canvas easily in X and Y axes
      maxPolarAngle={Math.PI / 2.05} // prevent going below floor
      minDistance={2}
      maxDistance={50}
    />
  );
};

export const FactoryScene = ({ plantModel }) => {
  const [selectedNodeName, setSelectedNodeName] = useState(null);
  const [hoveredNodeName, setHoveredNodeName] = useState(null);
  const [cameraResetTrigger, setCameraResetTrigger] = useState(0);

  // Compute 3D node positions based on plant layout algorithm
  const positionsMap = useMemo(() => {
    return compute3DLayout(plantModel.nodes, plantModel.relationships);
  }, [plantModel]);

  // Compute center point and spatial range for camera auto-fit
  const { center, range } = useMemo(() => {
    if (!positionsMap || positionsMap.size === 0) {
      return { center: new THREE.Vector3(0, 0.5, 0), range: 5 };
    }

    let minX = Infinity, maxX = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;

    positionsMap.forEach((pos) => {
      if (pos.x < minX) minX = pos.x;
      if (pos.x > maxX) maxX = pos.x;
      if (pos.z < minZ) minZ = pos.z;
      if (pos.z > maxZ) maxZ = pos.z;
    });

    const cX = (minX + maxX) / 2;
    const cZ = (minZ + maxZ) / 2;
    const center = new THREE.Vector3(cX, 0.5, cZ);

    const sizeX = maxX - minX;
    const sizeZ = maxZ - minZ;
    const range = Math.max(sizeX, sizeZ, 4); // minimum bounding range

    return { center, range };
  }, [positionsMap]);

  // Find currently selected node object
  const selectedNode = useMemo(() => {
    if (!selectedNodeName) return null;
    return plantModel.nodes.find((n) => n.name === selectedNodeName) || null;
  }, [selectedNodeName, plantModel.nodes]);

  const handleResetCamera = () => {
    setCameraResetTrigger((prev) => prev + 1);
  };

  return (
    <div className="relative w-full h-[500px] bg-slate-900 border border-slate-200/30 dark:border-gray-800/40 rounded-2xl overflow-hidden shadow-inner">
      {/* 3D R3F Canvas */}
      <Canvas shadows camera={{ fov: 45, near: 0.1, far: 100 }}>
        {/* Soft Ambient Light */}
        <ambientLight intensity={0.45} />
        
        {/* Directional Sunlight / Casting Crisp Shadows */}
        <directionalLight
          castShadow
          position={[center.x + 10, 18, center.z + 8]}
          intensity={1.1}
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-range * 1.5 - 2}
          shadow-camera-right={range * 1.5 + 2}
          shadow-camera-top={range * 1.5 + 2}
          shadow-camera-bottom={-range * 1.5 - 2}
          shadow-camera-near={0.5}
          shadow-camera-far={60}
          shadow-bias={-0.0005}
        />

        {/* Dynamic Light from above */}
        <pointLight position={[center.x, 10, center.z]} intensity={0.3} />

        {/* Node components mapping loop */}
        {plantModel.nodes.map((node) => {
          const pos = positionsMap.get(node.name);
          if (!pos) return null;

          const nodePosition = [pos.x, pos.y, pos.z];
          const isSelected = selectedNodeName === node.name;
          const isHovered = hoveredNodeName === node.name;

          const commonProps = {
            key: node.name,
            position: nodePosition,
            isSelected,
            isHovered,
            onHover: (hovered) => setHoveredNodeName(hovered ? node.name : null),
            onClick: () => setSelectedNodeName(node.name),
          };

          // Render matching component geometry
          switch (node.label) {
            case 'Source':
              return <MemoizedSourceNode {...commonProps} />;
            case 'Station':
              return <MemoizedStationNode {...commonProps} />;
            case 'Buffer':
              return <MemoizedBufferNode {...commonProps} />;
            case 'Sink':
              return <MemoizedSinkNode {...commonProps} />;
            default:
              return <MemoizedStationNode {...commonProps} />;
          }
        })}

        {/* Conveyor connection paths mapping loop */}
        {plantModel.relationships.map((rel, index) => {
          const fromPos = positionsMap.get(rel.from);
          const toPos = positionsMap.get(rel.to);
          if (!fromPos || !toPos) return null;

          const isHighlighted =
            selectedNodeName === rel.from || selectedNodeName === rel.to;

          return (
            <MemoizedConnection
              key={`conn-${index}`}
              fromPos={[fromPos.x, fromPos.y, fromPos.z]}
              toPos={[toPos.x, toPos.y, toPos.z]}
              isHighlighted={isHighlighted}
            />
          );
        })}

        {/* Node Labels mapping loop */}
        {plantModel.nodes.map((node) => {
          const pos = positionsMap.get(node.name);
          if (!pos) return null;

          const isSelected = selectedNodeName === node.name;
          const isHovered = hoveredNodeName === node.name;

          return (
            <MemoizedLabel
              key={`label-${node.name}`}
              position={[pos.x, pos.y, pos.z]}
              text={node.name}
              labelType={node.label}
              isSelected={isSelected}
              isHovered={isHovered}
            />
          );
        })}

        {/* Concrete floor surface */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[center.x, -0.01, center.z]} receiveShadow>
          <planeGeometry args={[range * 3 + 30, range * 3 + 30]} />
          <meshStandardMaterial color="#1a202c" roughness={0.7} metalness={0.15} />
        </mesh>

        {/* Factory Grid Overlay */}
        <gridHelper
          args={[Math.round(range * 3 + 30), Math.round(range * 3 + 30), '#4a5568', '#2d3748']}
          position={[center.x, 0, center.z]}
        />

        {/* Active Camera manager & OrbitControls */}
        <CameraController center={center} range={range} resetTrigger={cameraResetTrigger} />
      </Canvas>

      {/* Floating Canvas UI Controls */}
      <div className="absolute left-4 top-4 z-20 flex gap-2">
        <button
          onClick={handleResetCamera}
          className="p-2.5 bg-slate-800/90 hover:bg-slate-700 border border-gray-800/40 rounded-xl text-white shadow-lg flex items-center justify-center gap-1.5 text-xs font-bold transition cursor-pointer active:scale-95"
          title="Reset Camera View"
        >
          <RotateCcw size={14} /> Reset Camera
        </button>
      </div>

      {/* Sidebar Metadata Inspector Overlay */}
      <InspectorPanel
        selectedNode={selectedNode}
        relationships={plantModel.relationships}
        onClose={() => setSelectedNodeName(null)}
      />
    </div>
  );
};
