import { useEffect, useMemo, useState } from 'react';
import { getTopCustomers, getSalesByCategory, getMonthlyRevenue } from '../services/api';

const money = (n) =>
  `${Number(n || 0).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} DH`;

export default function AdminStats() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState('');
  const [top, setTop] = useState([]);
  const [categories, setCategories] = useState([]);
  const [months, setMonths] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    Promise.all([getTopCustomers(), getSalesByCategory(), getMonthlyRevenue(year)])
      .then(([t, c, m]) => {
        if (cancelled) return;
        setTop(t);
        setCategories(c);
        setMonths(m);
        setError(null);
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
  }, [year]);

  const summary = useMemo(() => {
    const totalRevenue = months.reduce((acc, item) => acc + Number(item.revenue || 0), 0);
    const totalOrders = months.reduce((acc, item) => acc + Number(item.orderCount || 0), 0);
    const totalItemsSold = categories.reduce((acc, item) => acc + Number(item.quantity || 0), 0);
    const maxRevenue = Math.max(1, ...months.map((m) => Number(m.revenue || 0)));

    return { totalRevenue, totalOrders, totalItemsSold, maxRevenue };
  }, [months, categories]);

  if (loading) {
    return (
      <div className="page stats">
        <div className="stats-loading">Chargement des statistiques...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page stats">
        <p className="error" role="alert">
          Erreur : {error}
        </p>
      </div>
    );
  }

  return (
    <div className="page stats">
      <div className="stats-header">
        <div>
          <span className="stats-badge">Tableau de bord admin</span>
          <h1>Statistiques</h1>
        </div>
      </div>

      {/* Cartes de synthèse */}
      <section className="kpi-grid" aria-label="Indicateurs clés">
        <div className="kpi-card">
          <span className="kpi-label">Chiffre d'affaires ({year || '12 derniers mois'})</span>
          <strong className="kpi-value">{money(summary.totalRevenue)}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Commandes sur la période</span>
          <strong className="kpi-value">{summary.totalOrders}</strong>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Articles vendus</span>
          <strong className="kpi-value">{summary.totalItemsSold}</strong>
        </div>
      </section>

      {/* Graphique mensuel */}
      <section className="stats-panel">
        <div className="panel-head">
          <h2>Chiffre d'affaires mensuel</h2>
          <select
            aria-label="Filtrer par année"
            value={year}
            onChange={(e) => setYear(e.target.value)}
          >
            <option value="">12 derniers mois</option>
            <option value={currentYear}>{currentYear}</option>
            <option value={currentYear - 1}>{currentYear - 1}</option>
          </select>
        </div>

        {months.length === 0 ? (
          <p className="empty-state">Aucune vente sur cette période.</p>
        ) : (
          <div className="bars">
            {months.map((m) => (
              <div key={m.month} className="bar-row">
                <span className="bar-label">{m.month}</span>
                <div className="bar-track">
                  <div
                    className="bar"
                    style={{ width: `${(Number(m.revenue || 0) / summary.maxRevenue) * 100}%` }}
                  />
                </div>
                <span className="bar-meta">
                  <strong>{money(m.revenue)}</strong> · {m.orderCount} cmd
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Deux tableaux côte à côte sur grand écran */}
      <div className="stats-tables-grid">
        <section className="stats-panel">
          <h2>Top 5 clients</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Email</th>
                  <th>Cmd</th>
                  <th>Total dépensé</th>
                </tr>
              </thead>
              <tbody>
                {top.map((c, index) => (
                  <tr key={c.userId}>
                    <td>
                      <span className="rank-pill">#{index + 1}</span>
                      {c.nom}
                    </td>
                    <td className="muted-cell">{c.email}</td>
                    <td>{c.orderCount}</td>
                    <td className="money-cell">{money(c.totalSpent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="stats-panel">
          <h2>Ventes par catégorie</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Catégorie</th>
                  <th>Articles</th>
                  <th>Chiffre d'affaires</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.category}>
                    <td>
                      <span className="cat-tag">{c.category}</span>
                    </td>
                    <td>{c.quantity}</td>
                    <td className="money-cell">{money(c.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}