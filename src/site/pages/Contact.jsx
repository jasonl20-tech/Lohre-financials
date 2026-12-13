import { PhotoText } from '../blocks.jsx';
import { Contact as Form } from '../sections.jsx';

export const meta = {
  slug: '/contact/', nav: 'Contact', group: 'company',
  card: 'Write to us. We reply within one business day and arrange a free intro call.',
  title: 'Contact our accounting team{{in}}',
  description: 'Write to Lohre & Co. Financial Group about accounting for your business{{inCountry}}. We reply within one business day and arrange a free intro call.',
};

export default function Contact() {
  return (
    <>
      <Form level="h1" />
      <PhotoText photo="call" h2="Meet us" faded="on Zoom."
        lead="The first call is free and takes about 30 minutes. We look at your business, your transactions and your accounts, and tell you what we would need to start." />
    </>
  );
}
