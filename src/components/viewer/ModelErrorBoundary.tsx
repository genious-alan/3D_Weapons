import { Component, type ReactNode } from 'react';

/* ---------------------------------------------------------------
   Capture les erreurs de chargement d'un modèle 3D (fichier
   manquant ou corrompu) et affiche une scène de substitution.
   --------------------------------------------------------------- */

interface ModelErrorBoundaryProps {
  fallback: ReactNode;
  onError?: (erreur: Error) => void;
  children: ReactNode;
}

interface ModelErrorBoundaryState {
  enErreur: boolean;
}

export class ModelErrorBoundary extends Component<ModelErrorBoundaryProps, ModelErrorBoundaryState> {
  state: ModelErrorBoundaryState = { enErreur: false };

  static getDerivedStateFromError(): ModelErrorBoundaryState {
    return { enErreur: true };
  }

  componentDidCatch(erreur: Error): void {
    this.props.onError?.(erreur);
  }

  render(): ReactNode {
    return this.state.enErreur ? this.props.fallback : this.props.children;
  }
}
