// Avis d'un produit : liste paginée par curseur (« Charger plus ») et formulaire.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getReviews, createReview, deleteReview } from '../services/api';
import { useAuth } from '../context/AuthContext';

const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

export default function Reviews({ productId, onChange }) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  // Incrémenté pour recharger la première page après un ajout ou une suppression.
  const [reloadKey, setReloadKey] = useState(0);
  // Formulaire.
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [formError, setFormError] = useState(null);
  const [sending, setSending] = useState(false);

  // Première page.
  useEffect(() => {
    let cancelled = false;
    getReviews(productId)
      .then((res) => {
        if (cancelled) return;
        setReviews(res.data);
        setNextCursor(res.nextCursor);
        setError(null);
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [productId, reloadKey]);

  // Page suivante : on envoie le curseur reçu et on ajoute à la suite.
  const loadMore = async () => {
    try {
      setLoading(true);
      const res = await getReviews(productId, nextCursor);
      setReviews((prev) => [...prev, ...res.data]);
      setNextCursor(res.nextCursor);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Recharge la liste et prévient la page (nouvelle note moyenne).
  const refresh = () => {
    setReloadKey((k) => k + 1);
    onChange?.();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    setSending(true);
    try {
      await createReview(productId, Number(rating), comment.trim() || undefined);
      setComment('');
      refresh();
    } catch (err) {
      // 409 : index unique (produit, utilisateur) côté API. 401 : redirection gérée par api.js.
      setFormError(err.status === 409 ? 'Vous avez déjà noté ce produit.' : err.message);
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteReview(id);
      refresh();
    } catch (err) {
      setError(err.message);
    }
  };

  const userId = user?._id || user?.id;

  return (
    <section className="reviews">
      <h2>Avis</h2>

      {user ? (
        <form onSubmit={handleSubmit} className="review-form">
          <label>
            Note :{' '}
            <select value={rating} onChange={(e) => setRating(e.target.value)}>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{stars(n)}</option>
              ))}
            </select>
          </label>
          <textarea
            placeholder="Votre commentaire (facultatif, 500 caractères max)"
            maxLength={500}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <button type="submit" disabled={sending}>Publier mon avis</button>
          {formError && <p className="error">{formError}</p>}
        </form>
      ) : (
        <p><Link to="/login">Connectez-vous</Link> pour laisser un avis.</p>
      )}

      {error && <p className="error">Erreur : {error}</p>}
      {!loading && reviews.length === 0 && <p>Aucun avis pour ce produit.</p>}

      <ul className="review-list">
        {reviews.map((r) => (
          <li key={r._id}>
            <strong>{r.user?.nom || 'Utilisateur'}</strong>{' '}
            <span className="stars">{stars(r.rating)}</span>{' '}
            <small>{new Date(r.createdAt).toLocaleDateString('fr-FR')}</small>
            {r.comment && <p>{r.comment}</p>}
            {(r.user?._id === userId || user?.role === 'admin') && (
              <button className="link-btn" onClick={() => handleDelete(r._id)}>Supprimer</button>
            )}
          </li>
        ))}
      </ul>

      {loading && <p>Chargement des avis...</p>}
      {nextCursor && !loading && <button onClick={loadMore}>Charger plus</button>}
    </section>
  );
}