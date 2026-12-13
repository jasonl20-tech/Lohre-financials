// The flags of the three countries we work in.
import { COUNTRIES } from './format.js';

const FLAGS = {
  us: (
    <>
      <path fill="#fff" d="M0 0h21v14H0z" />
      <path stroke="#b5313f" strokeWidth="1.08" d="M0 .54h21M0 2.69h21M0 4.85h21M0 7h21M0 9.15h21M0 11.31h21M0 13.46h21" />
      <path fill="#2f3c6e" d="M0 0h9.5v7.54H0z" />
      <path stroke="#fff" strokeLinecap="round" strokeDasharray="0 1.9" strokeWidth=".85" d="M1 1.3h8M1.95 3h6.5M1 4.7h8M1.95 6.3h6.5" />
    </>
  ),
  uk: (
    <>
      <path fill="#26376f" d="M0 0h21v14H0z" />
      <path stroke="#fff" strokeWidth="2.8" d="M0 0l21 14M21 0L0 14" />
      <path stroke="#c02a3b" strokeWidth="1" d="M0 0l21 14M21 0L0 14" />
      <path stroke="#fff" strokeWidth="4.6" d="M10.5 0v14M0 7h21" />
      <path stroke="#c02a3b" strokeWidth="2.6" d="M10.5 0v14M0 7h21" />
    </>
  ),
  uae: (
    <>
      <path fill="#fff" d="M0 0h21v14H0z" />
      <path fill="#1f7a43" d="M0 0h21v4.67H0z" />
      <path fill="#1d1b1f" d="M0 9.33h21V14H0z" />
      <path fill="#c8313b" d="M0 0h5.6v14H0z" />
    </>
  ),
};

export const Flag = ({ country }) => FLAGS[country] && <svg className="flag" viewBox="0 0 21 14" role="img" aria-label={COUNTRIES[country]}><title>{COUNTRIES[country]}</title>{FLAGS[country]}</svg>;
