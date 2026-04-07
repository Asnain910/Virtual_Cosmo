import React, { useEffect, useRef } from 'react';
import * as PIXI from 'pixi.js';

const WORLD_SIZE = 3000;
const PROXIMITY_RADIUS = 150;

const CosmosView = ({ socket, currentUser, otherUsers }) => {
  const pixiContainerRef = useRef(null);
  const appRef = useRef(null);
  const worldRef = useRef(null);
  const usersRef = useRef({}); // { id: container }
  const keysDown = useRef({});

  useEffect(() => {
    const setup = async () => {
      const app = new PIXI.Application();
      await app.init({
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: 0x0f172a,
        antialias: true,
        resizeTo: window,
      });

      appRef.current = app;
      pixiContainerRef.current.appendChild(app.canvas);

      // Create World Container (Camera System)
      const world = new PIXI.Container();
      worldRef.current = world;
      app.stage.addChild(world);

      // Add simple Grid Background
      const grid = new PIXI.Graphics();
      grid.setStrokeStyle({ width: 1, color: 0x334155, alpha: 0.3 });
      for (let i = 0; i <= WORLD_SIZE; i += 100) {
        grid.moveTo(i, 0).lineTo(i, WORLD_SIZE);
        grid.moveTo(0, i).lineTo(WORLD_SIZE, i);
      }
      grid.stroke();
      world.addChild(grid);

      // Add Random "Dust" or Stars
      for (let i = 0; i < 200; i++) {
        const star = new PIXI.Graphics()
          .circle(0, 0, Math.random() * 2)
          .fill({ color: 0xffffff, alpha: Math.random() * 0.5 });
        star.x = Math.random() * WORLD_SIZE;
        star.y = Math.random() * WORLD_SIZE;
        world.addChild(star);
      }

      // Movement logic
      const handleKeyDown = (e) => { keysDown.current[e.key.toLowerCase()] = true; };
      const handleKeyUp = (e) => { keysDown.current[e.key.toLowerCase()] = false; };
      window.addEventListener('keydown', handleKeyDown);
      window.addEventListener('keyup', handleKeyUp);

      app.ticker.add(() => {
        if (!currentUser) return;

        const speed = 6;
        let moved = false;
        let newX = currentUser.x;
        let newY = currentUser.y;

        if (keysDown.current['w'] || keysDown.current['arrowup']) { newY -= speed; moved = true; }
        if (keysDown.current['s'] || keysDown.current['arrowdown']) { newY += speed; moved = true; }
        if (keysDown.current['a'] || keysDown.current['arrowleft']) { newX -= speed; moved = true; }
        if (keysDown.current['d'] || keysDown.current['arrowright']) { newX += speed; moved = true; }

        if (moved) {
          // Bounds checking in the large world
          newX = Math.max(30, Math.min(WORLD_SIZE - 30, newX));
          newY = Math.max(30, Math.min(WORLD_SIZE - 30, newY));
          
          currentUser.x = newX;
          currentUser.y = newY;
          
          socket.emit('move', { x: newX, y: newY });
          updateUserSprite(currentUser, true);
        }

        // --- CAMERA SYSTEM ---
        // Smoothly center the camera on the user
        const targetX = -currentUser.x + app.screen.width / 2;
        const targetY = -currentUser.y + app.screen.height / 2;
        
        // Linear interpolation for smooth camera follow (0.1 = 10% movement per frame)
        world.x += (targetX - world.x) * 0.1;
        world.y += (targetY - world.y) * 0.1;
      });

      return () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
        app.destroy(true, { children: true, canvas: true });
      };
    };

    setup();
  }, []);

  const updateUserSprite = (user, isLocal = false) => {
    if (!worldRef.current) return;

    let container = usersRef.current[user.id];
    if (!container) {
      container = new PIXI.Container();
      
      // Avatar core
      const graphics = new PIXI.Graphics()
        .circle(0, 0, 18)
        .fill(user.avatar || (isLocal ? 0x38bdf8 : 0xf472b6));
      
      if (isLocal) {
        graphics.setStrokeStyle({ width: 4, color: 0xffffff, alpha: 0.9 })
                .circle(0, 0, 22)
                .stroke();
      }

      // Name Tag
      const nameTag = new PIXI.Text({
        text: user.name,
        style: {
          fontSize: 14,
          fontWeight: '900',
          fill: 0xffffff,
          stroke: { color: 0x000000, width: 3 },
          align: 'center',
        }
      });
      nameTag.x = -nameTag.width / 2;
      nameTag.y = -45;

      // Proximity range ring
      const ring = new PIXI.Graphics()
        .circle(0, 0, PROXIMITY_RADIUS / 2)
        .stroke({ width: 1.5, color: isLocal ? 0x38bdf8 : 0xf472b6, alpha: 0.3 });
      
      container.addChild(ring);
      container.addChild(graphics);
      container.addChild(nameTag);
      
      worldRef.current.addChild(container);
      usersRef.current[user.id] = container;
    }

    container.x = user.x;
    container.y = user.y;
    
    // Z-index management: Local user on top
    container.zIndex = isLocal ? 1000 : 100;
  };

  useEffect(() => {
    if (worldRef.current) {
      // Sync currentUser if it changed (e.g. initial join)
      if (currentUser) updateUserSprite(currentUser, true);

      // Remove users no longer present
      Object.keys(usersRef.current).forEach((id) => {
        if (id !== currentUser?.id && !otherUsers[id]) {
          worldRef.current.removeChild(usersRef.current[id]);
          delete usersRef.current[id];
        }
      });

      // Update or add others
      Object.values(otherUsers).forEach((user) => {
        updateUserSprite(user);
      });
      
      // Sort children by zIndex
      worldRef.current.children.sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
    }
  }, [otherUsers, currentUser]);

  return <div ref={pixiContainerRef} className="w-full h-full bg-slate-950" />;
};

export default CosmosView;
