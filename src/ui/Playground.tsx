import { useCallback, useEffect, useRef, useState } from "react";
import { Flag, Play, RotateCcw, Target, Trophy, X } from "lucide-react";
import type { GameRecord } from "../game/hub";

type Mode = "cricket" | "football" | null;

interface CricketGame {
  mode: "cricket";
  ball: number;
  runs: number;
  wickets: number;
  target: number;
  phase: "bowl" | "result" | "over";
  t: number;
  swung: boolean;
  hold: number;
  result: string;
  outcomes: string[];
  won: boolean;
  reported: boolean;
}

interface FootballGame {
  mode: "football";
  shot: number;
  goals: number;
  target: number;
  phase: "aim" | "flight" | "result" | "over";
  t: number;
  hold: number;
  aim: { x: number; y: number };
  keeper: { col: number; row: number };
  result: string;
  outcomes: string[];
  won: boolean;
  reported: boolean;
}

type ActiveGame = CricketGame | FootballGame;

export interface PlaygroundProps {
  neighbours: string[];
  cricket: GameRecord;
  football: { goals: number; matches: number; wins: number };
  onCricket: (runs: number, won: boolean) => void;
  onFootball: (goals: number, won: boolean) => void;
}

const CRICKET_TARGET = 34;
const FOOTBALL_TARGET = 3;

const newCricket = (): CricketGame => ({
  mode: "cricket",
  ball: 0,
  runs: 0,
  wickets: 0,
  target: CRICKET_TARGET,
  phase: "bowl",
  t: 0,
  swung: false,
  hold: 0,
  result: "The bowler is marking his run-up.",
  outcomes: [],
  won: false,
  reported: false,
});

const newFootball = (): FootballGame => ({
  mode: "football",
  shot: 0,
  goals: 0,
  target: FOOTBALL_TARGET,
  phase: "aim",
  t: 0,
  hold: 0,
  aim: { x: 0.5, y: 0.42 },
  keeper: { col: Math.floor(Math.random() * 3), row: Math.random() > 0.5 ? 0 : 1 },
  result: "Pick a corner the keeper is not guarding.",
  outcomes: [],
  won: false,
  reported: false,
});

