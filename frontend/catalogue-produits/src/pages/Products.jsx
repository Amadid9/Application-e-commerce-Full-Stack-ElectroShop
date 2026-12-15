// Importe les hooks React pour l'état et le chargement.
import { useEffect, useState } from 'react';
import { getProducts, getCategories } from '../services/api';
import ProductCard from '../components/ProductCard';

// Catalogue paginé : recherche, catégorie, tri, prix min/max et « en stock ».
export default function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('');
  // Champs tapés, puis valeurs réellement envoyées (au clic sur Rechercher).
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [minInput, setMinInput] = useState('');
  const [maxInput, setMaxInput] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [inStock, setInStock] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getCategories().then(setCategories).catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setError(null);
        // Les filtres de prix et de stock ne sont envoyés que s'ils sont remplis.
        const res = await getProducts({
          page, limit: 12, category, q, sort,
          ...(minPrice && { minPrice }),
          ...(maxPrice && { maxPrice }),
          ...(inStock && { inStock: 'true' }),
        });
        if (!cancelled) {
          setProducts(res.data);
          setPages(res.pages);
          setTotal(res.total);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [page, category, q, sort, minPrice, maxPrice, inStock]);

  // Applique recherche et prix, et revient à la première page.
  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setQ(search.trim());
    setMinPrice(minInput);
    setMaxPrice(maxInput);
  };

  return (
    <div className="page">
      <h1>Catalogue des produits</h1>

      <form onSubmit={handleSearch} className="filters">
        <input
          placeholder="Rechercher un produit..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <input
          type="number" min="0" placeholder="Prix min"
          value={minInput} onChange={(e) => setMinInput(e.target.value)}
        />
        <input
          type="number" min="0" placeholder="Prix max"
          value={maxInput} onChange={(e) => setMaxInput(e.target.value)}
        />
        <button type="submit">Rechercher</button>
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
          <option value="">Toutes les catégories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
          <option value="">Plus récents</option>
          <option value="price">Prix croissant</option>
          <option value="-price">Prix décroissant</option>
          <option value="rating">Mieux notés</option>
        </select>
        <label className="checkbox">
          <input
            type="checkbox" checked={inStock}
            onChange={(e) => { setInStock(e.target.checked); setPage(1); }}
          />
          En stock uniquement
        </label>
      </form>

      {loading && <p>Chargement des produits...</p>}
      {error && <p className="error">Erreur : {error}</p>}
      {!loading && !error && (
        <>
          <p>{total} produit(s) trouvé(s)</p>
          <div className="grid">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          {pages > 1 && (
            <div className="pagination">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)}>← Précédent</button>
              <span>Page {page} / {pages}</span>
              <button disabled={page >= pages} onClick={() => setPage(page + 1)}>Suivant →</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}