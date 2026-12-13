import { Cta, PhotoText, Reasons } from '../blocks.jsx';
import { A, Button, HeadSplit, PortalShot, Section, Text, TextLink, useSite } from '../parts.jsx';
import { Contact, Figures, PhotoHero, Pillars, Statement } from '../sections.jsx';
import { EMAILS } from '../structure.js';

export const meta = { slug: '/', nav: 'Home', group: 'home', title: '{{home.title}}', description: '{{home.description}}' };

function Industries() {
  const { site } = useSite();
  return (
    <Section id="industries" data-carousel="">
      <div className="container">
        <div className="industries-head">
          <div className="head">
            <h2>Industries we know well.</h2>
            <p className="lead">Online shops, agencies, clinics and more. We set up QuickBooks around how your business actually earns and spends.</p>
          </div>
          <div className="carousel-controls">
            <button type="button" className="carousel-btn" data-carousel-prev="" aria-label="Show previous industries">←</button>
            <button type="button" className="carousel-btn" data-carousel-next="" aria-label="Show next industries">→</button>
          </div>
        </div>
        <ul className="carousel-track" role="list" tabIndex={0} aria-label="Industries we serve">
          {site.pages.filter((page) => page.group === 'industry').map((page) => (
            <li className="slide" key={page.slug}><h3><A to={page.slug}><Text>{page.nav}</Text></A></h3><p><Text>{page.card}</Text></p></li>
          ))}
        </ul>
      </div>
    </Section>
  );
}

const PORTAL = [
  ['Documents', 'Upload receipts, bank statements and contracts from your computer or your phone.'],
  ['Reports', 'Your profit and loss, balance sheet and annual evaluation, ready to download.'],
  ['Messages', 'Write to your account manager directly in the portal.'],
];
const REASONS = [
  ['Personal account manager', 'One named person who knows your books and stays your contact from setup to year-end.'],
  ['Experienced, qualified team', 'Three years of experience and strong qualifications. Every team member is vetted before they work on your books.'],
  ['Leaders who ran businesses', 'Our leaders have owned and run businesses themselves, so they read your numbers the way an owner does.'],
  ['Fast answers', 'Quick replies, technical support and custom meetings when you need them, with no waiting weeks.'],
  ['Modern, secure systems', 'Our systems are highly secure and always on the latest versions. No outdated technology.'],
  ['A real team, not freelancers', 'You work with a permanent team, not freelancers or other outside contractors.'],
];

export default function Home() {
  return (
    <>
      <PhotoHero title={<>Accounting you can <em>rely on.</em></>}><Button kind="white" to="/contact/">Schedule a consultation</Button></PhotoHero>
      <Statement id="about" title="Accounting for businesses" faded="{{home.faded}}" lead="{{home.lead}}" />
      <Section tone="section-paper" id="services">
        <div className="container">
          <HeadSplit title="What we do." lead="Day-to-day accounting in QuickBooks Online, from clean categories to the annual numbers." />
          <Pillars />
        </div>
      </Section>
      <PhotoText id="meetings" photo="call" h2="Talk to your accountant" faded="face to face." button={['Schedule a call', '#contact-form']}
        lead="We meet you on Zoom to set up your books, to answer questions during the year and to walk you through your year-end numbers. You see the figures on screen while we explain them." />
      <Contact />
      <Reasons tone="section-paper" id="how-we-work" ordered h2="Why work with us." button={['Start a conversation', '#contact-form']} items={REASONS}
        lead="A real team, a personal account manager and systems that are always up to date." />
      <Industries />
      <Section tone="section-paper" id="portal">
        <div className="container">
          <HeadSplit title="Your client portal." faded="Everything in one place." lead="Upload documents, download your reports and write to your account manager, all with one login.">
            <TextLink to="/client-portal/">More about the portal</TextLink>
          </HeadSplit>
          <PortalShot />
          <ul className="portal-points" role="list">{PORTAL.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}</ul>
        </div>
      </Section>
      <Figures />
      <Cta id="contact" emails={[EMAILS[1], EMAILS[0], EMAILS[2]]}
        lead="Tell us briefly about your business and where it is registered. We reply personally, usually within one business day, and arrange a free 30-minute intro call.">
        <Button kind="accent" to="mailto:inquire@lohregroup.com?subject=Intro%20call%20request">Email us</Button>
      </Cta>
    </>
  );
}
