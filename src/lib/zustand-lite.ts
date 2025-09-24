/* eslint-disable no-unused-vars */
import { useSyncExternalStore } from "react";

export type StateCreator<TState, TSetState = SetState<TState>, TGetState = GetState<TState>, TStore = StoreApi<TState>> = (
  set: TSetState,
  get: TGetState,
  api: TStore
) => TState;

export type GetState<TState> = () => TState;

export type SetState<TState> = (
  partial: Partial<TState> | ((state: TState) => Partial<TState>),
  replace?: boolean
) => void;

export type SubscribeListener<TState> = (state: TState, previousState: TState) => void;

export interface StoreApi<TState> {
  getState: GetState<TState>;
  setState: SetState<TState>;
  subscribe: (listener: SubscribeListener<TState>) => () => void;
}

export interface UseBoundStore<TState> {
  (): TState;
  <TSelected>(selector: (state: TState) => TSelected): TSelected;
  getState: GetState<TState>;
  setState: SetState<TState>;
  subscribe: StoreApi<TState>["subscribe"];
}

export function create<TState>(initializer: StateCreator<TState>): UseBoundStore<TState>; // eslint-disable-line @typescript-eslint/no-use-before-define
export function create<TState>(initializer: StateCreator<TState>) {
  let state: TState;
  const listeners = new Set<SubscribeListener<TState>>();

  const getState: GetState<TState> = () => state;

  const setState: SetState<TState> = (partial, replace) => {
    const nextState =
      typeof partial === "function" ? (partial as (state: TState) => Partial<TState>)(state) : partial;
    if (nextState === state) return;
    const previousState = state;
    state = replace ? (nextState as TState) : { ...state, ...nextState };
    listeners.forEach((listener) => listener(state, previousState));
  };

  const subscribe: StoreApi<TState>["subscribe"] = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  const api: StoreApi<TState> = {
    getState,
    setState,
    subscribe,
  };

  state = initializer(setState, getState, api);

  const useBoundStore: UseBoundStore<TState> = ((selector?: (state: TState) => unknown) => {
    const selectorFn = selector ?? ((s: TState) => s);
    return useSyncExternalStore(api.subscribe, () => selectorFn(api.getState()), () => selectorFn(api.getState()));
  }) as UseBoundStore<TState>;

  useBoundStore.getState = api.getState;
  useBoundStore.setState = api.setState;
  useBoundStore.subscribe = api.subscribe;

  return useBoundStore;
}
