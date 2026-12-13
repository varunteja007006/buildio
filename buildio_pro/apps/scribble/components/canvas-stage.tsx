"use client";

import { KonvaEventObject } from "konva/lib/Node";
import React from "react";
import { Layer, Line, Stage } from "react-konva";

export interface LineData {
  id: string;
  tool: "pen" | "eraser";
  points: number[];
  strokeWidth: number;
  strokeColor: string;
}

export interface CanvasStroke
  extends Pick<LineData, "points" | "strokeWidth" | "strokeColor"> {
  tool: string;
  strokeId: string;
}

const LOGICAL_WIDTH = 800;
const LOGICAL_HEIGHT = 600;

const DrawingLine = React.memo(function DrawingLine({
  line,
}: {
  line: Pick<LineData, "points" | "strokeWidth" | "strokeColor"> & {
    tool: string;
  };
}) {
  return (
    <Line
      points={line.points}
      stroke={line.strokeColor}
      strokeWidth={line.strokeWidth}
      tension={0.5}
      lineCap="round"
      lineJoin="round"
      globalCompositeOperation={
        line.tool === "eraser" ? "destination-out" : "source-over"
      }
    />
  );
});

export function CanvasDrawingStage({
  scale,
  canDraw,
  strokes,
  currentStroke,
  onPointerDown,
  onPointerMove,
  onPointerEnd,
}: {
  scale: number;
  canDraw: boolean;
  strokes: CanvasStroke[] | undefined;
  currentStroke: LineData | null;
  onPointerDown: (event: KonvaEventObject<PointerEvent>) => void;
  onPointerMove: (event: KonvaEventObject<PointerEvent>) => void;
  onPointerEnd: (event: KonvaEventObject<PointerEvent>) => void;
}) {
  return (
    <>
      {scale > 0 && (
        <div
          className="shrink-0 bg-white shadow-md ring-1 ring-black/10"
          style={{ width: LOGICAL_WIDTH * scale, height: LOGICAL_HEIGHT * scale }}
        >
          <div
            style={{
              width: LOGICAL_WIDTH,
              height: LOGICAL_HEIGHT,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
          >
            <Stage
              width={LOGICAL_WIDTH}
              height={LOGICAL_HEIGHT}
              style={{
                touchAction: canDraw ? "none" : "auto",
                cursor: canDraw ? "crosshair" : "default",
              }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerEnd}
              onPointerLeave={onPointerEnd}
              onPointerCancel={onPointerEnd}
            >
              <Layer listening={false}>
                {strokes
                  ?.filter((stroke) => stroke.strokeId !== currentStroke?.id)
                  .map((line) => (
                    <DrawingLine key={line.strokeId} line={line} />
                  ))}
                {canDraw && currentStroke && (
                  <DrawingLine line={currentStroke} />
                )}
              </Layer>
            </Stage>
          </div>
        </div>
      )}
    </>
  );
}
