import { useEffect, useRef } from "react";
import kaplay from "kaplay";

interface Block {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

const BLOCK_HEIGHT = 60;
const INITIAL_WIDTH = 60;
const DROP_SPEED_BASE = 15;
const HOVER_AMPLITUDE = 50;
const HOVER_SPEED = 0.05;

const COLORS = [
  "#ff6b6b",
  "#4ecdc4",
  "#45b7d1",
  "#96ceb4",
  "#ffeaa7",
  "#dfe6e9",
  "#a29bfe",
  "#fd79a8",
];

function hexToRgb(hex: string): [number, number, number] {
  return [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
}

export default function Game() {
  const containerRef = useRef<HTMLDivElement>(null);
  const scoreRef = useRef(0);
  const gameOverRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current) return;

    let currentBlock: Block = {
      x: 300 - INITIAL_WIDTH / 2,
      y: -BLOCK_HEIGHT,
      width: INITIAL_WIDTH,
      height: BLOCK_HEIGHT,
      color: COLORS[0],
    };

    let tower: Block[] = [];
    let hoverOffset = 0;
    let hoverDirection = 1;
    let isDropping = false;
    let dropStartX = 0;
    let currentColorIndex = 0;
    let currentScore = 0;

    const getSwingingBlockX = (): number => {
      return 300 - currentBlock.width / 2 + hoverOffset;
    };

    const kapi = kaplay({
      global: false,
      width: 600,
      height: 700,
      background: [30, 30, 40],
      crisp: true,
      canvas: undefined,
    });

    const canvas = kapi.canvas;
    if (canvas && containerRef.current) {
      containerRef.current.innerHTML = "";
      containerRef.current.appendChild(canvas);
    }

    const fallingPieces: { x: number; y: number; width: number; height: number; color: string; vy: number; vx: number }[] = [];

    const createFallingPiece = (
      x: number,
      y: number,
      width: number,
      height: number,
      color: string,
      direction: number
    ) => {
      fallingPieces.push({ x, y, width, height, color, vy: 0, vx: direction * 3 });
    };

    const calculateOverlap = (block: Block, top: Block): number => {
      const left = Math.max(block.x, top.x);
      const right = Math.min(block.x + block.width, top.x + top.width);
      return Math.max(0, right - left);
    };

    const shiftTower = () => {
      const shiftAmount = BLOCK_HEIGHT;
      tower.forEach((block) => {
        block.y += shiftAmount;
      });
      fallingPieces.forEach((piece) => {
        piece.y += shiftAmount;
      });
    };

    kapi.scene("game", () => {
      kapi.onDraw(() => {
        if (gameOverRef.current) {
          kapi.drawText({
            text: "GAME OVER",
            size: 48,
            pos: kapi.vec2(300, 300),
            anchor: "center",
            color: kapi.rgb(255, 107, 107),
          });
          kapi.drawText({
            text: `Score: ${scoreRef.current}`,
            size: 32,
            pos: kapi.vec2(300, 360),
            anchor: "center",
            color: kapi.rgb(255, 255, 255),
          });
          kapi.drawText({
            text: "Press SPACE to restart",
            size: 20,
            pos: kapi.vec2(300, 420),
            anchor: "center",
            color: kapi.rgb(200, 200, 200),
          });
          return;
        }

        kapi.drawLine({
          p1: kapi.vec2(300, -50),
          p2: kapi.vec2(300, 0),
          width: 4,
          color: kapi.rgb(100, 100, 100),
        });
        kapi.drawRect({
          pos: kapi.vec2(290, -60),
          width: 20,
          height: 15,
          color: kapi.rgb(80, 80, 80),
        });
        
        kapi.drawLine({
          p1: kapi.vec2(300, -50),
          p2: kapi.vec2(currentBlock.x + currentBlock.width / 2, -10),
          width: 2,
          color: kapi.rgb(150, 150, 150),
        });

        kapi.drawCircle({
          pos: kapi.vec2(300, -55),
          radius: 6,
          color: kapi.rgb(255, 200, 0),
        });

        tower.forEach((block) => {
          const [r, g, b] = hexToRgb(block.color);
          kapi.drawRect({
            pos: kapi.vec2(block.x, block.y),
            width: block.width,
            height: block.height,
            color: kapi.rgb(r, g, b),
            outline: { color: kapi.rgb(0, 0, 0), width: 2 },
          });
        });

        if (!isDropping) {
          const swingingX = getSwingingBlockX();
          const [r, g, b] = hexToRgb(currentBlock.color);
          kapi.drawRect({
            pos: kapi.vec2(swingingX, currentBlock.y),
            width: currentBlock.width,
            height: currentBlock.height,
            color: kapi.rgb(r, g, b),
            outline: { color: kapi.rgb(255, 255, 255), width: 3 },
          });
          
          if (currentBlock.y < 50) {
            kapi.drawLine({
              p1: kapi.vec2(swingingX + currentBlock.width / 2, currentBlock.y + currentBlock.height),
              p2: kapi.vec2(swingingX + currentBlock.width / 2, -10),
              width: 2,
              color: kapi.rgb(150, 150, 150),
            });
          }
        } else {
          const [r, g, b] = hexToRgb(currentBlock.color);
          kapi.drawRect({
            pos: kapi.vec2(dropStartX, currentBlock.y),
            width: currentBlock.width,
            height: currentBlock.height,
            color: kapi.rgb(r, g, b),
            outline: { color: kapi.rgb(255, 255, 255), width: 3 },
          });
          
          kapi.drawLine({
            p1: kapi.vec2(dropStartX + currentBlock.width / 2, 0),
            p2: kapi.vec2(dropStartX + currentBlock.width / 2, currentBlock.y),
            width: 2,
            color: kapi.rgb(150, 150, 150),
          });
        }

        fallingPieces.forEach((piece) => {
          piece.vy += 0.5;
          piece.x += piece.vx;
          piece.y += piece.vy;
          const [r, g, b] = hexToRgb(piece.color);
          kapi.drawRect({
            pos: kapi.vec2(piece.x, piece.y),
            width: piece.width,
            height: piece.height,
            color: kapi.rgb(r, g, b),
          });
        });

        for (let i = fallingPieces.length - 1; i >= 0; i--) {
          if (fallingPieces[i].y > 750) {
            fallingPieces.splice(i, 1);
          }
        }

        kapi.drawText({
          text: `${currentScore}`,
          size: 48,
          pos: kapi.vec2(300, 80),
          anchor: "center",
          color: kapi.rgb(255, 255, 255),
        });
      });

      kapi.onUpdate(() => {
        if (gameOverRef.current) {
          if (kapi.isKeyPressed("space")) {
            gameOverRef.current = false;
            currentBlock = {
              x: 300 - INITIAL_WIDTH / 2,
              y: -BLOCK_HEIGHT,
              width: INITIAL_WIDTH,
              height: BLOCK_HEIGHT,
              color: COLORS[0],
            };
            tower = [];
            currentScore = 0;
            scoreRef.current = 0;
            hoverOffset = 0;
            hoverDirection = 1;
            isDropping = false;
            currentColorIndex = 0;
            currentBlock.color = COLORS[0];
            fallingPieces.length = 0;
          }
          return;
        }

        if (!isDropping) {
          if (currentBlock.y < 100) {
            currentBlock.y += 5;
          } else {
            hoverOffset += HOVER_SPEED * HOVER_AMPLITUDE * hoverDirection;
            if (Math.abs(hoverOffset) >= HOVER_AMPLITUDE) {
              hoverDirection *= -1;
            }
          }
        } else {
          currentBlock.y += DROP_SPEED_BASE;
          currentBlock.x = dropStartX;

          const targetY = tower.length > 0 
            ? tower[tower.length - 1].y - BLOCK_HEIGHT 
            : 600 - BLOCK_HEIGHT;
          
          if (currentBlock.y >= targetY) {
            if (tower.length > 0) {
              const topBlock = tower[tower.length - 1];
              const overlap = calculateOverlap(currentBlock, topBlock);

              if (overlap > 0) {
                const newWidth = overlap;
                const cutWidth = currentBlock.width - newWidth;

                currentBlock.width = newWidth;
                currentBlock.y = topBlock.y - BLOCK_HEIGHT;

                if (cutWidth > 5) {
                  const fallX = currentBlock.x < topBlock.x 
                    ? currentBlock.x 
                    : currentBlock.x + currentBlock.width;
                  createFallingPiece(fallX, currentBlock.y, cutWidth, currentBlock.height, currentBlock.color, currentBlock.x < topBlock.x ? -1 : 1);
                }

                tower.push({ ...currentBlock });
                currentScore++;
                scoreRef.current = currentScore;

                currentColorIndex = (currentColorIndex + 1) % COLORS.length;
                hoverOffset = 0;
                currentBlock = {
                  x: 300 - newWidth / 2,
                  y: -BLOCK_HEIGHT,
                  width: newWidth,
                  height: BLOCK_HEIGHT,
                  color: COLORS[currentColorIndex],
                };
              } else {
                gameOverRef.current = true;
                createFallingPiece(
                  currentBlock.x,
                  currentBlock.y,
                  currentBlock.width,
                  currentBlock.height,
                  currentBlock.color,
                  0
                );
              }
            } else {
              tower.push({ ...currentBlock });
              currentScore++;
              scoreRef.current = currentScore;

              currentColorIndex = (currentColorIndex + 1) % COLORS.length;
              hoverOffset = 0;
              currentBlock = {
                x: 300 - INITIAL_WIDTH / 2,
                y: -BLOCK_HEIGHT,
                width: INITIAL_WIDTH,
                height: BLOCK_HEIGHT,
                color: COLORS[currentColorIndex],
              };
            }

            isDropping = false;

            if (tower.length > 15) {
              shiftTower();
            }
          }
        }
      });

      kapi.onKeyPress("space", () => {
        if (!isDropping && !gameOverRef.current && currentBlock.y >= 100) {
          dropStartX = getSwingingBlockX();
          isDropping = true;
        }
      });

      kapi.onClick(() => {
        if (!isDropping && !gameOverRef.current && currentBlock.y >= 100) {
          dropStartX = getSwingingBlockX();
          isDropping = true;
        }
      });
    });

    kapi.go("game");

    return () => {
      kapi.quit();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        background: "#1a1a2e",
      }}
    />
  );
}
