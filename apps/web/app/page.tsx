const categories = ['Houses to Rent', 'Homes for Sale', 'Land', 'Commercial', 'Short Stays', 'Developments'];

export default function HomePage() {
  return (
    <main>
      <header className="topbar">
        <a className="brand" href="/" aria-label="KejaLens home"><span className="brand-mark">K</span> Keja<span>Lens</span><sup>™</sup></a>
        <nav><a href="#explore">Explore</a><a href="#how-it-works">How it works</a><a className="login" href="/login">Log in</a></nav>
      </header>
      <section className="hero">
        <div className="eyebrow">KENYA PROPERTY, MADE CLEARER</div>
        <h1>Find a place that<br/><em>feels like yours.</em></h1>
        <p>Discover homes, rentals, land and commercial spaces across Kenya with clearer information and more confidence.</p>
        <form className="search" action="/properties">
          <label className="sr-only" htmlFor="q">What are you looking for?</label>
          <input id="q" name="q" placeholder="Try “2 bedroom apartment in Nyeri”" />
          <button type="submit">Search properties</button>
        </form>
        <div className="quicklinks">{categories.map((c) => <a key={c} href={`/properties?category=${encodeURIComponent(c)}`}>{c}</a>)}</div>
      </section>
      <section id="explore" className="intro">
        <div><div className="eyebrow">A CLEARER PROPERTY JOURNEY</div><h2>Good decisions start<br/>with better information.</h2></div>
        <p>KejaLens brings property seekers and property advertisers together in one trusted discovery experience. Explore listings, compare details and contact advertisers directly.</p>
      </section>
      <section className="steps" id="how-it-works">
        <article><b>01</b><h3>Discover</h3><p>Search by location, property type and the details that matter to you.</p></article>
        <article><b>02</b><h3>Understand</h3><p>Review listing information and clearly described verification checks.</p></article>
        <article><b>03</b><h3>Connect</h3><p>Contact the advertiser to ask questions and arrange the next step.</p></article>
      </section>
      <footer><span>KejaLens™</span><span>Find. Rent. Buy. Invest. See Property Clearly.</span><span>Designed by Ellines Tech</span></footer>
    </main>
  );
}
