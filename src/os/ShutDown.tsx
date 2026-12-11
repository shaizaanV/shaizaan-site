import { useEffect, useRef } from "react";
import { OS_NAME } from "./brand";
import { PixelIcon } from "./PixelIcon";

/** Start > Shut down…: the desktop is "off" until Restart. */
export function ShutDown({ onRestart }: { onRestart: () => void }) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  useEffect(() => buttonRef.current?.focus(), []);

  return (
    <div className="shutdown" role="alertdialog" aria-labelledby="shutdown-title" aria-describedby="shutdown-text">
      <PixelIcon name="logo" size={72} />
      <h2 id="shutdown-title">{OS_NAME} has shut down.</h2>
      <p id="shutdown-text">It's now safe to close this tab.</p>
      <button ref={buttonRef} type="button" className="bevel" onClick={onRestart}>
        Restart
      </button>
    </div>
  );
}
