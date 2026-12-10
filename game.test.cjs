const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { test } = require("node:test");
const vm = require("node:vm");

function createGame() {
  const elements = new Map();
  const context = new Proxy({}, { get: () => () => {} });
  const document = {
    getElementById(id) {
      if (!elements.has(id)) {
        elements.set(id, {
          width: 480,
          height: 720,
          getContext: () => context,
          addEventListener(event, handler) { this[event] = handler; }
        });
      }
      return elements.get(id);
    },
    addEventListener() {}
  };
  const window = {
    addEventListener(event, handler) { this[event] = handler; }
  };
  const game = vm.createContext({ document, window, requestAnimationFrame() {} });
  vm.runInContext(readFileSync(`${__dirname}/game.js`, "utf8"), game);
  return {
    run: code => vm.runInContext(code, game),
    click: id => elements.get(id).click(),
    pressSpace: () => window.keydown({
      key: " ", code: "Space", repeat: false, preventDefault() {}
    })
  };
}

test("space and the fire button shoot upward from the nose with a cooldown", () => {
  const game = createGame();
  game.click("fire");
  assert.equal(game.run("bullets.length"), 0);
  game.click("start");
  game.pressSpace();
  assert.equal(game.run("bullets.length"), 1);
  assert.equal(game.run("bullets[0].x"), game.run("plane.x"));
  assert.ok(game.run("bullets[0].y < plane.y - 31"));
  const initialY = game.run("bullets[0].y");
  game.click("fire");
  assert.equal(game.run("bullets.length"), 1);
  game.run("update(0.1)");
  assert.equal(game.run("bullets[0].y"), initialY - 50);
  game.run("update(0.25)");
  game.click("fire");
  assert.equal(game.run("bullets.length"), 2);
});

test("an upward bullet destroys only one enemy and awards points once", () => {
  const game = createGame();
  game.click("start");
  game.run(`
    guns = [
      { x: plane.x, y: plane.y - 70, timer: 10 },
      { x: plane.x, y: plane.y - 70, timer: 10 }
    ];
  `);
  game.click("fire");
  game.run("update(0.05)");
  assert.equal(game.run("guns.length"), 1);
  assert.equal(game.run("bullets.length"), 0);
  assert.equal(game.run("explosions.length"), 1);
  assert.equal(game.run("score"), 100);
  assert.equal(game.run("plane.lives"), 3);
  game.run("update(0.05)");
  assert.equal(game.run("score"), 100);
});

test("bullets leave the top of the field and reset clears firing state", () => {
  const game = createGame();
  game.click("start");
  game.run("plane.y = 60");
  game.click("fire");
  game.run("update(0.1)");
  assert.equal(game.run("bullets.length"), 0);
  game.run("update(0.25)");
  game.click("fire");
  assert.equal(game.run("bullets.length"), 1);
  game.run("reset()");
  assert.equal(game.run("bullets.length"), 0);
  assert.equal(game.run("fireCooldown"), 0);
});
