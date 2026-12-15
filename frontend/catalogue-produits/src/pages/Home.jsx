import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="page home-page">
      <section className="home-hero">
        <h1>Bienvenue sur mon store</h1>
        <p className="home-lead">
          Découvrez nos produits
        </p>

        <div className="home-actions">
          <Link to="/produits" className="btn">
            Voir le catalogue
          </Link>
         
        </div>
      </section>

      
    </div>
  );
}