export function Playground({
  neighbours,
  cricket,
  football,
  onCricket,
  onFootball,
}: PlaygroundProps) {
  const [mode, setMode] = useState<Mode>(null);
  const [view, setView] = useState({
    line: "",
    detail: "",
    over: false,
    score: "",
    swingEnabled: false,
    shotEnabled: false,
  });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const game = useRef<ActiveGame | null>(null);
  const pointer = useRef({ x: 0.5, y: 0.42 });
  const latest = useRef({ onCricket, onFootball });
  latest.current = { onCricket, onFootball };

  const publish = useCallback((active: ActiveGame) => {
    if (active.mode === "cricket") {
      setView({
        line:
          active.phase === "over"
            ? active.won
              ? "The lane erupts. You chased it down."
              : "The neighbours take the bragging rights today."
            : active.result,
        detail: `${active.outcomes.length} balls · ${active.target - active.runs > 0 ? `${active.target - active.runs} needed` : "target reached"}`,
        over: active.phase === "over",
        score: `${active.runs}/${active.wickets}`,
        swingEnabled: active.phase === "bowl",
        shotEnabled: false,
      });
    } else {
      setView({
        line:
          active.phase === "over"
            ? active.won
              ? "The shootout is yours. Chai on the neighbours."
              : "The keeper wins this one. Rematch tomorrow."
            : active.result,
        detail: `${active.outcomes.length} of 5 taken · ${active.target} to win`,
        over: active.phase === "over",
        score: `${active.goals}`,
        swingEnabled: false,
        shotEnabled: active.phase === "aim",
      });
    }
  }, []);

  const finish = useCallback(
    (active: ActiveGame) => {
      if (active.mode === "cricket") {
        active.phase = "over";
        active.won = active.runs >= active.target;
        if (!active.reported) {
          active.reported = true;
          latest.current.onCricket(active.runs, active.won);
        }
      } else {
        active.phase = "over";
        active.won = active.goals >= active.target;
        if (!active.reported) {
          active.reported = true;
          latest.current.onFootball(active.goals, active.won);
        }
      }
      publish(active);
    },
    [publish],
  );

  const nextBall = useCallback(
    (active: CricketGame) => {
      if (active.ball >= 6 || active.wickets >= 3 || active.runs >= active.target) {
        finish(active);
        return;
      }
      active.phase = "bowl";
      active.t = 0;
      active.swung = false;
      active.result = "Watch the bowler's arm.";
      publish(active);
    },
    [finish, publish],
  );

  const resolveBall = useCallback(
    (active: CricketGame, metres: number, label: string, wicket = false) => {
      active.runs += metres;
      if (wicket) active.wickets += 1;
      active.outcomes.push(label);
      active.ball += 1;
      active.hold = 1.4;
      active.phase = "result";
      active.result =
        metres >= 6
          ? "Six! Over the coconut palms and into the lane."
          : metres === 4
            ? "Four! Timed sweetly through the gap."
            : metres === 1
              ? "A quick single. Run it."
              : wicket
                ? "Bowled him. The stumps are everywhere."
                : "Beaten. The neighbours clap politely.";
      publish(active);
    },
    [publish],
  );

  const swing = useCallback(() => {
    const active = game.current;
    if (!active || active.mode !== "cricket") return;
    if (active.phase !== "bowl" || active.swung) return;
    active.swung = true;
    const timing = Math.abs(active.t - 0.88);
    if (timing < 0.035) resolveBall(active, 6, "6");
    else if (timing < 0.075) resolveBall(active, 4, "4");
    else if (timing < 0.13) resolveBall(active, 1, "1");
    else resolveBall(active, 0, "·");
  }, [resolveBall]);

  const shoot = useCallback(() => {
    const active = game.current;
    if (!active || active.mode !== "football" || active.phase !== "aim") return;
    const { x, y } = active.aim;
    if (x < 0.04 || x > 0.96 || y < 0.03 || y > 0.97) {
      active.phase = "flight";
      active.t = 0;
      active.outcomes.push("wide");
      active.result = "Wide of the post. The neighbours cheer the miss.";
      publish(active);
      return;
    }
    const col = Math.min(2, Math.floor(x * 3));
    const row = y < 0.5 ? 0 : 1;
    const saved = active.keeper.col === col && (active.keeper.row === row || row === 1);
    active.phase = "flight";
    active.t = 0;
    if (saved) {
      active.outcomes.push("save");
      active.result = "The keeper reads it and palms it away.";
    } else {
      active.goals += 1;
      active.outcomes.push("goal");
      active.result = "Goal! Right where the keeper was not.";
    }
    publish(active);
  }, [publish]);

  const nextShot = useCallback(
    (active: FootballGame) => {
      if (active.shot >= 5 || active.goals >= active.target) {
        finish(active);
        return;
      }
      active.phase = "aim";
      active.t = 0;
      active.keeper = {
        col: Math.floor(Math.random() * 3),
        row: Math.random() > 0.5 ? 0 : 1,
      };
      active.result = "Pick a corner the keeper is not guarding.";
      publish(active);
    },
    [finish, publish],
  );

  const start = (next: Mode) => {
    setMode(next);
    game.current = next === "cricket" ? newCricket() : next === "football" ? newFootball() : null;
    if (game.current) publish(game.current);
  };

  // Rendering loop and input.
  useEffect(() => {
    if (!mode || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const host = canvas.parentElement!;
    let frame = 0;
    let previous = 0;
    let width = 0;
    let height = 0;
    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      if (!host.clientWidth) return;
      width = host.clientWidth;
      height = Math.max(300, host.clientHeight);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();

    const loop = (time: number) => {
      frame = requestAnimationFrame(loop);
      const dt = previous ? Math.min(0.05, (time - previous) / 1000) : 0;
      previous = time;
      const active = game.current;
      if (active?.mode === "cricket") {
        if (active.phase === "bowl") {
          active.t += dt / 1.6;
          if (active.t >= 1.02) {
            active.ball += 1;
            active.outcomes.push("·");
            active.phase = "result";
            active.hold = 1.2;
            active.result = "Played and missed. The bowler grins.";
            publish(active);
          }
        } else if (active.phase === "result") {
          active.hold -= dt;
          if (active.hold <= 0) nextBall(active);
        }
      } else if (active?.mode === "football") {
        if (active.phase === "flight") {
          active.t += dt / 0.5;
          if (active.t >= 1) {
            active.shot += 1;
            active.phase = "result";
            active.hold = 1.5;
            publish(active);
          }
        } else if (active.phase === "result") {
          active.hold -= dt;
          if (active.hold <= 0) nextShot(active);
        }
      }
      if (active?.mode === "cricket") drawCricket(ctx, width, height, active);
      else if (active) drawFootball(ctx, width, height, active, pointer.current);
      else clear(ctx, width, height);
    };
    frame = requestAnimationFrame(loop);

    const onKey = (event: KeyboardEvent) => {
      const active = game.current;
      if (!active) return;
      if (active.mode === "cricket" && (event.code === "Space" || event.code === "Enter")) {
        event.preventDefault();
        swing();
      } else if (active.mode === "football") {
        const step = event.shiftKey ? 0.02 : 0.06;
        if (event.code === "ArrowLeft") (pointer.current.x = clamp(pointer.current.x - step, 0, 1)), (active.aim = { ...pointer.current });
        else if (event.code === "ArrowRight") (pointer.current.x = clamp(pointer.current.x + step, 0, 1)), (active.aim = { ...pointer.current });
        else if (event.code === "ArrowUp") (pointer.current.y = clamp(pointer.current.y - step, 0, 1)), (active.aim = { ...pointer.current });
        else if (event.code === "ArrowDown") (pointer.current.y = clamp(pointer.current.y + step, 0, 1)), (active.aim = { ...pointer.current });
        else if (event.code === "Space" || event.code === "Enter") shoot();
        else return;
        event.preventDefault();
      }
    };
    window.addEventListener("keydown", onKey);

    const aimAt = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      pointer.current = { x: clamp(x, 0, 1), y: clamp(y, 0, 1) };
      const active = game.current;
      if (active?.mode === "football" && active.phase === "aim") {
        active.aim = { ...pointer.current };
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      const active = game.current;
      if (!active) return;
      if (active.mode === "cricket") swing();
      else {
        aimAt(event);
        shoot();
      }
    };
    const onMove = (event: PointerEvent) => aimAt(event);
    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onMove);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("keydown", onKey);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onMove);
    };
  }, [mode, nextBall, nextShot, publish, shoot, swing]);

  return (
    <div className="playground">
      <div className="playground-head">
        <div>
          <span className="eyebrow">THE NEIGHBOURHOOD PLAYGROUND</span>
          <h3>Gully cricket and a penalty shootout</h3>
          <p>
            {neighbours.length
              ? `${neighbours.join(", ")} are already on the ground.`
              : "The neighbours are already on the ground."}
          </p>
        </div>
        <div className="playground-records">
          <span>
            <Trophy size={13} /> Cricket {cricket.runs} runs · {cricket.wins} wins
          </span>
          <span>
            <Target size={13} /> Football {football.goals} goals · {football.wins} wins
          </span>
        </div>
      </div>
      <div className="playground-modes">
        <button
          className={mode === "cricket" ? "active" : ""}
          aria-pressed={mode === "cricket"}
          onClick={() => start("cricket")}
        >
          <Flag size={15} /> Play cricket
        </button>
        <button
          className={mode === "football" ? "active" : ""}
          aria-pressed={mode === "football"}
          onClick={() => start("football")}
        >
          <Target size={15} /> Play football
        </button>
      </div>
      {mode ? (
        <div className="playground-stage">
          <div className="playground-hud">
            <span className="playground-score">
              {mode === "cricket" ? "RUNS" : "GOALS"} <strong>{view.score}</strong>
            </span>
            <span className="playground-line" role="status">
              {view.line}
            </span>
            <span className="playground-detail">{view.detail}</span>
          </div>
          <canvas ref={canvasRef} aria-label={mode === "cricket" ? "Lane cricket ground" : "Neighbourhood goal"} />
          <div className="playground-actions">
            {mode === "cricket" ? (
              <button className="primary" onClick={swing} disabled={!view.swingEnabled}>
                <Play size={14} /> Swing
                <kbd>SPACE</kbd>
              </button>
            ) : (
              <button className="primary" onClick={shoot} disabled={!view.shotEnabled}>
                <Play size={14} /> Shoot
                <kbd>SPACE</kbd>
              </button>
            )}
            {view.over ? (
              <button onClick={() => start(mode)}>
                <RotateCcw size={14} /> Play again
              </button>
            ) : null}
            <button className="playground-close" onClick={() => setMode(null)}>
              <X size={14} /> Leave the ground
            </button>
          </div>
        </div>
      ) : (
        <p className="playground-hint">
          Six balls to chase 34, or five penalties to beat the keeper. Sound easy? The
          neighbours have been practising all evening.
        </p>
      )}
    </div>
  );
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

