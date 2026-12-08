import { jsPDF } from 'jspdf';
import type { Quote } from '../types/domain';
import { formaterPrix } from './format';

/* ---------------------------------------------------------------
   Génération directe d'un devis commercial au format PDF (A4).
   Utilise jsPDF côté client pour télécharger immédiatement
   le fichier DEV-AAAA-XXX.pdf sans dépendre de window.print().
   --------------------------------------------------------------- */

const MARGE_X = 16;
const LARGEUR_PAGE = 210;
const HAUTEUR_PAGE = 297;
const LARGEUR_UTILE = LARGEUR_PAGE - MARGE_X * 2;

const formateurDate = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});

/** Remplace les espaces insécables Unicode (U+202F, U+00A0) mal rendus par les polices PDF standard. */
function nettoyerTextePdf(texte: string): string {
  return texte.replace(/[\u202F\u00A0]/g, ' ');
}

function formaterPrixPdf(montant: number): string {
  return nettoyerTextePdf(formaterPrix(montant));
}

function formaterDatePdf(iso: string, joursAjoutes = 0): string {
  const date = new Date(iso);
  if (joursAjoutes !== 0) date.setDate(date.getDate() + joursAjoutes);
  return nettoyerTextePdf(formateurDate.format(date));
}

/** Génère le document PDF A4 et retourne son Blob binaire. */
export function creerBlobDevisPdf(devis: Quote): Blob {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  let y = 18;

  const verifierSautPage = (hauteurRequise: number) => {
    if (y + hauteurRequise > HAUTEUR_PAGE - 18) {
      doc.addPage();
      y = 18;
    }
  };

  /* ---------------- En-tête éditorial ---------------- */
  doc.setTextColor(10, 10, 10);
  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.text('3D WEAPONS', MARGE_X, y);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(90, 90, 90);
  doc.text("PLATEFORME D'ARMEMENT & INGENIERIE 3D", MARGE_X, y + 5.5);
  doc.text('ENSPD - Groupe 207 - Service Commercial Agree', MARGE_X, y + 10);

  // Bloc numéro & dates à droite
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(234, 88, 12); // #EA580C
  doc.text('DEVIS COMMERCIAL OFFICIEL', LARGEUR_PAGE - MARGE_X, y - 3, { align: 'right' });

  doc.setFont('courier', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(10, 10, 10);
  doc.text(devis.numeroDevis, LARGEUR_PAGE - MARGE_X, y + 3.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(70, 70, 70);
  doc.text(`Emis le : ${formaterDatePdf(devis.date)}`, LARGEUR_PAGE - MARGE_X, y + 8.5, { align: 'right' });
  doc.text(`Valable jusqu'au : ${formaterDatePdf(devis.date, 30)}`, LARGEUR_PAGE - MARGE_X, y + 13, {
    align: 'right',
  });

  y += 18;
  doc.setDrawColor(10, 10, 10);
  doc.setLineWidth(0.6);
  doc.line(MARGE_X, y, LARGEUR_PAGE - MARGE_X, y);
  y += 7;

  /* ---------------- Coordonnées client & licence ---------------- */
  const hauteurEncadreClient = 22;
  doc.setFillColor(250, 250, 250);
  doc.setDrawColor(10, 10, 10);
  doc.setLineWidth(0.3);
  doc.rect(MARGE_X, y, LARGEUR_UTILE, hauteurEncadreClient, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 100, 100);
  doc.text('DESTINATAIRE', MARGE_X + 4, y + 5.5);
  doc.text("HABILITATION / LICENCE D'ACQUISITION", LARGEUR_PAGE - MARGE_X - 4, y + 5.5, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(10, 10, 10);
  doc.text(nettoyerTextePdf(devis.client.nom), MARGE_X + 4, y + 11.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(60, 60, 60);
  doc.text(nettoyerTextePdf(devis.client.email), MARGE_X + 4, y + 16.5);

  doc.setFont('courier', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(10, 10, 10);
  doc.text(devis.client.numeroLicence ?? 'Non renseignee', LARGEUR_PAGE - MARGE_X - 4, y + 11.5, {
    align: 'right',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(90, 90, 90);
  const libelleRole =
    devis.client.role === 'BUYER' ? 'Acheteur agree (Licenced Buyer)' : 'Armurier (Administrateur)';
  doc.text(`Statut : ${libelleRole}`, LARGEUR_PAGE - MARGE_X - 4, y + 16.5, { align: 'right' });

  y += hauteurEncadreClient + 8;

  /* ---------------- Tableau des articles ---------------- */
  const colRef = MARGE_X + 2;
  const colDesig = MARGE_X + 34;
  const colQte = MARGE_X + 116;
  const colPu = MARGE_X + 148;
  const colTotal = LARGEUR_PAGE - MARGE_X - 2;

  const dessinerEnteteTableau = () => {
    doc.setFillColor(250, 250, 250);
    doc.setDrawColor(10, 10, 10);
    doc.setLineWidth(0.3);
    doc.rect(MARGE_X, y, LARGEUR_UTILE, 8, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(70, 70, 70);
    doc.text('REFERENCE', colRef, y + 5.2);
    doc.text('DESIGNATION', colDesig, y + 5.2);
    doc.text('QTE', colQte, y + 5.2, { align: 'center' });
    doc.text('PRIX UNITAIRE', colPu, y + 5.2, { align: 'right' });
    doc.text('TOTAL LIGNE', colTotal, y + 5.2, { align: 'right' });
    y += 8;
  };

  dessinerEnteteTableau();

  for (const item of devis.items) {
    const lignesNom = doc.splitTextToSize(nettoyerTextePdf(item.nom), 74) as string[];
    const sousTitre = `${item.partId ? 'Piece detachee' : 'Arme complete'} - ${
      item.surDevis ? 'Chiffrage complementaire requis' : 'Tarif fixe'
    }`;
    const hauteurLigne = Math.max(12, lignesNom.length * 4.5 + 6.5);

    if (y + hauteurLigne > HAUTEUR_PAGE - 24) {
      doc.addPage();
      y = 18;
      dessinerEnteteTableau();
    }

    // Référence
    doc.setFont('courier', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(80, 80, 80);
    const refTronquee =
      item.reference.length > 16 ? `${item.reference.slice(0, 15)}…` : item.reference;
    doc.text(refTronquee, colRef, y + 5.2);

    // Désignation + sous-titre
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(10, 10, 10);
    doc.text(lignesNom, colDesig, y + 5.2);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 100, 100);
    doc.text(sousTitre, colDesig, y + 5.2 + lignesNom.length * 4.2);

    // Quantité
    doc.setFont('courier', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(10, 10, 10);
    doc.text(String(item.quantite), colQte, y + 5.5, { align: 'center' });

    // Prix unitaire & total
    if (item.surDevis) {
      doc.setFillColor(10, 10, 10);
      doc.rect(colPu - 19, y + 2, 19, 5, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.5);
      doc.setTextColor(255, 255, 255);
      doc.text('SUR DEVIS', colPu - 9.5, y + 5.3, { align: 'center' });

      doc.setFont('courier', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(10, 10, 10);
      doc.text('A chiffrer', colTotal, y + 5.5, { align: 'right' });
    } else {
      doc.setFont('courier', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(10, 10, 10);
      doc.text(formaterPrixPdf(item.prixUnitaire), colPu, y + 5.5, { align: 'right' });

      doc.setFont('courier', 'bold');
      doc.text(formaterPrixPdf(item.prixUnitaire * item.quantite), colTotal, y + 5.5, { align: 'right' });
    }

    y += hauteurLigne;
    doc.setDrawColor(210, 210, 210);
    doc.setLineWidth(0.2);
    doc.line(MARGE_X, y, LARGEUR_PAGE - MARGE_X, y);
  }

  /* ---------------- Récapitulatif financier ---------------- */
  verifierSautPage(48);
  y += 6;
  doc.setDrawColor(10, 10, 10);
  doc.setLineWidth(0.4);
  doc.line(MARGE_X + LARGEUR_UTILE / 2, y, LARGEUR_PAGE - MARGE_X, y);
  y += 7;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(90, 90, 90);
  doc.text('SOUS-TOTAL ARTICLES A PRIX FIXE', MARGE_X + LARGEUR_UTILE / 2, y);

  doc.setFont('courier', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(10, 10, 10);
  doc.text(formaterPrixPdf(devis.totalFixe), LARGEUR_PAGE - MARGE_X, y, { align: 'right' });
  y += 6;

  if (devis.contientSurDevis) {
    const noteTexte =
      "Note sur les articles « Sur devis » : ce document comprend un ou plusieurs equipements reglementes dont le tarif definitif sera communique par un armurier apres verification de votre dossier d'habilitation.";
    const lignesNote = doc.splitTextToSize(noteTexte, LARGEUR_UTILE - 8) as string[];
    const hauteurNote = lignesNote.length * 4.2 + 6;
    verifierSautPage(hauteurNote + 6);

    doc.setFillColor(250, 250, 250);
    doc.setDrawColor(249, 115, 22); // #F97316
    doc.setLineWidth(0.5);
    doc.rect(MARGE_X, y, LARGEUR_UTILE, hauteurNote, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(30, 30, 30);
    doc.text(lignesNote, MARGE_X + 4, y + 5.2);
    y += hauteurNote + 6;
  } else {
    y += 4;
  }

  /* ---------------- Mentions légales & signature ---------------- */
  verifierSautPage(34);
  y += 4;
  doc.setDrawColor(160, 160, 160);
  doc.setLineWidth(0.25);
  doc.line(MARGE_X, y, LARGEUR_PAGE - MARGE_X, y);
  y += 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(10, 10, 10);
  doc.text('CONDITIONS DE VALIDITE', MARGE_X, y);
  doc.text('BON POUR ACCORD', LARGEUR_PAGE - MARGE_X, y, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(80, 80, 80);
  const validite = doc.splitTextToSize(
    "Devis valable 30 jours a compter de sa date d'emission. Toute commande definitive est soumise a la verification reglementaire de la licence d'acquisition en cours de validite.",
    102,
  ) as string[];
  doc.text(validite, MARGE_X, y + 4.5);

  doc.text("Signature et cachet de l'acheteur agree :", LARGEUR_PAGE - MARGE_X, y + 4.5, { align: 'right' });
  doc.setDrawColor(10, 10, 10);
  doc.line(LARGEUR_PAGE - MARGE_X - 52, y + 20, LARGEUR_PAGE - MARGE_X, y + 20);

  return doc.output('blob');
}

/** Télécharge le devis au format PDF (DEV-AAAA-XXX.pdf) via un Blob navigateur. */
export function exporterDevisPdf(devis: Quote): void {
  const blob = creerBlobDevisPdf(devis);
  const url = URL.createObjectURL(blob);
  const lien = document.createElement('a');
  lien.href = url;
  lien.download = `${devis.numeroDevis}.pdf`;
  lien.style.display = 'none';
  document.body.appendChild(lien);
  lien.click();
  document.body.removeChild(lien);
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Ouvre le PDF généré dans un nouvel onglet pour visualisation / enregistrement. */
export function ouvrirDevisPdf(devis: Quote): void {
  const blob = creerBlobDevisPdf(devis);
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank', 'noopener,noreferrer');
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
