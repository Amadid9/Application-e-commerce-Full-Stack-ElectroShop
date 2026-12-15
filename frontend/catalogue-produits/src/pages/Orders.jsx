import { useEffect, useState } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { getOrders, updateOrderStatus } from '../services/api';
import { useAuth } from '../context/AuthContext';

const STATUS_META = {
  pending: { label: 'En attente', tone: 'pending' },
  validated: { label: 'Validée', tone: 'validated' },
  cancelled: { label: 'Annulée', tone: 'cancelled' },
  paid: { label: 'Payée', tone: 'paid' },
  shipped: { label: 'Expédiée', tone: 'shipped' },
};

const money = (n) =>
  `${Number(n || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DH`;

export default function Orders() {
  const { user } = useAuth();
  const location = useLocation();
  const success = location.state?.success;

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Identifiant de la commande en cours de modification, et erreur éventuelle.
  const [busyId, setBusyId] = useState(null);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getOrders()
      .then((data) => {
        if (!cancelled) setOrders(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // L'admin valide ou annule une commande en attente.
  const changeStatus = async (id, status) => {
    if (status === 'cancelled' && !window.confirm('Annuler cette commande ?')) return;
    setBusyId(id);
    setActionError(null);
    try {
      await updateOrderStatus(id, status);
      setOrders((prev) => prev.map((o) => (o._id === id ? { ...o, status } : o)));
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="page orders-page">
      <div className="orders-header">
        <div>
          <span className="orders-badge">
            {user?.role === 'admin' ? 'Suivi global' : 'Historique'}
          </span>
          <h1>{user?.role === 'admin' ? 'Toutes les commandes' : 'Mes commandes'}</h1>
        </div>

        {!loading && !error && orders.length > 0 && (
          <span className="orders-count">
            {orders.length} {orders.length > 1 ? 'commandes' : 'commande'}
          </span>
        )}
      </div>

      {success && (
        <p className="success-banner" role="status">
          {success}
        </p>
      )}

      {actionError && (
        <p className="error" role="alert">
          Erreur : {actionError}
        </p>
      )}

      {loading && (
        <div className="orders-state-card">Chargement des commandes...</div>
      )}

      {error && (
        <p className="error" role="alert">
          Erreur : {error}
        </p>
      )}

      {!loading && !error && orders.length === 0 && (
        <div className="orders-state-card orders-empty">
          <h2>Aucune commande pour le moment</h2>
          <p>Parcourez le catalogue pour ajouter des produits à votre panier.</p>
          <Link to="/produits" className="btn">
            Voir le catalogue
          </Link>
        </div>
      )}

      {!loading && !error && orders.length > 0 && (
        <div className="orders-list">
          {orders.map((o) => {
            const meta = STATUS_META[o.status] || { label: o.status, tone: 'default' };
            return (
              <article key={o._id} className="order-card">
                <div className="order-card-head">
                  <div className="order-meta">
                    <strong className="order-id">Commande n° {String(o._id).slice(-6)}</strong>
                    <span className="order-date">
                      {new Date(o.createdAt).toLocaleString('fr-FR')}
                    </span>
                  </div>
                  <span className={`order-status status-${meta.tone}`}>{meta.label}</span>
                </div>

                {user?.role === 'admin' && o.user && (
                  <p className="order-customer">
                    Client : <strong>{o.user.nom}</strong> <span>({o.user.email})</span>
                  </p>
                )}

                <ul className="order-items">
                  {o.items.map((it) => (
                    <li key={String(it.product)} className="order-item-row">
                      <span className="order-item-title">
                        {it.title} <span className="order-item-qty">× {it.quantity}</span>
                      </span>
                      <span className="order-item-subtotal">
                        {money(Number(it.price) * Number(it.quantity))}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="order-card-foot">
                  <span className="order-total-label">Total</span>
                  <strong className="order-total-value">{money(o.total)}</strong>
                </div>

                {user?.role === 'admin' && o.status === 'pending' && (
                  <div className="order-actions">
                    <button
                      type="button"
                      className="btn"
                      disabled={busyId === o._id}
                      onClick={() => changeStatus(o._id, 'validated')}
                    >
                      Valider
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      disabled={busyId === o._id}
                      onClick={() => changeStatus(o._id, 'cancelled')}
                    >
                      Annuler
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
