// Importe la classe de base de React pour créer une frontière d'erreur // page des erreurs.
import { Component } from 'react';

// Définit un composant qui intercepte les erreurs de ses composants enfants.
export default class ErrorBoundary extends Component {
  // Initialise l'état sans erreur et sans détail à afficher.
  state = { hasError: false, error: null };

  // Met à jour l'état lorsque React signale une erreur pendant le rendu.
  static getDerivedStateFromError(error) {
    // Active l'affichage de secours et conserve l'erreur concernée.
    return { hasError: true, error };
  }

  // Reçoit les détails de l'erreur pour faciliter le diagnostic en console.
  componentDidCatch(error, info) {
    // Signale l'erreur et les informations sur l'arbre de composants.
    console.error('Erreur capturée :', error, info);
  }

  // Choisit entre l'écran de secours et le contenu normal des enfants.
  render() {
    // Affiche une interface alternative après une erreur interceptée.
    if (this.state.hasError) {
      // Retourne le panneau qui explique l'erreur et permet de réessayer.
      return (
        // Conteneur visuel du message d'erreur.
        <div className="error-box">
          {/* Titre de l'écran d'erreur affiché à l'utilisateur. */}
          <h2>Une erreur est survenue</h2>
          {/* Affiche le message fourni par l'objet erreur, s'il existe. */}
          <p>{this.state.error?.message}</p>
          {/* Réinitialise l'état pour tenter de rendre les enfants à nouveau. */}
          <button onClick={() => this.setState({ hasError: false, error: null })}>
            {/* Libellé de l'action de nouvelle tentative. */}
            Réessayer
          </button>
          {/* Ferme le conteneur du panneau de secours. */}
        </div>
      );
    }
    // En l'absence d'erreur, affiche le contenu encapsulé par la frontière.
    return this.props.children;
  }
}