function clear(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.clearRect(0, 0, width, height);
}

function drawCricket(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  game: CricketGame,
) {
  ctx.clearRect(0, 0, width, height);
  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.42);
  sky.addColorStop(0, "#9dc7cc");
  sky.addColorStop(1, "#dbe7cf");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const horizon = height * 0.36;
  const field = ctx.createLinearGradient(0, horizon, 0, height);
  field.addColorStop(0, "#5f7d42");
  field.addColorStop(1, "#405b2e");
  ctx.fillStyle = field;
  ctx.fillRect(0, horizon, width, height - horizon);

  // Coconut palms on the far boundary.
  ctx.strokeStyle = "#3a4b2c";
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const x = (i / 8) * width;
    ctx.beginPath();
    ctx.moveTo(x, horizon);
    ctx.lineTo(x - 4, horizon - 22 - (i % 3) * 9);
    ctx.stroke();
    ctx.fillStyle = "#3f5c33";
    ctx.beginPath();
    ctx.ellipse(x - 4, horizon - 24 - (i % 3) * 9, 13, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pitch in perspective.
  const cx = width / 2;
  const nearY = height * 0.93;
  const pitchNear = Math.min(width * 0.2, 120);
  const pitchFar = Math.min(width * 0.035, 22);
  ctx.fillStyle = "#c9b184";
  ctx.beginPath();
  ctx.moveTo(cx - pitchFar, horizon + 8);
  ctx.lineTo(cx + pitchFar, horizon + 8);
  ctx.lineTo(cx + pitchNear, nearY);
  ctx.lineTo(cx - pitchNear, nearY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#ffffff88";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - pitchNear * 0.55, nearY - 14);
  ctx.lineTo(cx + pitchNear * 0.55, nearY - 14);
  ctx.stroke();

  // Boundary rope.
  ctx.strokeStyle = "#f2ead0";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, nearY + 6, width * 0.49, height * 0.09, 0, Math.PI, Math.PI * 2);
  ctx.stroke();

  // Stumps at both ends.
  const stumps = (x: number, y: number, size: number) => {
    ctx.fillStyle = "#f5efd8";
    for (const offset of [-1, 0, 1]) {
      ctx.fillRect(x + offset * size * 0.5 - size * 0.06, y - size, size * 0.12, size);
    }
    ctx.fillStyle = "#c9be97";
    ctx.fillRect(x - size * 0.62, y - size * 0.94, size * 1.24, size * 0.1);
  };

  stumps(cx, horizon + 26, 16);
  stumps(cx - 4, nearY - 4, 34);

  // Batsman.
  ctx.save();
  ctx.translate(cx + 16, nearY - 6);
  const swingProgress = game.swung ? clamp(1 - Math.abs(game.t - 0.88) / 0.3, 0, 1) : 0;
  ctx.fillStyle = "#25384a";
  ctx.fillRect(-6, -42, 12, 30);
  ctx.fillStyle = "#d8b48c";
  ctx.beginPath();
  ctx.arc(0, -50, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f2ead0";
  ctx.save();
  ctx.rotate(-0.7 + swingProgress * 1.7);
  ctx.fillRect(0, -34, 4, 30);
  ctx.restore();
  ctx.restore();

  // Bowler at the far end.
  ctx.fillStyle = "#e7dcc0";
  ctx.beginPath();
  ctx.ellipse(cx - 6, horizon + 20, 4, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ball.
  if (game.phase === "bowl") {
    const t = clamp(game.t, 0, 1);
    const ease = t * t;
    const y = horizon + 22 + (nearY - horizon - 30) * ease;
    const x = cx - 6 + (18 + Math.sin(t * Math.PI) * 6) * ease;
    const radius = 2.4 + ease * 6.5;
    ctx.fillStyle = "#00000033";
    ctx.beginPath();
    ctx.ellipse(x + 2, y + radius * 0.9, radius * 0.9, radius * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    const ball = ctx.createRadialGradient(
      x - radius * 0.3,
      y - radius * 0.3,
      radius * 0.2,
      x,
      y,
      radius,
    );
    ball.addColorStop(0, "#f7d9a0");
    ball.addColorStop(1, "#9c2f28");
    ctx.fillStyle = ball;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Neighbours along the boundary.
  for (let i = 0; i < 6; i++) {
    const x = width * 0.08 + i * (width * 0.85) / 6;
    ctx.fillStyle = i % 2 ? "#2f4d63" : "#6d4a33";
    ctx.fillRect(x, nearY - 10, 7, 16);
    ctx.fillStyle = "#d8b48c";
    ctx.beginPath();
    ctx.arc(x + 3.5, nearY - 14, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFootball(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  game: FootballGame,
  pointer: { x: number; y: number },
) {
  ctx.clearRect(0, 0, width, height);
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#8fb7c2");
  sky.addColorStop(0.55, "#cddcc9");
  sky.addColorStop(1, "#2f4a2c");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const goalLeft = width * 0.22;
  const goalRight = width * 0.78;
  const goalTop = height * 0.26;
  const goalBottom = height * 0.74;

  // Goal net.
  ctx.fillStyle = "#ffffff10";
  ctx.fillRect(goalLeft, goalTop, goalRight - goalLeft, goalBottom - goalTop);
  ctx.strokeStyle = "#ffffff55";
  ctx.lineWidth = 1;
  for (let x = goalLeft; x <= goalRight; x += (goalRight - goalLeft) / 9) {
    ctx.beginPath();
    ctx.moveTo(x, goalTop);
    ctx.lineTo(x, goalBottom);
    ctx.stroke();
  }
  for (let y = goalTop; y <= goalBottom; y += (goalBottom - goalTop) / 5) {
    ctx.beginPath();
    ctx.moveTo(goalLeft, y);
    ctx.lineTo(goalRight, y);
    ctx.stroke();
  }
  ctx.strokeStyle = "#f7f4e6";
  ctx.lineWidth = 6;
  ctx.strokeRect(goalLeft, goalTop, goalRight - goalLeft, goalBottom - goalTop);

  // Keeper: leans into a zone before the shot.
  const keeperX =
    goalLeft + ((game.keeper.col + 0.5) / 3) * (goalRight - goalLeft);
  const keeperY = goalBottom - 4;
  ctx.fillStyle = "#f0c93f";
  ctx.fillRect(keeperX - 11, keeperY - 54, 22, 40);
  ctx.fillStyle = "#2b3a2a";
  ctx.fillRect(keeperX - 10, keeperY - 14, 8, 16);
  ctx.fillRect(keeperX + 2, keeperY - 14, 8, 16);
  ctx.fillStyle = "#d8b48c";
  ctx.beginPath();
  ctx.arc(keeperX, keeperY - 62, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f0c93f";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(keeperX - 11, keeperY - 46);
  ctx.lineTo(keeperX - 34, keeperY - (game.keeper.row === 0 ? 66 : 30));
  ctx.moveTo(keeperX + 11, keeperY - 46);
  ctx.lineTo(keeperX + 34, keeperY - (game.keeper.row === 0 ? 66 : 30));
  ctx.stroke();

  // Aiming crosshair.
  if (game.phase === "aim") {
    const aimX = goalLeft + pointer.x * (goalRight - goalLeft);
    const aimY = goalTop + pointer.y * (goalBottom - goalTop);
    ctx.strokeStyle = "#ffd447";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(aimX, aimY, 14, 0, Math.PI * 2);
    ctx.moveTo(aimX - 20, aimY);
    ctx.lineTo(aimX - 7, aimY);
    ctx.moveTo(aimX + 7, aimY);
    ctx.lineTo(aimX + 20, aimY);
    ctx.moveTo(aimX, aimY - 20);
    ctx.lineTo(aimX, aimY - 7);
    ctx.moveTo(aimX, aimY + 7);
    ctx.lineTo(aimX, aimY + 20);
    ctx.stroke();
  }

  // Ball.
  const aimX = goalLeft + game.aim.x * (goalRight - goalLeft);
  const aimY = goalTop + game.aim.y * (goalBottom - goalTop);
  const startX = width * 0.5;
  const startY = height * 0.99;
  const t = game.phase === "flight" || game.phase === "result" ? clamp(game.t, 0, 1) : 0;
  const eased = t * t;
  const ballX = startX + (aimX - startX) * eased;
  const ballY = startY + (aimY - startY) * eased;
  const radius = 13 - eased * 6;
  ctx.fillStyle = "#00000033";
  ctx.beginPath();
  ctx.ellipse(ballX, ballY + radius * 0.7, radius, radius * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f6f3e8";
  ctx.beginPath();
  ctx.arc(ballX, ballY, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#26303a";
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(ballX + Math.cos(angle) * radius * 0.5, ballY + Math.sin(angle) * radius * 0.5, radius * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
}
