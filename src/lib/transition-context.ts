import { createContext, useContext } from 'react';

export interface TransitionCtx {
  exiting: boolean;
  navigateWithTransition: (to: string) => void;
}

export const TransitionContext = createContext<TransitionCtx>({
  exiting: false,
  navigateWithTransition: () => {},
});

export const useTransitionContext = () => useContext(TransitionContext);
