import { RdnPhaserScene } from "./rnd-phaser.scene";

describe("RdnPhaserScene rotation", () => {
  it("commits the rotation before its snap animation completes", () => {
    const scene = Object.create(RdnPhaserScene.prototype) as RdnPhaserScene;
    const internals = scene as unknown as {
      actions: { rotate: jasmine.Spy; audioCue: jasmine.Spy };
      model: { level: { positions: number }; state: { rotationTurns: number } };
      wheel: object;
      dragging: boolean;
      dragDelta: number;
      infoScrollDragY: number | null;
      tweens: { add: (config: { onComplete: () => void }) => void };
      setWheelAngle: jasmine.Spy;
      flushPendingRender: jasmine.Spy;
      release: () => void;
    };
    const rotate = jasmine.createSpy("rotate");
    let finishSnap: (() => void) | undefined;

    internals.actions = { rotate, audioCue: jasmine.createSpy("audioCue") };
    internals.model = { level: { positions: 4 }, state: { rotationTurns: 0 } };
    internals.wheel = {};
    internals.dragging = true;
    internals.dragDelta = 90;
    internals.infoScrollDragY = null;
    internals.tweens = { add: (config: { onComplete: () => void }) => { finishSnap = config.onComplete; } };
    internals.setWheelAngle = jasmine.createSpy("setWheelAngle");
    internals.flushPendingRender = jasmine.createSpy("flushPendingRender");

    internals.release();
    expect(rotate).toHaveBeenCalledOnceWith("CW", 1);

    finishSnap?.();
    expect(rotate).toHaveBeenCalledTimes(1);
  });
});
