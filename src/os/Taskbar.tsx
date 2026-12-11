import { appsById } from "../apps/registry";
import { PixelIcon } from "./PixelIcon";
import { useSound } from "./sound";
import { StartMenu } from "./StartMenu";
import "./taskbar.css";
import { TrayClock } from "./TrayClock";
import { useWindows } from "./windowStore";

export function Taskbar({ onRestart, onShutDown }: { onRestart: () => void; onShutDown: () => void }) {
  const wm = useWindows();
  const sound = useSound();

  return (
    <nav className="taskbar" aria-label="Taskbar">
      <StartMenu onRestart={onRestart} onShutDown={onShutDown} />

      <ul className="taskbar__tasks" aria-label="Open windows">
        {wm.windows.map((win) => {
          const front = wm.focused?.id === win.id;
          const app = appsById[win.id];
          return (
            <li key={win.id}>
              <button
                type="button"
                className="bevel task"
                aria-pressed={front}
                onClick={() => (front ? wm.minimize(win.id) : wm.open(win.id))}
              >
                <PixelIcon name={app.icon} size={14} />
                <span>{app.title}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="taskbar__tray bevel-in">
        <button
          type="button"
          className="bevel snd"
          aria-pressed={sound.on}
          aria-label="Sound"
          title={sound.on ? "Sound is on" : "Sound is off"}
          onClick={sound.toggle}
        >
          {sound.on ? "SND ON" : "SND OFF"}
        </button>
        <TrayClock />
      </div>
    </nav>
  );
}
