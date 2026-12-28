import { useCallback, useEffect, useRef, useState } from "react";
import {
  getDashboardWorkspaces,
  type DashboardWorkspaceSummary,
} from "@/api/adapters/dashboard";

export type WorkspacesState = "loading" | "loaded" | "empty" | "error";

export interface DashboardWorkspacesData {
  workspacesState: WorkspacesState;
  workspaces: DashboardWorkspaceSummary[];
  workspacesError: unknown;
  loadWorkspaces: () => void;
}

/**
 * Loads the current user's dashboard workspace summaries with a
 * loading/loaded/empty/error state machine. Ignores stale responses and
 * state updates after unmount; `loadWorkspaces` can be called to retry.
 */
export function useDashboardWorkspaces(): DashboardWorkspacesData {
  const [workspacesState, setWorkspacesState] = useState<WorkspacesState>("loading");
  const [workspaces, setWorkspaces] = useState<DashboardWorkspaceSummary[]>([]);
  const [workspacesError, setWorkspacesError] = useState<unknown>(undefined);

  // Ignore stale responses and state updates after unmount.
  const requestSeqRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const loadWorkspaces = useCallback(() => {
    const requestId = ++requestSeqRef.current;
    setWorkspacesState("loading");
    setWorkspacesError(undefined);
    const isCurrent = () =>
      isMountedRef.current && requestId === requestSeqRef.current;

    getDashboardWorkspaces()
      .then((data) => {
        if (!isCurrent()) return;
        setWorkspaces(data);
        setWorkspacesState(data.length === 0 ? "empty" : "loaded");
      })
      .catch((err: unknown) => {
        if (!isCurrent()) return;
        setWorkspacesError(err);
        setWorkspacesState("error");
      });
  }, []);

  useEffect(() => {
    loadWorkspaces();
  }, [loadWorkspaces]);

  return { workspacesState, workspaces, workspacesError, loadWorkspaces };
}
