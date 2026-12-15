import { useCallback, useEffect, useState } from 'react';
import { getProducts, createProduct, updateProduct, deleteProduct } from '../services/api';
import { useAuth } from '../context/AuthContext';

const EMPTY_FORM = {
  title: '',
  description: '',
  category: '',
  price: '',
  stock: '',
  rating: '',
  thumbnail: '',
};

const money = (n) =>
  `${Number(n || 0).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} DH`;

export default function Admin() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await getProducts({ page, limit: 10 });
      setProducts(res.data);
      setPages(res.pages);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    const data = {
      title: form.title,
      category: form.category,
      description: form.description,
    };
    if (form.price !== '') data.price = Number(form.price);
    if (form.stock !== '') data.stock = Number(form.stock);
    if (form.rating !== '') data.rating = Number(form.rating);
    if (form.thumbnail !== '') data.thumbnail = form.thumbnail;

    try {
      if (editingId) {
        await updateProduct(editingId, data);
        setSuccess('Produit modifié avec succès.');
      } else {
        await createProduct(data);
        setSuccess('Produit ajouté avec succès.');
      }
      resetForm();
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (p) => {
    setEditingId(p.id);
    setForm({
      title: p.title,
      description: p.description || '',
      category: p.category,
      price: String(p.price),
      stock: String(p.stock),
      rating: String(p.rating ?? ''),
      thumbnail: p.thumbnail || '',
    });
    setSuccess('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Supprimer « ${p.title} » ?`)) return;
    setError('');
    setSuccess('');
    try {
      await deleteProduct(p.id);
      setSuccess('Produit supprimé.');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="page admin-page">
      <div className="admin-top">
        <div>
          <span className="admin-badge">Gestion catalogue</span>
          <h1>Administration</h1>
        </div>
        <div className="admin-session">
          <span>Connecté : <strong>{user.nom}</strong></span>
          <span className="role-chip">{user.role}</span>
        </div>
      </div>

      {/* Formulaire d'ajout / modification */}
      <section className="admin-panel">
        <div className="admin-panel-head">
          <h2>{editingId ? 'Modifier le produit' : 'Ajouter un produit'}</h2>
          {editingId && <span className="editing-tag">Édition #{editingId}</span>}
        </div>

        <form onSubmit={handleSubmit} className="admin-form-card">
          <div className="admin-form-grid">
            <div className="form-group">
              <label htmlFor="prod-title">Titre *</label>
              <input
                id="prod-title"
                name="title"
                placeholder="Ex. Casque audio sans fil"
                value={form.title}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="prod-category">Catégorie *</label>
              <input
                id="prod-category"
                name="category"
                placeholder="Ex. Audio"
                value={form.category}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="prod-price">Prix (DH) *</label>
              <input
                id="prod-price"
                name="price"
                type="number"
                step="0.01"
                placeholder="0.00"
                value={form.price}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="prod-stock">Stock</label>
              <input
                id="prod-stock"
                name="stock"
                type="number"
                placeholder="Quantité disponible"
                value={form.stock}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="prod-rating">Note (0 - 5)</label>
              <input
                id="prod-rating"
                name="rating"
                type="number"
                step="0.1"
                min="0"
                max="5"
                placeholder="4.5"
                value={form.rating}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="prod-thumbnail">URL de l'image</label>
              <input
                id="prod-thumbnail"
                name="thumbnail"
                placeholder="https://..."
                value={form.thumbnail}
                onChange={handleChange}
              />
            </div>

            <div className="form-group form-group-full">
              <label htmlFor="prod-description">Description</label>
              <textarea
                id="prod-description"
                name="description"
                placeholder="Décrivez brièvement le produit..."
                value={form.description}
                onChange={handleChange}
              />
            </div>
          </div>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className="success-banner" role="status">
              {success}
            </p>
          )}

          <div className="admin-form-actions">
            <button type="submit" disabled={submitting}>
              {submitting
                ? 'Enregistrement...'
                : editingId
                  ? 'Enregistrer les modifications'
                  : 'Ajouter le produit'}
            </button>
            {editingId && (
              <button type="button" className="btn-secondary" onClick={resetForm}>
                Annuler
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Tableau des produits */}
      <section className="admin-panel">
        <h2>Produits ({products.length})</h2>
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Aperçu</th>
                <th>Titre</th>
                <th>Catégorie</th>
                <th>Prix</th>
                <th>Stock</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>
                    {p.thumbnail ? (
                      <img src={p.thumbnail} alt={p.title} className="admin-thumb" />
                    ) : (
                      <span className="no-thumb">—</span>
                    )}
                  </td>
                  <td className="prod-title-cell">{p.title}</td>
                  <td>
                    <span className="cat-tag">{p.category}</span>
                  </td>
                  <td className="money-cell">{money(p.price)}</td>
                  <td>
                    <span className={`stock-pill ${Number(p.stock) <= 0 ? 'out' : 'in'}`}>
                      {p.stock}
                    </span>
                  </td>
                  <td className="row-actions">
                    <button type="button" className="btn-edit" onClick={() => handleEdit(p)}>
                      Modifier
                    </button>
                    <button type="button" className="danger" onClick={() => handleDelete(p)}>
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pages > 1 && (
          <div className="pagination">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((prev) => prev - 1)}
            >
              ← Précédent
            </button>
            <span>
              Page {page} / {pages}
            </span>
            <button
              type="button"
              disabled={page >= pages}
              onClick={() => setPage((prev) => prev + 1)}
            >
              Suivant →
            </button>
          </div>
        )}
      </section>
    </div>
  );
}