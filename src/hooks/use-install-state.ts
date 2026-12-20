import { useEffect, useState } from "react";
import {
  getInstallState,
  subscribeInstallState,
  type InstallState,
} from "@/lib/install-prompt";

/**
 * Tracks whether this device is already running the installed app, and whether
 * the browser is holding an install offer. Entry points use it to stop asking
 * a guest to install something they already have.
 */
export function useInstallState(): InstallState {
  const [state, setState] = useState<InstallState>(getInstallState);

  useEffect(() => subscribeInstallState(() => setState(getInstallState())), []);

  return state;
}
