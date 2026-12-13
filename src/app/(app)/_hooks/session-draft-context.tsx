"use client";

import {
  createContext,
  useContext,
  useRef,
  useState,
  type ComponentProps,
  type SetStateAction,
} from "react";
import type { DraftAnswer } from "./useSessionCheckpoint";

export type SessionDrafts = {
  revision: number;
  elapsedMs: number;
  remainingMs: number | null;
  draftFor: (mapId: number | string) => DraftAnswer | undefined;
  edit: (answer: DraftAnswer) => void;
  submitted: (mapId: number | string) => Promise<void>;
  finish: () => Promise<boolean>;
  busy: boolean;
  pause: () => Promise<void>;
  pauseDisabled: boolean;
  saveError: string;
  answerControlsLocked: boolean;
  answerFormId: string;
  submitBarContainer: HTMLDivElement | null;
};

export const SessionDraftContext = createContext<SessionDrafts | null>(null);
export const useSessionDrafts = () => useContext(SessionDraftContext);

export function QuestionAnswerForm(props: ComponentProps<"form">) {
  const session = useSessionDrafts();
  return <form {...props} id={session?.answerFormId ?? props.id} />;
}

// A field only becomes dirty on an actual edit, including selecting false or
// clearing a value. Mounting/reopening an unanswered question records nothing.
export function useDraftField<T>(
  initial: T | (() => T),
  serialize: (value: T) => DraftAnswer,
) {
  const session = useSessionDrafts();
  const [value, setValue] = useState(initial);
  const latest = useRef(value);
  const edit = (update: SetStateAction<T>) => {
    const next =
      typeof update === "function"
        ? (update as (prior: T) => T)(latest.current)
        : update;
    latest.current = next;
    setValue(next);
    session?.edit(serialize(next));
  };
  return [value, edit] as const;
}
