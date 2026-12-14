import { Cta, PhotoText, Reasons } from '../blocks.jsx';
import { Figures, PhotoHero, Statement } from '../sections.jsx';

export const meta = {
  slug: '/about/', nav: 'About', group: 'company',
  card: 'An accounting firm with a permanent team and a named account manager for every client.',
  title: 'About our accounting firm',
  description: 'Lohre & Co. is an accounting firm for businesses{{inCountry}} with a permanent team. Every client has a named account manager, in English or German.',
};

const PEOPLE = [
  ['A permanent team', 'We do not pass your books to freelancers or other outside contractors.'],
  ['Vetted and experienced', 'We have three years of experience, and every team member is vetted before they work on your books.'],
  ['Leaders who ran businesses', 'Our leaders have owned and run businesses themselves, so they read your numbers the way an owner does.'],
  ['English and German', 'We work and write in both languages.'],
];

export default function About() {
  return (
    <>
      <PhotoHero title="About the firm." />
      <Statement title="An accounting firm" faded="with a permanent team."
        lead="Lohre & Co. Financial Group keeps the books of businesses{{inCountry}} in QuickBooks Online. We record every month, check the numbers before we close it and explain the results at year-end." />
      <PhotoText tone="section-paper" photo="call" h2="How we work" faded="with our clients." button={['See our services', '/services/']}
        lead="Every client has a named account manager. We meet on Zoom, reply quickly in writing and keep documents and reports in one place." />
      <Reasons h2="Who works on your books." lead="You work with people who stay, know your business and can be reached." items={PEOPLE} />
      <Figures />
      <Cta />
    </>
  );
}
