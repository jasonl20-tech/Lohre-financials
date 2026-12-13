import { Cta, Hero, Related } from '../blocks.jsx';
import { A, Section, Text, TextLink, useSite } from '../parts.jsx';

export const meta = {
  slug: '/industries/', nav: 'Industries', group: 'hub',
  card: 'How we set up the books for shops, agencies, clinics and others.',
  title: 'Accounting by industry{{in}}',
  description: 'QuickBooks Online accounting for online shops, software companies, agencies, real estate, restaurants, clinics and other businesses{{inCountry}}.',
};

export default function Industries() {
  const { site } = useSite();
  return (
    <>
      <Hero h1="Books that fit your industry." photo="charts" lead="We set up QuickBooks around how your business actually earns and spends, so your reports answer the questions you have." />
      <Section tone="section-paper">
        <div className="container">
          <ul className="industry-list" role="list">
            {site.pages.filter((page) => page.group === 'industry').map((page) => (
              <li className="industry" key={page.slug}><h2><A to={page.slug}><Text>{page.nav}</Text></A></h2><p><Text>{page.card}</Text></p></li>
            ))}
          </ul>
          <p className="lead industry-note">Your industry is not on the list? <TextLink to="/contact/">Write to us</TextLink> and tell us how your business works.</p>
        </div>
      </Section>
      <Related links={['/services/bookkeeping/', '/services/annual-evaluations/', '/services/setup-and-cleanup/']} />
      <Cta />
    </>
  );
}
